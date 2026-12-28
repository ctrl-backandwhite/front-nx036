import {
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faLocationDot } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import {
  DIRECCION_VACIA,
  DatosDeDireccion,
  Direccion,
  aDatosDeDireccion,
  direccionCompleta,
} from '../../domain/model/direccion';
import { CuentaStore } from '../../application/state/cuenta.store';
import { GuardaDireccion } from '../../application/use-case/direcciones.use-case';
import { CamposDeDireccion } from './campos-de-direccion';
import { VentanaModal } from './ventana-modal';

/**
 * La ventana para añadir o editar una dirección desde el perfil.
 *
 * <p>Con `direccion` entra en modo edición: mismo formulario, pero parte de lo guardado y termina en una
 * actualización en vez de un alta.
 *
 * <p>La etiqueta y la casilla de «por defecto» las lleva Signal Forms sobre la MISMA señal que los
 * campos de la dirección, así que no hay copia que sincronizar. Los campos de la dirección los valida
 * `nx-campos-de-direccion`; que la dirección esté completa lo sigue decidiendo el DOMINIO
 * —`direccionCompleta()`—, que es quien manda y quien usan por igual esta ventana y la página.
 */
@Component({
  selector: 'nx-formulario-de-direccion',
  imports: [FaIconComponent, CamposDeDireccion, VentanaModal, FormField],
  template: `
    <nx-ventana-modal [titulo]="titulo()" (cierra)="cierra.emit()">
      <fa-icon icono [icon]="iconoTitulo" class="text-brand-600" />

      <form method="post" class="space-y-4" (submit)="envia($event)">
        <input
          class="input w-full"
          [attr.aria-label]="t('profile.label_placeholder')"
          [placeholder]="t('profile.label_placeholder')"
          [formField]="formulario.etiqueta"
        />

        <nx-campos-de-direccion [(datos)]="datos" />

        <label class="text-xs text-ink-600 flex items-center gap-2">
          <input type="checkbox" [formField]="formulario.porDefecto" />
          {{ t('profile.set_default') }}
        </label>

        @if (error(); as mensaje) {
          <p role="alert" class="text-[12px] text-error">{{ mensaje }}</p>
        }

        <div class="flex gap-2">
          <button type="submit" class="btn btn-primary" [disabled]="!valido() || guardando()">
            {{ guardando() ? t('common.saving') : textoDeGuardar() }}
          </button>
          <button type="button" class="btn btn-ghost" (click)="cierra.emit()">
            {{ t('common.cancel') }}
          </button>
        </div>
      </form>
    </nx-ventana-modal>
  `,
})
export class FormularioDeDireccion {
  /** La dirección a editar. Sin ella, la ventana crea una nueva. */
  readonly direccion = input<Direccion | null>(null);
  /** La primera dirección de la cuenta se marca por defecto sola: no hay nada con qué competir. */
  readonly seraLaPrimera = input(false);
  readonly cierra = output<void>();
  readonly guardada = output<void>();

  private readonly traduccion = inject(TraduccionService);
  private readonly guarda = inject(GuardaDireccion);
  private readonly cuenta = inject(CuentaStore);

  protected readonly t = this.traduccion.t;
  protected readonly iconoTitulo = faLocationDot;

  /**
   * Los datos del formulario, atados a la dirección que se está editando.
   *
   * <p>Es un `linkedSignal` y no un `signal` con un `effect` detrás, que es como estaba. La diferencia
   * importa: un efecto que solo asigna un valor derivado de otro corre en un orden que no se controla y
   * se ejecuta aunque nadie mire el resultado. Aquí la relación se DECLARA —«estos son los datos de la
   * dirección abierta»— y se sigue tecleando encima mientras la ventana no cambie de dirección.
   *
   * <p>El perfil reutiliza UNA sola ventana para todas las tarjetas: sin esta recarga, la segunda
   * edición enseñaría los datos de la primera y se guardarían sobre quien no toca.
   *
   * <p>Va DESPUÉS de las entradas de las que depende: un `linkedSignal` evalúa su origen al construirse.
   */
  protected readonly datos = linkedSignal<Direccion | null, DatosDeDireccion>({
    source: this.direccion,
    computation: (direccion) =>
      direccion
        ? aDatosDeDireccion(direccion)
        : {
            ...DIRECCION_VACIA,
            // El correo de una dirección nueva parte del de la cuenta; se puede cambiar.
            email: untracked(() => this.cuenta.titular()?.email ?? ''),
            porDefecto: this.seraLaPrimera(),
          },
  });

  /**
   * La etiqueta y la casilla de «por defecto», atadas al formulario.
   *
   * <p>No llevan reglas y es deliberado: la etiqueta es OPCIONAL —«Casa», «Oficina» o nada— y acusarla
   * de obligatoria sería mentir; la casilla siempre tiene un valor. Lo que se gana es que el valor lo
   * lleve la directiva y no un manejador de eventos por campo.
   */
  protected readonly formulario = form(this.datos);

  protected readonly guardando = signal(false);
  /** El fallo del guardado, que se olvida al abrir la ventana sobre otra dirección. */
  protected readonly error = linkedSignal<Direccion | null, string | null>({
    source: this.direccion,
    computation: () => null,
  });

  protected readonly titulo = computed(() =>
    this.direccion() ? this.t('addresses.edit_title') : this.t('profile.addresses.add'),
  );

  protected readonly textoDeGuardar = computed(() =>
    this.direccion() ? this.t('profile.update') : this.t('profile.save_address'),
  );

  /** La regla la pone el dominio: los mismos cuatro campos aquí, en la página y en el pago. */
  protected readonly valido = computed(() => direccionCompleta(this.datos()));

  constructor() {
    // Los valores y el aviso de error ya los recarga el `linkedSignal`. Lo que NO se puede derivar es
    // el «tocado» del formulario: no es una señal nuestra, es estado interno de Signal Forms y solo se
    // reinicia llamándolo. Sin esto, la ventana reabierta sobre otra dirección heredaría los avisos en
    // rojo de la anterior. Por eso este efecto se queda: no asigna un valor derivado, ejecuta una
    // orden.
    //
    // Va en «untracked» porque el árbol del formulario se deriva del mismo modelo que este efecto
    // acaba de provocar que se recalcule: leerlo aquí lo haría depender de su propio trabajo.
    effect(() => {
      this.direccion();
      untracked(() => this.formulario().reset());
    });
  }

  protected async envia(evento: Event): Promise<void> {
    evento.preventDefault();
    if (!this.valido() || this.guardando()) {
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    try {
      const resultado = await this.guarda.ejecuta(this.datos(), this.direccion()?.id);
      if (resultado.ok) {
        this.guardada.emit();
        this.cierra.emit();
        return;
      }
      // La ventana se deja ABIERTA con lo tecleado: cerrarla obligaría a escribir la dirección entera
      // otra vez solo por un código postal que no cuadraba.
      this.error.set(resultado.error.mensaje || this.t('common.error'));
    } finally {
      this.guardando.set(false);
    }
  }
}
