import { Component, inject, signal } from '@angular/core';
import { FormField, form, validate } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBullhorn, faFloppyDisk, faMobileScreenButton } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import {
  PLATAFORMA_ANDROID, esEnlaceHttps,
} from '../../../domain/gestion/model/version-de-la-app';
import {
  AvisaDeLaVersionDeLaApp, ConsultaLaVersionDeLaApp, GuardaLaVersionDeLaApp,
} from '../../../application/gestion/use-case/version-de-la-app.use-case';
import { Cargando } from '@ds/component/cargando/cargando';

/**
 * «Versión de la app»: qué versión móvil es la última y cuál la mínima, y el aviso a quien se quedó atrás.
 *
 * <p>La validación es la del backend y se pinta junto a cada campo. El anuncio manda una notificación a
 * personas reales y no se puede deshacer, así que pide confirmación con el diálogo del sistema de
 * diseño. MOBILE FIRST: una sola columna, los botones a todo el ancho hasta `sm`.
 */
@Component({
  selector: 'nx-version-de-la-app-admin',
  imports: [Cargando, FaIconComponent, FormField],
  template: `
    @if (cargando()) {
      <nx-cargando />
    } @else {
      <div class="max-w-2xl mx-auto space-y-4">
        <header>
          <h1 class="flex items-center gap-2">
            <fa-icon [icon]="iconos.app" class="text-primary" /> {{ t('admin.app_version.title') }}
          </h1>
          <p class="text-sm text-ink-500 mt-1">{{ t('admin.app_version.subtitle') }}</p>
        </header>

        <section class="card p-4 space-y-2 text-sm text-ink-600">
          <p>{{ t('admin.app_version.help_latest') }}</p>
          <p>{{ t('admin.app_version.help_min') }}</p>
        </section>

        <form method="post" class="card p-4 space-y-4" (submit)="$event.preventDefault(); guarda()">
          <div>
            <label for="app-ultima" class="text-xs text-ink-500">
              {{ t('admin.app_version.latest') }}
            </label>
            <input id="app-ultima" type="number" step="1" inputmode="numeric"
                   class="input input-bordered w-full" [formField]="formulario.ultima" />
            @if (formulario.ultima().touched() && formulario.ultima().errors().length) {
              <p role="alert" class="text-[11px] text-error mt-1">
                {{ formulario.ultima().errors()[0].message }}
              </p>
            }
          </div>
          <div>
            <label for="app-minima" class="text-xs text-ink-500">
              {{ t('admin.app_version.min') }}
            </label>
            <input id="app-minima" type="number" step="1" inputmode="numeric"
                   class="input input-bordered w-full" [formField]="formulario.minima" />
            @if (formulario.minima().touched() && formulario.minima().errors().length) {
              <p role="alert" class="text-[11px] text-error mt-1">
                {{ formulario.minima().errors()[0].message }}
              </p>
            }
          </div>
          <div>
            <label for="app-enlace" class="text-xs text-ink-500">
              {{ t('admin.app_version.store_url') }}
            </label>
            <input id="app-enlace" type="url" inputmode="url" class="input input-bordered w-full"
                   [formField]="formulario.enlace" />
            @if (formulario.enlace().touched() && formulario.enlace().errors().length) {
              <p role="alert" class="text-[11px] text-error mt-1">
                {{ formulario.enlace().errors()[0].message }}
              </p>
            }
          </div>
          <div class="flex flex-col sm:flex-row sm:justify-end gap-2">
            <button type="submit" class="btn btn-primary btn-sm w-full sm:w-auto"
                    [disabled]="formulario().invalid() || guardando()">
              <fa-icon [icon]="iconos.guardar" /> {{ t('common.save') }}
            </button>
          </div>
        </form>

        <section class="card p-4 space-y-3">
          <p class="text-sm text-ink-600">{{ t('admin.app_version.announce_help') }}</p>
          <div class="flex flex-col sm:flex-row sm:items-center gap-2">
            <button type="button" class="btn btn-outline btn-sm w-full sm:w-auto"
                    [disabled]="anunciando() || formulario().invalid()" (click)="anuncia()">
              <fa-icon [icon]="iconos.avisar" /> {{ t('admin.app_version.announce') }}
            </button>
            @if (avisados() !== null) {
              <p role="status" class="text-sm font-medium text-success">
                {{ tCon('admin.app_version.notified', { n: avisados() ?? 0 }) }}
              </p>
            }
          </div>
        </section>
      </div>
    }
  `,
})
export class VersionDeLaAppPage {
  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;
  protected readonly tCon = this.traduccion.tCon;
  private readonly dialogo = inject(DialogoStore);
  private readonly avisos = inject(AvisosStore);
  private readonly consulta = inject(ConsultaLaVersionDeLaApp);
  private readonly guarda_ = inject(GuardaLaVersionDeLaApp);
  private readonly avisa = inject(AvisaDeLaVersionDeLaApp);

