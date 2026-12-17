import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { REGIONS } from '@shared/i18n/regions';
import { banderaDe, nombreDelPais } from '@shared/i18n/vista-de-region';
import { PreferenciasService } from '@core/preferences/preferencias';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { EnfocaAlAparecer } from '../../directive/enfoca-al-aparecer.directive';

/**
 * El panel desplegable del selector de país, SOLO para el ADMIN: buscador, una fila por país y la
 * elección que fija a la vez idioma, moneda y país de la vista.
 *
 * <p>Vive aparte para que `REGIONS` (la tabla de unos 7 kB) viaje en un trozo DIFERIDO: el selector lo
 * monta con `@defer` al abrirse, y quien no es ADMIN no lo descarga nunca. Antes la tabla iba en el
 * paquete inicial, que quedó 2,31 kB por encima del presupuesto.
 */
@Component({
  selector: 'nx-lista-de-regiones',
  imports: [FaIconComponent, EnfocaAlAparecer],
  template: `
    <div
      role="listbox"
      class="absolute right-0 w-[90vw] max-w-xs bg-base-100 border border-ink-200 rounded-md shadow-md z-50 overflow-hidden"
      [class.bottom-full]="haciaArriba()"
      [class.mb-1]="haciaArriba()"
      [class.top-full]="!haciaArriba()"
      [class.mt-1]="!haciaArriba()"
    >
      <div class="px-2 py-2 border-b border-ink-100">
        <div class="flex items-center gap-1.5 bg-ink-50 rounded px-2 py-1">
          <fa-icon [icon]="iconoBuscar" class="text-xs text-ink-400" />
          <input
            nxEnfocaAlAparecer
            [value]="consulta()"
            (input)="busca($event)"
            [placeholder]="t('picker.search')"
            [attr.aria-label]="t('picker.search')"
            class="bg-transparent outline-none text-[12px] flex-1"
          />
        </div>
      </div>
      <!-- Un único contenedor con desplazamiento: dos anidados hacen imposible llegar al final. -->
      <div class="max-h-[60vh] overflow-y-auto py-1">
        <div class="px-3 py-1 text-xs uppercase tracking-wide text-ink-400">
          {{ t('picker.country_currency') }}
        </div>
        @if (filtradas().length === 0) {
          <div class="px-3 py-4 text-center text-xs text-ink-400">
            {{ t('picker.no_results') }}
          </div>
        }
        @for (region of filtradas(); track region.countryCode + region.locale) {
          <button
            type="button"
            role="option"
            [attr.aria-selected]="esActiva(region)"
            (click)="elige(region)"
            class="w-full px-3 py-1.5 text-left text-[12px] flex items-center gap-2 hover:bg-ink-50"
            [class.bg-brand-50]="esActiva(region)"
            [class.text-brand-700]="esActiva(region)"
            [class.text-ink-700]="!esActiva(region)"
          >
            <span class="text-base leading-none">{{ region.flag }}</span>
            <span class="flex-1 truncate">{{ region.countryLabel }}</span>
            <span class="font-mono text-xs text-ink-700 font-medium">{{ region.currency }}</span>
            <span class="font-mono text-xs text-ink-600 font-medium">{{ region.locale.toUpperCase() }}</span>
          </button>
        }
      </div>
    </div>
  `,
  host: { class: 'contents' },
})
export class ListaDeRegiones {
  /** Hacia dónde abre el panel. Arriba para el cajón del móvil, donde el botón está abajo del todo. */
  readonly haciaArriba = input(false);
  /** País activo, para marcar su fila. */
  readonly paisActivo = input('');
  /** Se emite tras elegir, con `true` si no cambió ni idioma ni moneda (hay que recargar). */
  readonly elegida = output<{ recarga: boolean }>();

  protected readonly iconoBuscar = faMagnifyingGlass;
  protected readonly t = inject(TraduccionService).t;
  private readonly preferencias = inject(PreferenciasService);

  protected readonly consulta = signal('');

  /** Una fila por país, con nombre en el idioma activo y bandera sacada del código ISO. */
  private readonly filas = computed<readonly Fila[]>(() => {
    const idioma = this.preferencias.idioma();
    return REGIONS.map((r) => ({
      countryCode: r.countryCode,
      countryLabel: nombreDelPais(r.countryCode, idioma),
      flag: banderaDe(r.countryCode),
      currency: r.currency,
      locale: r.locale,
    }));
  });

  protected readonly filtradas = computed(() => {
    const texto = this.consulta().toLowerCase();
    const filas = this.filas();
    if (!texto) {
      return filas;
    }
    return filas.filter(
      (r) =>
        r.countryLabel.toLowerCase().includes(texto) ||
        r.countryCode.toLowerCase() === texto ||
        r.currency.toLowerCase().includes(texto) ||
        r.locale.toLowerCase().includes(texto),
    );
  });

  protected esActiva(region: Fila): boolean {
    return region.countryCode === this.paisActivo();
  }

  protected busca(evento: Event): void {
    this.consulta.set((evento.target as HTMLInputElement).value);
  }

  protected elige(region: Fila): void {
    const mismoIdiomaYMoneda =
      this.preferencias.idioma() === region.locale && this.preferencias.moneda() === region.currency;
    this.preferencias.cambiaIdioma(region.locale);
    this.preferencias.cambiaMoneda(region.currency);
    this.preferencias.cambiaPaisVista(region.countryCode);
    this.consulta.set('');
    this.elegida.emit({ recarga: mismoIdiomaYMoneda });
  }
}

interface Fila {
  readonly countryCode: string;
  readonly countryLabel: string;
  readonly flag: string;
  readonly currency: string;
  readonly locale: string;
}
