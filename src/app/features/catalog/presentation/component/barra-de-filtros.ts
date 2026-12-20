import { Component, computed, inject, input, model, output, signal } from '@angular/core';
import {
  faChevronDown,
  faChevronUp,
  faFilter,
  faTruckFast,
  faVideo,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { PreferenciasService } from '@core/preferences/preferencias';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { CampoBusqueda } from '@ds/component/campo-busqueda/campo-busqueda';
import { Categoria, PaisConStock, Proveedor } from '../../domain/model/catalogo-auxiliar';
import {
  CriterioDeBusqueda,
  OrdenDelCatalogo,
  cuantosFiltros,
} from '../../domain/model/criterio-de-busqueda';
import { FiltroDesplegable, OpcionDeFiltro } from '@ds/component/filtros/filtro-desplegable';
import { banderaDePais } from '@ds/component/pais/paises';
import { nombreDePaisEnIdioma } from '@ds/component/pais/nombres-de-paises';
import { FiltroInterruptor } from './filtro-interruptor';
import { RangoNumerico, RangoPublicado } from '@ds/component/filtros/rango-numerico';

/** Certificaciones que el catálogo sabe filtrar. */
const CERTIFICACIONES = ['CE', 'FCC', 'RoHS', 'FDA', 'EN71'];
const ORDENES: readonly OrdenDelCatalogo[] = [
  'best_match',
  'sales',
  'random',
  'newest',
  'rating',
  'inventory',
  'lists',
  'price_asc',
  'price_desc',
];

/**
 * La barra de filtros del catálogo.
 *
 * <p>Recibe el criterio y devuelve el criterio: no guarda estado propio ni sabe nada de la dirección
 * del navegador. Así la misma barra sirve para el escaparate y para el listado del panel, y las
 * pruebas del filtrado no necesitan un enrutador.
 *
 * <p>MOBILE FIRST, y aquí eso significa algo más que envolver: en el MÓVIL los filtros arrancan
 * PLEGADOS y el rótulo «Filtros» es el botón que los abre. Desplegados ocupaban media pantalla —seis
 * pastillas apiladas más el buscador— y el primer producto quedaba fuera de la vista. Quien entra al
 * catálogo va a mirar productos; quien quiere filtrar lo busca a propósito. La cuenta de filtros
 * puestos va en la insignia del propio botón para que nunca se filtre sin saberlo. En el escritorio no
 * se pliega nada: ahí caben en una fila y esconderlos solo añadiría un clic.
 */
@Component({
  /*
   * El anfitrión es BLOQUE, y no es cosmética: un elemento personalizado nace «display: inline», y a
   * un elemento en línea el navegador le IGNORA los márgenes verticales. El contenedor reparte el
   * espacio con `space-y-*`, que funciona poniendo `margin-top` al hermano siguiente, así que ese
   * espacio se perdía y los productos salían pegados a la barra de filtros. Con filtros puestos
   * aparecía un hueco de diecinueve píxeles que no venía de ninguna regla: era el hueco entre líneas
   * de dos cajas en línea, así que la separación dependía de lo que hubiera dentro.
   */
  host: { class: 'block' },
  selector: 'nx-barra-de-filtros',
  imports: [
    CampoBusqueda,
    FaIconComponent,
    FiltroDesplegable,
    FiltroInterruptor,
    RangoNumerico,
  ],
  template: `
    <div class="card p-3">
      <div class="flex flex-wrap items-center gap-2">
        <!-- En móvil el rótulo es el BOTÓN que despliega; en escritorio es solo una etiqueta, y por eso
             deja de recibir el ratón: ahí no hay nada que plegar. -->
        <button
          type="button"
          (click)="alterna()"
          [attr.aria-expanded]="abierto()"
          aria-controls="filtros-del-catalogo"
          class="md:pointer-events-none inline-flex items-center gap-1.5 min-h-11 md:min-h-0 text-xs
                 text-ink-500 uppercase tracking-wider font-medium pr-2 md:border-r md:border-ink-100"
        >
          <fa-icon [icon]="iconos.embudo" class="text-xs" />
          {{ t('filters.label') }}
          @if (cuantos() > 0) {
            <span
              class="ml-1 inline-flex items-center justify-center w-4 h-4 rounded-full bg-brand-600 text-white text-xs font-medium"
            >
              {{ cuantos() }}
            </span>
          }
          <fa-icon
            [icon]="abierto() ? iconos.arriba : iconos.abajo"
            class="md:hidden text-[9px] ml-0.5"
          />
        </button>

        <div
          id="filtros-del-catalogo"
          class="md:flex w-full md:w-auto flex-wrap items-center gap-2"
          [class.flex]="abierto()"
          [class.hidden]="!abierto()"
        >
          <!--
            Se escucha «busca» y NO «valorChange»: el segundo no avisa cuando se vuelve a teclear lo
            mismo, y si la consulta anterior no llegó a aplicarse eso dejaba la búsqueda muerta sin
            más salida que vaciar el campo. (Sin comillas invertidas: esto va dentro de una plantilla
            literal y las partiría.)
          -->
          <!--
            El buscador ocupa la LÍNEA ENTERA y los filtros caen debajo.
            Metido en la misma fila que los desplegables se quedaba en un campo estrecho donde no cabe
            ni el nombre de un producto, y compartía sitio con nueve controles que se leen de un
            vistazo. Buscar es la acción principal de un catálogo de siete mil referencias; filtrar es
            afinar lo que la búsqueda ya trajo.

            La envoltura existe porque «basis-full» tiene que ir en el hijo directo del flex: la clase
            que recibe el componente se aplica dentro de él y no controla el ancho de su propia caja.
          -->
          <div class="basis-full">
            <nx-campo-busqueda
              [valor]="criterio().texto ?? ''"
              (busca)="cambia({ texto: $event || undefined })"
              [marcador]="t('catalog.search_placeholder')"
              clase="w-full"
            />
          </div>

          @if (categorias().length > 0) {
            <nx-filtro-desplegable
              [etiqueta]="t('filters.category')"
              [marcador]="t('filters.all')"
              [opciones]="opcionesDeCategoria()"
              [valor]="criterio().categoria ?? null"
              (valorChange)="cambia({ categoria: $event ?? undefined })"
            />
          }
          @if (proveedores().length > 0) {
            <nx-filtro-desplegable
              [etiqueta]="t('filters.supplier')"
              [marcador]="t('filters.all')"
              [opciones]="opcionesDeProveedor()"
              [valor]="criterio().proveedor ?? null"
              (valorChange)="cambia({ proveedor: $event ?? undefined })"
            />
          }
          <!-- Solo se ofrece si hay países con producto: sin opciones sería un desplegable vacío. -->
          @if (opcionesDePais().length > 0 || criterio().paisConStock) {
            <nx-filtro-desplegable
              [etiqueta]="t('filters.country')"
              [marcador]="t('filters.all')"
              [opciones]="opcionesDePais()"
              [valor]="criterio().paisConStock ?? null"
              (valorChange)="cambia({ paisConStock: $event ?? undefined })"
            />
          }
          <nx-filtro-desplegable
            [etiqueta]="t('catalog.filters.certification')"
            [marcador]="t('filters.all')"
            [opciones]="opcionesDeCertificacion"
            [valor]="criterio().certificacion ?? null"
            (valorChange)="cambia({ certificacion: $event ?? undefined })"
          />
          <!-- El filtro de revisión manual es SOLO del administrador: el backend lo ignora para el
               resto, así que ofrecerlo a todo el mundo sería un control que no hace nada. -->
          @if (esAdministrador()) {
            <nx-filtro-desplegable
              [etiqueta]="t('admin.catalog.col.verified')"
              [marcador]="t('filters.all')"
              [opciones]="opcionesDeVerificado()"
              [valor]="criterio().verificado || null"
              (valorChange)="cambia({ verificado: $event ?? '' })"
            />
          }
          <nx-filtro-desplegable
            [etiqueta]="t('catalog.filters.min_rating')"
            [marcador]="t('filters.all')"
            [opciones]="opcionesDeValoracion"
            [valor]="criterio().valoracionMinima ?? null"
            (valorChange)="cambia({ valoracionMinima: $event ?? undefined })"
          />

          <nx-filtro-interruptor
            [etiqueta]="t('catalog.filters.shipping_subsidy')"
            [icono]="iconos.camion"
            [activo]="criterio().conSubsidioEnvio"
            (activoChange)="cambia({ conSubsidioEnvio: $event })"
          />
          <nx-filtro-interruptor
            [etiqueta]="t('catalog.filters.has_video')"
            [icono]="iconos.video"
            [activo]="criterio().conVideo"
            (activoChange)="cambia({ conVideo: $event })"
          />

          <nx-rango-numerico
            identificador="filtro-precio"
            [etiqueta]="t('catalog.price_range')"
            [minimo]="criterio().precioMinimo ?? ''"
            [maximo]="criterio().precioMaximo ?? ''"
            [marcadorMinimo]="t('catalog.price_min')"
            [marcadorMaximo]="t('catalog.price_max')"
            (cambiado)="publicaElRango($event)"
          />

          <nx-filtro-desplegable
            [etiqueta]="t('catalog.sort')"
            [opciones]="opcionesDeOrden()"
            [valor]="criterio().orden"
            (valorChange)="cambiaOrden($event)"
          />

          <!--
            El identificador de prueba es para la certificación en navegador: el PRIMER listado llega
            renderizado del servidor y no genera ninguna petición que espiar, así que el total hay que
            leerlo de la pantalla. Sin él habría que agarrarse a las clases de Tailwind, que cambian
            con cualquier retoque visual.
          -->
          <!--
            Mientras carga y aún no hay nada, se muestra «Mostrando …» en vez de «0 / 0»: ese cero
            parecía «sin resultados» en el parpadeo tras pulsar un filtro. Un resultado REALMENTE
            vacío (ya cargado) sí enseña 0 / 0, porque el guardia exige que esté cargando.
          -->
          <span class="text-xs text-ink-400 ml-auto" data-testid="contador-del-catalogo">
            @if (cargando() && total() === 0) {
              {{ t('pagination.showing') }} <strong>…</strong>
            } @else {
              {{ t('pagination.showing') }} <strong>{{ mostrados() }}</strong> / {{ total() }}
            }
          </span>

          @if (cuantos() > 0) {
            <button
              type="button"
              (click)="limpia.emit()"
              class="md:ml-auto inline-flex items-center gap-1 min-h-11 md:min-h-0 text-[12px] text-ink-500 hover:text-red-600"
            >
              <fa-icon [icon]="iconos.aspa" class="text-xs" /> {{ t('filters.clear') }}
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class BarraDeFiltros {
  readonly criterio = model.required<CriterioDeBusqueda>();
  readonly categorias = input.required<readonly Categoria[]>();
  readonly proveedores = input.required<readonly Proveedor[]>();
  /** Los países con producto, con cuántos: salen de `/catalog/stock-countries`. */
  readonly paises = input<readonly PaisConStock[]>([]);
  readonly esAdministrador = input(false);
  readonly mostrados = input(0);
  readonly total = input(0);
  /** Está cargando el listado: con esto el contador evita el falso «0 / 0» mientras llegan los datos. */
  readonly cargando = input(false);
  readonly limpia = output<void>();

  private readonly preferencias = inject(PreferenciasService);
  protected readonly t = inject(TraduccionService).t;
  protected readonly iconos = {
    camion: faTruckFast,
    video: faVideo,
    embudo: faFilter,
    aspa: faXmark,
    abajo: faChevronDown,
    arriba: faChevronUp,
  };

  /**
   * Solo manda en el móvil. En el escritorio el bloque lleva `md:flex`, que gana a `hidden`, así que
   * el estado existe pero no se nota: no hace falta un segundo camino para cada anchura.
   */
  protected readonly abierto = signal(false);

  protected readonly opcionesDeCertificacion: readonly OpcionDeFiltro[] = CERTIFICACIONES.map((c) => ({
    valor: c,
    etiqueta: c,
  }));
  protected readonly opcionesDeValoracion: readonly OpcionDeFiltro[] = [
    { valor: '4', etiqueta: '4★+' },
    { valor: '3', etiqueta: '3★+' },
  ];

  protected readonly cuantos = computed(() => cuantosFiltros(this.criterio()));

  protected readonly opcionesDeCategoria = computed<readonly OpcionDeFiltro[]>(() =>
    this.categorias().map((c) => ({ valor: c.id, etiqueta: c.nombre })),
  );
  protected readonly opcionesDePais = computed<readonly OpcionDeFiltro[]>(() => {
    const idioma = this.preferencias.idioma();
    const codigos = this.paises().map((p) => p.codigo);
    // El país elegido se ofrece aunque ya no tenga productos: si no, no habría forma de quitar el filtro.
    const elegido = this.criterio().paisConStock;
    if (elegido && !codigos.includes(elegido)) {
      codigos.push(elegido);
    }
    return codigos.map((codigo) => ({
      valor: codigo,
      etiqueta: `${banderaDePais(codigo)} ${nombreDePaisEnIdioma(codigo, idioma)}`,
    }));
  });
  protected readonly opcionesDeProveedor = computed<readonly OpcionDeFiltro[]>(() =>
    this.proveedores().map((p) => ({ valor: p.id, etiqueta: p.nombre })),
  );
  protected readonly opcionesDeVerificado = computed<readonly OpcionDeFiltro[]>(() => [
    { valor: 'true', etiqueta: this.t('admin.catalog.verified.yes') },
    { valor: 'false', etiqueta: this.t('admin.catalog.verified.no') },
  ]);
  protected readonly opcionesDeOrden = computed<readonly OpcionDeFiltro[]>(() =>
    ORDENES.map((orden) => ({ valor: orden, etiqueta: this.t(`catalog.sort.${orden}`) })),
  );

  protected alterna(): void {
    this.abierto.update((v) => !v);
  }

  /**
   * El rango sube al SALIR del campo: de eso se encarga el propio componente de rango. Aquí solo se
   * traduce el vacío a «sin clave», que es como el criterio dice «sin filtro» —una cadena vacía en la
   * dirección del navegador dejaría un `precioMinimo=` colgando y el backend la recibiría igual—.
   */
  protected publicaElRango(rango: RangoPublicado): void {
    this.cambia({
      precioMinimo: rango.minimo || undefined,
      precioMaximo: rango.maximo || undefined,
    });
  }

  protected cambia(parcial: Partial<CriterioDeBusqueda>): void {
    this.criterio.set({ ...this.criterio(), ...parcial });
  }

  protected cambiaOrden(valor: string | null): void {
    this.cambia({ orden: (valor as OrdenDelCatalogo | null) ?? 'random' });
  }
}
