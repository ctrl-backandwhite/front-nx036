import { Component, DOCUMENT, ElementRef, computed, inject, input, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { banderaDe, nombreDelPais } from '@shared/i18n/vista-de-region';
import { RegionDelComprador } from '@core/preferences/region-del-comprador';
import { PreferenciasService } from '@core/preferences/preferencias';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { SesionActual } from '@core/auth/sesion-actual';
import { ListaDeRegiones } from './lista-de-regiones';

/**
 * El selector de país: elegir uno fija a la vez la MONEDA de la tienda y el IDIOMA de la interfaz.
 *
 * <p>Estaban separados y era una fuente constante de incoherencias: la página en español y los precios
 * en dólares, porque nadie cambia dos desplegables seguidos. Una región es una decisión sola.
 *
 * <p>El cambio se guarda aquí —son preferencias de presentación, no negocio— y no se anuncia a nadie.
 *
 * <p>POR QUÉ NO SE AVISA. Los precios los calcula el BACKEND, así que cambiar de divisa obliga a volver
 * a pedir los datos. El front anterior lo resuelve recargando la página entera
 * (`window.location.reload()`): tira también lo que no ha cambiado —sesión, cesta, posición del
 * desplazamiento— y cuesta un arranque completo. Aquí el cambio viaja como SEÑAL: se escribe la
 * preferencia y toda lectura que declare depender de `moneda()` o de `idioma()` se vuelve a pedir sola,
 * sin recarga y sin tirar lo que ya estaba en pantalla.
 *
 * <p>Este componente TENÍA una salida `elegida` para que el marco de página avisara a quien tocaba, y era
 * justo el fallo: había que acordarse de atarla en cada sitio donde se monta el selector, ninguno de los
 * tres lo hacía, y los precios se quedaban en la divisa anterior hasta recargar a mano. Una salida que
 * hay que recordar enlazar es un fallo esperando turno; una dependencia declarada en la lectura no se
 * puede olvidar. Se retira, y con ella la forma de equivocarse.
 *
 * <p>QUIÉN VE QUÉ (17-dic-2026). Solo el ADMIN ve la lista completa y puede elegir; elegir fija además el país
 * (`nx036-country-view`), que viaja en `X-Country` para ver los precios reales de ese mercado. Cualquier otro
 * visitante ve UNA región fija —su país de registro, o el detectado por la red— sin flecha, sin lista y sin
 * buscador: no es un desplegable. La regla es `RegionDelComprador`; aquí solo se pinta.
 */
@Component({
  selector: 'nx-selector-pais-moneda',
  imports: [FaIconComponent, ListaDeRegiones],
  template: `
    <div class="relative" [class.w-full]="anchoCompleto()">
      @if (esLista()) {
        <button
          type="button"
          (click)="alterna()"
          [attr.aria-expanded]="abierto()"
          aria-haspopup="listbox"
          class="flex items-center gap-1.5 min-h-9 px-2.5 py-1.5 rounded-md border border-ink-200 hover:border-ink-300 text-[13px] transition-colors"
          [class.w-full]="anchoCompleto()"
          [title]="titulo()"
        >
        <span class="text-base leading-none">{{ activa().flag }}</span>
        <!-- A ancho completo (el cajón del móvil) se enseña el país además de la moneda: ahí hay sitio
             y sin el nombre no se entiende qué es este botón. -->
        @if (anchoCompleto()) {
          <span class="text-[12px] text-ink-700">{{ activa().countryLabel }}</span>
        }
        <!-- La variante «sm:» lleva dos puntos y no cabe en un «[class.x]»: va en una cadena entera. -->
        <span
          [class]="
            'font-mono text-xs text-ink-700 font-medium ' +
            (anchoCompleto() ? 'inline' : 'hidden sm:inline')
          "
        >
          {{ activa().currency }}
        </span>
        <span class="hidden md:inline text-xs text-ink-400">·</span>
        <span class="hidden md:inline font-mono text-xs text-ink-700 font-medium">
          {{ activa().locale.toUpperCase() }}
        </span>
        <fa-icon
          [icon]="iconoAbajo"
          class="text-[9px] text-ink-500"
          [class.ml-auto]="anchoCompleto()"
        />
        </button>
      } @else {
        <div
          role="img"
          [attr.aria-label]="titulo()"
          class="flex items-center gap-1.5 min-h-9 px-2.5 py-1.5 rounded-md border border-ink-200 text-[13px]"
          [class.w-full]="anchoCompleto()"
          [title]="titulo()"
        >
        <span class="text-base leading-none">{{ activa().flag }}</span>
        <!-- A ancho completo (el cajón del móvil) se enseña el país además de la moneda: ahí hay sitio
             y sin el nombre no se entiende qué es este botón. -->
        @if (anchoCompleto()) {
          <span class="text-[12px] text-ink-700">{{ activa().countryLabel }}</span>
        }
        <!-- La variante «sm:» lleva dos puntos y no cabe en un «[class.x]»: va en una cadena entera. -->
        <span
          [class]="
            'font-mono text-xs text-ink-700 font-medium ' +
            (anchoCompleto() ? 'inline' : 'hidden sm:inline')
          "
        >
          {{ activa().currency }}
        </span>
        <span class="hidden md:inline text-xs text-ink-400">·</span>
        <span class="hidden md:inline font-mono text-xs text-ink-700 font-medium">
          {{ activa().locale.toUpperCase() }}
        </span>
        </div>
      }

      @if (esLista()) {
        <!-- La lista (y con ella la tabla REGIONS) es un trozo diferido: se descarga al abrir. -->
        @defer (when abierto()) {
          @if (abierto()) {
            <nx-lista-de-regiones
              [haciaArriba]="haciaArriba()"
              [paisActivo]="activa().countryCode"
              (elegida)="alElegir($event.recarga)"
            />
          }
        }
      }
    </div>
  `,
  host: { class: 'block', '(document:mousedown)': 'cierraSiEsFuera($event)' },
})
export class SelectorPaisMoneda {
  /** Hacia dónde abre el panel. Arriba para el cajón del móvil, donde el botón está abajo del todo. */
  readonly haciaArriba = input(false);
  /** El botón ocupa todo el ancho. Útil en el cajón del móvil. */
  readonly anchoCompleto = input(false);

  protected readonly iconoAbajo = faChevronDown;
  protected readonly t = inject(TraduccionService).t;

  private readonly preferencias = inject(PreferenciasService);
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly abierto = signal(false);

  private readonly region = inject(RegionDelComprador);
  private readonly sesion = inject(SesionActual);
  private readonly documento = inject(DOCUMENT);

  /** Solo el ADMIN tiene lista. Para el resto el selector es un rótulo fijo. */
  protected readonly esLista = computed(() => this.region.vista().tipo === 'lista');

  protected readonly activa = computed<Fila>(() => {
    const vista = this.region.vista();
    const idioma = this.preferencias.idioma();
    if (vista.tipo === 'fija') {
      return {
        countryCode: vista.pais,
        countryLabel: nombreDelPais(vista.pais, idioma),
        flag: banderaDe(vista.pais),
        currency: vista.moneda ?? this.preferencias.moneda(),
        locale: vista.idioma,
      };
    }
    // ADMIN: el país que eligió; si no ha elegido, el de su registro. Sin tabla de regiones: la
    // moneda y el idioma son los activos.
    const pais = this.preferencias.paisVista() || this.sesion.datos()?.pais || '';
    return {
      countryCode: pais,
      countryLabel: pais ? nombreDelPais(pais, idioma) : '',
      flag: banderaDe(pais),
      currency: this.preferencias.moneda(),
      locale: idioma,
    };
  });

  protected readonly titulo = computed(() => {
    const region = this.activa();
    return `${region.countryLabel} · ${region.currency} · ${region.locale.toUpperCase()}`;
  });

  protected alterna(): void {
    this.abierto.update((v) => !v);
  }

  protected cierraSiEsFuera(evento: Event): void {
    if (this.abierto() && !this.anfitrion.nativeElement.contains(evento.target as Node)) {
      this.abierto.set(false);
    }
  }

  protected alElegir(recarga: boolean): void {
    this.abierto.set(false);
    if (recarga) {
      // Cambiar de país sin cambiar de moneda ni de idioma (DE → AT) no mueve ninguna señal de las que
      // observan las lecturas, y el margen es del país: se recarga para pedir de nuevo los precios.
      this.documento.defaultView?.location.reload();
    }
  }
}

interface Fila {
  readonly countryCode: string;
  readonly countryLabel: string;
  readonly flag: string;
  readonly currency: string;
  readonly locale: string;
}