  protected readonly iconos = {
    app: faMobileScreenButton, guardar: faFloppyDisk, avisar: faBullhorn,
  };

  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly anunciando = signal(false);
  /** Cuántas personas recibieron el último aviso; `null` mientras no se haya mandado ninguno. */
  protected readonly avisados = signal<number | null>(null);

  /** Los números son `number | null`: un campo numérico vacío es nulo y no un cero que se cuele. */
  protected readonly modelo = signal<{ ultima: number | null; minima: number | null; enlace: string }>({
    ultima: 0, minima: 0, enlace: '',
  });
  protected readonly formulario = form(this.modelo, (ruta) => {
    const entero = (v: number | null) => typeof v === 'number' && Number.isInteger(v) && v >= 0;
    validate(ruta.ultima, ({ value }) =>
      entero(value()) ? null : { kind: 'ultima', message: this.t('admin.app_version.err_integer') },
    );
    validate(ruta.minima, ({ value, valueOf }) => {
      if (!entero(value())) {
        return { kind: 'minima', message: this.t('admin.app_version.err_integer') };
      }
      const ultima = valueOf(ruta.ultima);
      return entero(ultima) && (value() as number) > (ultima as number)
        ? { kind: 'minima-mayor', message: this.t('admin.app_version.err_min_gt_latest') }
        : null;
    });
    validate(ruta.enlace, ({ value }) =>
      esEnlaceHttps(value()) ? null : { kind: 'enlace', message: this.t('admin.app_version.err_https') },
    );
  });

  private readonly plataforma = PLATAFORMA_ANDROID;

  constructor() {
    void this.carga();
  }

  protected async guarda(): Promise<void> {
    if (this.formulario().invalid()) {
      return;
    }
    const m = this.modelo();
    this.guardando.set(true);
    const resultado = await this.guarda_.ejecuta({
      plataforma: this.plataforma, ultima: m.ultima as number, minima: m.minima as number,
      enlace: m.enlace,
    });
    this.guardando.set(false);
    if (!resultado.ok) {
      this.avisos.error(resultado.error.mensaje || this.t('common.error'));
      return;
    }
    this.avisos.exito(this.t('admin.app_version.saved'));
  }

  protected async anuncia(): Promise<void> {
    // Llega a personas reales y no se retira: se pregunta antes.
    const confirmado = await this.dialogo.confirma(this.t('admin.app_version.announce_confirm'));
    if (!confirmado) {
      return;
    }
    this.anunciando.set(true);
    const resultado = await this.avisa.ejecuta(this.plataforma);
    this.anunciando.set(false);
    if (!resultado.ok) {
      this.avisos.error(resultado.error.mensaje || this.t('common.error'));
      return;
    }
    this.avisados.set(resultado.valor);
  }

  private async carga(): Promise<void> {
    const resultado = await this.consulta.ejecuta(this.plataforma);
    if (resultado.ok) {
      const v = resultado.valor;
      this.modelo.set({ ultima: v.ultima, minima: v.minima, enlace: v.enlace });
    } else {
      this.avisos.error(resultado.error.mensaje || this.t('common.error'));
    }
    this.cargando.set(false);
  }
}
