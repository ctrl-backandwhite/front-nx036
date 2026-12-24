import { Component, DestroyRef, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FieldTree, FormField, email as validaEmail, form, required, validate } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faCircleCheck,
  faCircleNodes,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { paginaLista } from '@core/platform/pagina-lista';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { ActivaCuenta } from '../../application/use-case/activa-cuenta.use-case';

/** Lo que se espera antes de llevar al acceso: lo justo para leer el «cuenta activada». */
const ESPERA_ANTES_DEL_ACCESO_MS = 1800;
/** Segundos de espera entre reenvíos. Sin ellos, el botón se convierte en un grifo de correos. */
const ESPERA_ENTRE_REENVIOS_S = 30;

/** El código del correo: seis cifras exactas. Los espacios y guiones al pegarlo se toleran y se limpian. */
const soloCifras = (texto: string): string => texto.replace(/\D/g, '');

/**
 * La activación de la cuenta con el código de 6 cifras que llega por correo.
 *
 * <p>Decisión del titular (17-dic-2026): el alta se activa SOLO con el código, nunca con un enlace. La
 * dirección trae `?email=` (lo pone el alta) y el correo llega ya escrito, pero se puede cambiar.
 *
 * <p>Todo fallo —código mal, caducado, agotado, correo inexistente, cuenta ya activa— se enseña con el
 * mismo mensaje que manda el backend: distinguirlos permitiría averiguar qué correos están registrados.
 *
 * <p>Los enlaces `?code=<testigo>` del correo antiguo ya no activan nada: caducaron todos el 16-dic-2026 y el
 * backend exige el correo.
 */
