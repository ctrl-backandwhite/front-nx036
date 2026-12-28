import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPaperPlane } from '@fortawesome/free-solid-svg-icons';
import { FormField, form, validate } from '@angular/forms/signals';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { MensajeDeTicket } from '../../../domain/gestion/model/soporte';
import {
  ConsultaElHilo, RespondeAlTicket,
} from '../../../application/gestion/use-case/soporte.use-case';

/** Cada cuánto se relee el hilo. Lo mismo que el React: la otra parte contesta mientras se mira. */
const REFRESCO_MS = 5000;

/**
 * El hilo de mensajes de un ticket, en su versión de ADMINISTRACIÓN.
 *
 * <p>Lee y escribe por los endpoints de admin: quien atiende ve el hilo de cualquier cliente, y quien
 * compra solo el suyo. Compartir un camino para las dos cosas es como se acaban filtrando conversaciones
 * de otra persona, así que el porte del componente del escaparate irá por su propio puerto.
 *
 * <p>Se refresca cada cinco segundos porque no hay empuje del servidor: sin ello, quien atiende escribe
 * y no ve la respuesta hasta cerrar y volver a abrir el caso.
 *
 * <p>«Mío» aquí es lo que escribió SOPORTE: es el lado desde el que se mira.
 */
@Component({
  // Nace en BLOQUE: un elemento personalizado es `inline` por defecto y un inline ignora
  // los márgenes verticales, así que bajo un contenedor con `space-y` se pega al de al lado.
  host: { class: 'block' },
  selector: 'nx-hilo-de-soporte',
  imports: [FaIconComponent, FormField],
  template: `
    <div class="flex flex-col h-[420px]">
      <div class="flex-1 overflow-y-auto space-y-2 p-3 bg-ink-50/40 rounded-box">
        @if (mensajes().length === 0) {
          <p class="text-[12px] text-ink-400 text-center mt-6">{{ t('support.thread.empty') }}</p>
        }
        @for (mensaje of mensajes(); track mensaje.id) {
          <div class="flex" [class]="mensaje.deSoporte ? 'justify-end' : 'justify-start'">
            <div class="max-w-[75%] px-3 py-2 rounded-2xl text-[13px] whitespace-pre-wrap"
                 [class]="mensaje.deSoporte
                   ? 'bg-brand-600 text-white'
                   : 'bg-base-100 border border-ink-100 text-ink-700'">
              {{ mensaje.cuerpo }}
            </div>
          </div>
        }
      </div>
      @if (error()) {
        <p role="alert" class="text-[12px] text-error mt-2">{{ error() }}</p>
      }
      <form method="post" class="flex items-center gap-2 mt-2" (submit)="envia($event)">
        <input class="input flex-1" [formField]="formulario.texto"
               [placeholder]="t('support.thread.placeholder')"
               [attr.aria-label]="t('support.thread.placeholder')" />
        <button type="submit" class="btn btn-primary btn-sm"
                [disabled]="enviando() || formulario().invalid()"
                [attr.aria-label]="t('chat.send')">
          <fa-icon [icon]="iconoEnviar" />
        </button>
      </form>
    </div>
  `,
})
export class HiloDeSoporte {
  readonly idTicket = input.required<string>();

  protected readonly t = inject(TraduccionService).t;
  private readonly consulta = inject(ConsultaElHilo);
  private readonly responde = inject(RespondeAlTicket);
  private readonly destruccion = inject(DestroyRef);

  protected readonly iconoEnviar = faPaperPlane;
  protected readonly mensajes = signal<readonly MensajeDeTicket[]>([]);

  protected readonly modelo = signal({ texto: '' });
  /**
   * Un mensaje en blanco no se manda: sería un globo vacío en la conversación del cliente.
   *
   * <p>Antes eso vivía en el `[disabled]` del botón Y en un `if` del manejador. Ahora es UNA regla del
   * esquema que apaga el botón sola; el manejador solo pregunta si el formulario vale.
   */
  protected readonly formulario = form(this.modelo, (ruta) => {
    // Se mira el texto YA RECORTADO: un mensaje de solo espacios está tan vacío como uno sin nada.
    validate(ruta.texto, ({ value }) =>
      value().trim() === ''
        ? { kind: 'vacio', message: this.t('dialog.field.required') }
        : null,
    );
  });

  /** El mensaje ya limpio: lo que de verdad viaja, sin los espacios de los lados. */
  protected readonly cuerpo = computed(() => this.modelo().texto.trim());

  protected readonly enviando = signal(false);
  /** Un rechazo al enviar se ENSEÑA: tragárselo deja creer que el cliente ya tiene la respuesta. */
  protected readonly error = signal('');

  constructor() {
    // Al cambiar de ticket se relee: el mismo componente sirve para el siguiente caso que se abra.
    effect(() => {
      this.idTicket();
      void this.carga();
    });
    const reloj = setInterval(() => void this.carga(), REFRESCO_MS);
    this.destruccion.onDestroy(() => clearInterval(reloj));
  }

  protected async envia(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.formulario().invalid()) {
      return;
    }
    this.enviando.set(true);
    const resultado = await this.responde.ejecuta(this.idTicket(), this.cuerpo());
    this.enviando.set(false);
    if (!resultado.ok) {
      this.error.set(resultado.error.mensaje || this.t('common.error'));
      return;
    }
    this.error.set('');
    this.modelo.set({ texto: '' });
    await this.carga();
  }

  private async carga(): Promise<void> {
    const resultado = await this.consulta.ejecuta(this.idTicket());
    if (resultado.ok) {
      this.mensajes.set(resultado.valor);
    }
  }
}