@Component({
  selector: 'nx-activacion',
  imports: [RouterLink, FaIconComponent, FormField],
  template: `
    <div class="escaparate min-h-screen flex items-center justify-center px-4 bg-base-200">
      <div class="w-full max-w-md">
        <a routerLink="/" class="flex items-center justify-center gap-2 mb-6 font-bold text-lg">
          <fa-icon [icon]="iconos.marca" class="text-primary" />
          NX036
        </a>
        <div class="card bg-base-100 shadow-xl border border-base-200">
          <div class="card-body">
            <h1 class="text-2xl font-semibold">{{ t('activate.title') }}</h1>
            @if (correoConocido()) {
              <!-- Se parte la frase traducida en el hueco del correo: texto + negrita, sin innerHTML con datos ajenos. -->
              <p class="text-sm opacity-70 mt-1">{{ frase()[0] }}<strong class="break-all">{{ email() }}</strong>{{ frase()[1] }}</p>
            } @else {
              <p class="text-sm opacity-70 mt-1">{{ t('activate.subtitle') }}</p>
            }

            @if (aviso() === 'sin-activar' && estado() === 'inicial') {
              <div role="status" class="alert alert-warning mt-5 py-2 text-sm">
                <fa-icon [icon]="iconos.aviso" /> <span>{{ t('activate.not_activated') }}</span>
              </div>
            }

            @if (mensaje(); as texto) {
              @if (estado() === 'ok') {
                <div role="alert" class="alert alert-success mt-5 py-2 text-sm">
                  <fa-icon [icon]="iconos.hecho" /> <span>{{ texto }}</span>
                </div>
              }
              @if (estado() === 'error') {
                <div role="alert" class="alert alert-error mt-5 py-2 text-sm">
                  <fa-icon [icon]="iconos.aviso" /> <span>{{ texto }}</span>
                </div>
              }
            }

            @if (estado() === 'activando') {
              <p class="mt-5 text-sm opacity-70">{{ t('activate.submitting') }}</p>
            }

            <form method="post" (submit)="activa($event)" class="mt-5 space-y-3" novalidate>
              @if (!correoConocido()) {
              <div>
                <label for="activacion-email" class="text-sm opacity-80 mb-1 block">{{ t('login.email') }}</label>
                <input id="activacion-email" type="email" autocomplete="email"
                       class="input input-bordered w-full" [placeholder]="t('activate.email_placeholder')"
                       [formField]="formulario.email" />
                @if (falloDe(formulario.email); as fallo) {
                  <span role="alert" class="text-xs text-error mt-1 block">{{ fallo }}</span>
                }
              </div>
              }
              <div>
                <label for="activacion-codigo" class="text-sm opacity-80 mb-1 block">{{ t('activate.code_label') }}</label>
                <input id="activacion-codigo" inputmode="numeric" autocomplete="one-time-code"
                       placeholder="••••••"
                       class="input input-bordered w-full tracking-[0.4em] text-center"
                       (paste)="pegaCodigo($event)" [formField]="formulario.codigo" />
                @if (falloDe(formulario.codigo); as fallo) {
                  <span role="alert" class="text-xs text-error mt-1 block">{{ fallo }}</span>
                }
              </div>
              <button type="submit" class="btn btn-primary w-full min-h-11"
                      [disabled]="!lista() || estado() === 'activando' || estado() === 'ok'">
                {{ t('activate.submit') }}
              </button>
            </form>

            <!-- Reenvío del código. Es la única salida cuando no llegó, caducó o se agotaron los intentos. -->
            <div class="mt-6 pt-5 border-t border-base-200">
              <p class="text-sm font-medium">{{ t('activate.resend_q') }}</p>
              <p class="text-[12px] opacity-70 mb-2">{{ correoConocido() ? t('activate.resend_hint_known') : t('activate.resend_hint') }}</p>
              <button type="button" class="btn btn-outline btn-sm whitespace-nowrap min-h-11 w-full sm:w-auto"
                      (click)="reenvia($event)"
                      [disabled]="!correo() || reenviando() || espera() > 0">
                @if (reenviando()) {
                  {{ t('activate.resend_sending') }}
                } @else if (espera() > 0) {
                  {{ textoDeEspera() }}
                } @else {
                  {{ t('activate.resend') }}
                }
              </button>
              @if (reenviado()) {
                <p role="status" class="mt-2 text-[12px] text-success">
                  <fa-icon [icon]="iconos.hecho" /> {{ t('activate.resend_sent') }}
                </p>
              }
            </div>

            <div class="mt-6 flex items-center justify-center gap-3 text-sm">
              <a routerLink="/login" class="link link-primary font-medium">{{ t('activate.back_login') }}</a>
              <span class="opacity-40">·</span>
              <a routerLink="/" class="link link-primary font-medium">{{ t('activate.back_store') }}</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ActivacionPage {
  private readonly traduccion = inject(TraduccionService);
  private readonly activaCuenta = inject(ActivaCuenta);
  private readonly router = inject(Router);

  protected readonly t = this.traduccion.t;

  /** Llega de la dirección: `?email=…` (lo pone el alta). */
  readonly email = input('');
  /** `sin-activar` lo pone el acceso cuando la contraseña era buena pero la cuenta espera su código. */
  readonly aviso = input('');

  /** Hasta entonces el envío lo haría el navegador, no la aplicación. */
  protected readonly lista = paginaLista();
  protected readonly estado = signal<'inicial' | 'activando' | 'ok' | 'error'>('inicial');
  protected readonly mensaje = signal<string | null>(null);

  /**
   * El modelo del formulario. Es un `linkedSignal`: el correo arranca con el de la dirección y lo
   * tecleado después manda. Va DESPUÉS de `email`, del que depende.
   */
  protected readonly modelo = linkedSignal(() => ({
    // Sin `?email=` el enrutador ata `undefined` a la entrada, no `''`: un campo `undefined` no existe en
    // el formulario y el prerenderizado revienta con «this.field(...) is not a function».
    email: this.email() ?? '',
    codigo: '',
  }));
  protected readonly formulario = form(this.modelo, (ruta) => {
    required(ruta.email, { message: () => this.t('dialog.field.required') });
    validaEmail(ruta.email, { message: () => this.t('login.error.bad_data') });
    required(ruta.codigo, { message: () => this.t('dialog.field.required') });
    validate(ruta.codigo, ({ value }) =>
      /^[\d\s-]*$/.test(value()) && soloCifras(value()).length === 6
        ? undefined
        : { kind: 'codigo', message: this.t('activate.code_invalid') },
    );
  });
  /**
   * Si la dirección ya trae el correo (alta o acceso sin activar) no se vuelve a pedir: solo el código.
   * Puede ser `undefined` en el prerenderizado, de ahí el `?? ''`.
   */
  protected readonly correoConocido = computed(() => !!(this.email() ?? '').trim());
  /** La frase «código enviado a {email}» partida en el hueco del correo, para poner este en negrita. */
  protected readonly frase = computed(() => {
    const [antes, ...resto] = this.t('activate.sent_to').split('{email}');
    return [antes, resto.join('{email}')];
  });
  protected readonly correo = computed(() => this.modelo().email);
  protected readonly reenviando = signal(false);
  protected readonly reenviado = signal(false);
  protected readonly espera = signal(0);

  protected readonly iconos = {
    marca: faCircleNodes,
    hecho: faCircleCheck,
    aviso: faTriangleExclamation,
  };

  private salto: ReturnType<typeof setTimeout> | null = null;
  private cuenta: ReturnType<typeof setInterval> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.paraLosRelojes());
  }

  protected falloDe<T>(campo: FieldTree<T>): string | null {
    const estado = campo();
    return estado.touched() ? (estado.errors()[0]?.message ?? null) : null;
  }

  /** Pegar un código con espacios o guiones («123 456») lo deja en cifras sueltas. */
  protected pegaCodigo(evento: ClipboardEvent): void {
    const pegado = evento.clipboardData?.getData('text') ?? '';
    evento.preventDefault();
    this.modelo.update((m) => ({ ...m, codigo: soloCifras(pegado).slice(0, 6) }));
  }

  protected textoDeEspera(): string {
    return this.traduccion.tCon('activate.resend_cooldown', { s: this.espera() });
  }

  protected async activa(evento: Event): Promise<void> {
    evento.preventDefault();
    this.formulario().markAsTouched();
    this.formulario.email().markAsTouched();
    this.formulario.codigo().markAsTouched();
    if (this.formulario().invalid() || this.estado() === 'activando') {
      return;
    }
    const { email, codigo } = this.modelo();
    await this.resuelve(this.activaCuenta.ejecuta(email, codigo));
  }

  private async resuelve(peticion: ReturnType<ActivaCuenta['ejecuta']>): Promise<void> {
    this.estado.set('activando');
    this.mensaje.set(null);
    const resultado = await peticion;
    if (resultado.ok) {
      this.estado.set('ok');
      this.mensaje.set(this.t('activate.success'));
      // El salto al acceso es diferido para que dé tiempo a leerlo. Si quien mira se va antes, el
      // temporizador seguía vivo y la sacaba de donde estuviera: se cancela al desmontar.
      this.salto = setTimeout(
        () => void this.router.navigateByUrl('/login'),
        ESPERA_ANTES_DEL_ACCESO_MS,
      );
      return;
    }
    this.estado.set('error');
    // Un único mensaje para todos los fallos: lo traduce el backend y no distingue casos.
    this.mensaje.set(resultado.error.mensaje || this.t('activate.error'));
  }

  /**
   * Vuelve a pedir el código. La respuesta es SIEMPRE la misma, salga bien o mal: si distinguiera,
   * este formulario sería una forma cómoda de averiguar qué direcciones están registradas.
   */
  protected async reenvia(evento: Event): Promise<void> {
    evento.preventDefault();
    const correo = this.correo().trim();
    if (!correo || this.reenviando() || this.espera() > 0) {
      return;
    }
    this.reenviando.set(true);
    await this.activaCuenta.reenviaElCorreo(correo);
    this.reenviando.set(false);
    this.reenviado.set(true);
    this.arrancaLaEspera();
  }

  private arrancaLaEspera(): void {
    this.espera.set(ESPERA_ENTRE_REENVIOS_S);
    this.cuenta = setInterval(() => {
      const quedan = this.espera() - 1;
      this.espera.set(Math.max(0, quedan));
      if (quedan <= 0 && this.cuenta) {
        clearInterval(this.cuenta);
        this.cuenta = null;
      }
    }, 1000);
  }

  private paraLosRelojes(): void {
    if (this.salto) {
      clearTimeout(this.salto);
    }
    if (this.cuenta) {
      clearInterval(this.cuenta);
    }
  }
}
