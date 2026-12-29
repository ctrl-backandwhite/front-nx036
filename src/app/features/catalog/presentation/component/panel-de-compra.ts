import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faBolt,
  faCartPlus,
  faCircleCheck,
  faCircleInfo,
  faPencil,
  faHeart as faCorazonLleno,
  faStar,
} from '@fortawesome/free-solid-svg-icons';
import { faHeart as faCorazonVacio } from '@fortawesome/free-regular-svg-icons';
import { PreferenciasService } from '@core/preferences/preferencias';
import { banderaDePais } from '@ds/component/pais/paises';
import { CODIGOS_ISO_DE_PAISES, nombreDePaisEnIdioma } from '@ds/component/pais/nombres-de-paises';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { FichaDeProducto, hayExistencias } from '../../domain/model/producto';
import { SeleccionDeLaFicha } from '../seleccion-de-la-ficha';
import { SesionActual } from '@core/auth/sesion-actual';
import { FavoritosStore } from '../../application/state/favoritos.store';
import { ColorElegido, SelectorColor } from './selector-color';
import { TramosDePrecio } from './tramos-de-precio';
import { CambioDeTalla, TablaTallas } from './tabla-tallas';
import { SelectorCantidad } from './selector-cantidad';
import { SeleccionDelMinimo } from './seleccion-del-minimo';
import { BloquePrecio } from './bloque-precio';
import { BloqueEnvio } from './bloque-envio';
import { DistintivoArancel } from './distintivo-arancel';
import { BloqueSubsidios } from './bloque-subsidios';
import { PanelDeOrigen } from './admin/panel-de-origen';
import { DesgloseEditable } from './admin/desglose-editable';
import { PedidoMinimoEditable } from './admin/pedido-minimo-editable';
import { PaisesEditables } from './admin/paises-editables';

/**
 * La columna con la que se decide la compra: título, precio, variantes, envío y los dos botones.
 *
 * <p>Va aparte de la pantalla porque son dos cosas distintas: la galería enseña el producto y esto
 * decide qué se lleva. Juntas pasaban de las cuatrocientas líneas que avisa el lint, y ese aviso casi
 * siempre significa que había dos componentes.
 *
 * <p>MOBILE FIRST: en el móvil `contents` deshace la columna y deja que sus hijos se recoloquen con
 * `order` dentro del flujo de la pantalla; el precio queda pegado al título porque, más abajo, había
 * que desplazarse para verlo. A partir de `lg` vuelve a ser una columna normal —dos columnas de
 * rejilla, galería a la izquierda y esto a la derecha— y ahí manda el ORDEN DEL DOCUMENTO, porque
 * todos los bloques se reponen a `lg:order-0`.
 *
 * <p>El orden de móvil, que se reparte entre este componente y la galería de la página:
 *
 * <pre>
 *   1 título    2 precio    3 galería (ficha.page)    4 color
 *   5 talla     6 origen    7 envío    8 botones    9 nota
 * </pre>
 *
 * <p>Las muestras de color van DEBAJO de la galería (27-sep-2026, corrección del titular). Estuvieron
 * un rato encima: al subir el precio por encima de las tallas se les dio el hueco 2 y adelantaron a
 * la galería, que está en el 3. En un teléfono eso deja las miniaturas de las variantes antes que la
 * foto del producto, y se leen como si fueran la galería.
 *
 * <p>Los números de esta lista y los de `ficha.page` son UNA SOLA secuencia: cambiar uno sin mirar
 * el otro reordena la pantalla del móvil sin tocar el escritorio, que es como se coló este fallo.
 */
@Component({
  // Nace en BLOQUE: un elemento personalizado es `inline` por defecto y un inline ignora
  // los márgenes verticales, así que bajo un contenedor con `space-y` se pega al de al lado.
  host: { class: 'block' },
  selector: 'nx-panel-de-compra',
  imports: [
    FaIconComponent,
    SelectorColor,
    TramosDePrecio,
    TablaTallas,
    SelectorCantidad,
    SeleccionDelMinimo,
    BloquePrecio,
    BloqueEnvio,
    DistintivoArancel,
    BloqueSubsidios,
    PanelDeOrigen,
    DesgloseEditable,
    PedidoMinimoEditable,
    PaisesEditables,
  ],
  template: `
    <aside class="contents lg:flex lg:flex-col lg:gap-4">
      <header class="order-1 lg:order-0">
        <div class="flex items-center gap-2 flex-wrap">
          @if (ficha().marca) {
            <span class="badge badge-ghost">{{ ficha().marca }}</span>
          }
          @if (ficha().valoracion !== undefined) {
            <!--
              El ámbar se queda en la ESTRELLA y no en el número. Teñir de ámbar todo el bloque dejaba
              la nota y el recuento a 2.32:1 sobre el fondo tenue de la cabecera, por debajo del 4.5:1
              que pide la norma para texto de este tamaño: el dato que se viene a leer era lo que peor
              se leía. El icono mantiene el color de marca; la cifra hereda el color de texto.
            -->
            <span class="inline-flex items-center gap-1 text-[13px]">
              <fa-icon [icon]="iconos.estrella" class="text-warning" /> {{ valoracion() }}
              <span class="opacity-70 text-[12px]">({{ ficha().numeroDeResenas }})</span>
            </span>
          }
          <!-- El código externo y la plataforma de ORIGEN no se enseñan a quien compra: van en el
               bloque de administración, que además solo se descarga para el administrador. -->
        </div>
        <h1 class="text-lg sm:text-2xl font-medium mt-1.5 leading-snug">{{ ficha().titulo }}</h1>
        <!-- Dónde está el producto. Sin países, quien compra no ve nada: la línea no se pinta vacía. El
             administrador sí la ve, porque es donde los pone. -->
        @if (paises().length > 0 || sesion.esAdministrador()) {
          <p class="mt-1 text-[13px] text-ink-500" data-testid="esta-en">
            {{ t('product.stock_in') }}:
            @if (estaEnTodos()) {
              <span>{{ t('product.stock_everywhere') }}</span>
            } @else {
              @for (pais of paises(); track pais.codigo; let ultimo = $last) {
                <span class="whitespace-nowrap">{{ pais.bandera }} {{ pais.nombre }}</span
                >@if (!ultimo) {
                  <span aria-hidden="true"> · </span>
                }
              } @empty {
                <span>—</span>
              }
            }
            @if (sesion.esAdministrador()) {
              <button
                type="button"
                class="btn btn-ghost btn-xs ml-1"
                data-testid="edita-paises"
                [title]="t('product.stock_edit')"
                [attr.aria-label]="t('product.stock_edit')"
                [attr.aria-expanded]="editandoPaises()"
                (click)="editandoPaises.set(!editandoPaises())"
              >
                <fa-icon [icon]="iconos.lapiz" class="text-[11px]" />
              </button>
            }
          </p>
          @if (sesion.esAdministrador() && editandoPaises()) {
            @defer (on immediate) {
              <nx-paises-editables
                [ficha]="ficha()"
                (cambiada)="paisesGuardados($event)"
                (cancela)="editandoPaises.set(false)"
              />
            }
          }
        }
      </header>

      @if (sesion.puedeRevisarFichas()) {
        <!-- El atributo data-bloque es el asidero de las pruebas. Antes se identificaba por su clase
             de orden —su posición visual en móvil— y reordenar el panel las rompía sin que cambiara
             nada de lo que comprueban; pasó el 27-sep-2026. El contenido se difiere y en pruebas no
             se resuelve, así que no se puede seleccionar por el componente. -->
        <div class="order-6 lg:order-0" data-bloque="origen">
          @defer (on idle) {
            <nx-panel-de-origen
              [ficha]="ficha()"
              (cambiada)="actualizada.emit($event)"
              (borrada)="borrada.emit()"
            />
          }
        </div>
      }

      <div class="order-4 lg:order-0 flex flex-col gap-4" data-bloque="color">
        @if (seleccion.ejeDeColor(); as eje) {
          <nx-selector-color
            [eje]="eje"
            [elegido]="seleccion.color()"
            [puedeEditar]="sesion.puedeRevisarFichas()"
            [marcadas]="seleccion.unidadesPorColor()"
            (elige)="eligeColor.emit($event)"
            (borra)="borraVariante.emit($event)"
          />
        }
      </div>

      <div class="order-2 lg:order-0" data-bloque="precio">
        <nx-bloque-precio [destacado]="seleccion.precioDestacado()" [moq]="ficha().moq" [iva]="ficha().iva">
          <!-- Los precios por cantidad, SOLO para quien administra: se empieza vendiendo por unidad
               (decisión del titular, 11-dic-2026). Quien compra ve un precio y nada más. -->
          @if (sesion.esAdministrador()) {
            @defer (on idle) {
              <nx-pedido-minimo-editable [ficha]="ficha()" (cambiada)="actualizada.emit($event)" />
            }
            <nx-tramos-de-precio
              [tramos]="ficha().tramosDePrecio"
              [unidades]="seleccion.unidadesElegidas()"
              [puedeEditar]="true"
              (cambiaRecargo)="cambiaRecargoDeTramo.emit($event)"
            />
          }
          <!--
            El desglose de conceptos es SOLO del administrador y se carga aparte.

            Y es el de la VARIANTE ELEGIDA, no el de la ficha: el del producto lo calcula el backend
            sobre la variante representativa —la más barata—, mientras que el total de arriba es el de
            la elegida. En la ficha 888558090941, con la barata a 5 CNY y la elegida a 16, la caja
            sumaba 2,08 € bajo un total de 4,96 €. Se cae al del producto mientras no hay variante
            elegida, que es como nace la ficha.
          -->
          @if (sesion.esAdministrador() && desgloseVisible(); as desglose) {
            @defer (on idle) {
              <nx-desglose-editable
                [idDelProducto]="ficha().id"
                [desglose]="desglose"
                [total]="seleccion.precioDestacado().formateado ?? '—'"
                (cambiado)="actualizada.emit($event)"
              />
            }
          }
        </nx-bloque-precio>
        <nx-distintivo-arancel [arancel]="ficha().arancel" (filtra)="filtraPorGrupo.emit()" />
        <!--
          Lo que pone la tienda va justo debajo del arancel y encima de los botones: es un argumento
          de compra y ahí es donde se está decidiendo. En la tarjeta son dos iconos mudos porque no
          hay sitio; aquí llevan el texto.
        -->
        <nx-bloque-subsidios
          class="mt-2"
          [envioCubierto]="!!ficha().envioCubierto"
          [arancelCubierto]="ficha().arancel.cubierto"
        />
      </div>

      <!--
        LA TALLA, DEBAJO DEL PRECIO (27-sep-2026, petición del titular): quien abre una ficha mira
        primero cuánto cuesta y después elige el número. Con la tabla delante, en un calzado con doce
        filas el precio se iba fuera de la pantalla.

        Va en el ORDEN DEL DOCUMENTO y no solo en las clases de orden, y esto es lo que se hizo mal a
        la primera: en pantalla ancha todos los bloques se reponen a orden cero, que anula el orden de
        móvil y deja mandar al documento. Mover solo el número cambiaba el móvil y no tocaba el
        escritorio, que es donde el titular lo estaba mirando.

        Y hay UNA sola tabla. El primer intento dejó la vieja dentro del bloque de color y añadió esta
        debajo del precio: la ficha salió con el selector de tallas dos veces.
      -->
      <div class="order-5 lg:order-0 flex flex-col gap-4" data-bloque="talla">
        @if (seleccion.ejeDeTalla(); as eje) {
          <nx-tabla-tallas
            [eje]="eje"
            [unidades]="seleccion.unidadesPorTalla()"
            [existencias]="seleccion.existenciasDeTalla"
            [precio]="seleccion.precioDeTalla"
            (cambia)="cambiaTalla($event)"
          />
        } @else {
          <nx-selector-cantidad
            [cantidad]="seleccion.cantidad()"
            (cantidadChange)="seleccion.fijaCantidad($event)"
            [minimo]="seleccion.conMinimo() ? 0 : seleccion.minimoDelSelector()"
            [existencias]="seleccion.varianteElegida()?.existencias"
          />
        }
      </div>

      <div class="order-7 lg:order-0"><nx-bloque-envio /></div>

      <div class="order-8 lg:order-0 flex flex-col gap-2">
        <!--
          Sin existencias los dos botones salen apagados, y un botón apagado sin decir por qué es un
          callejón: quien mira no sabe si le falta elegir algo, si la web está rota o si el producto no
          está. El listado ya lo dice con su marca de agua; la ficha lo callaba.
        -->
        @if (!hay()) {
          <p role="status"
             class="flex items-center gap-2 rounded-lg border border-ink-200 bg-ink-50 px-3 py-2
                    text-[13px] font-medium text-ink-600">
            <fa-icon [icon]="iconos.informacion" />
            {{ t('product.out_of_stock') }}
          </p>
        }
        @if (seleccion.conMinimo() && hay()) {
          <nx-seleccion-del-minimo [ficha]="ficha()" />
        }
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            [disabled]="!sePuedeComprar() || trabajando()"
            (click)="anade.emit()"
            class="btn btn-outline min-h-12 sm:min-h-10"
          >
            <fa-icon [icon]="anadido() ? iconos.hecho : iconos.carrito" />
            {{ anadido() ? t('product.added') : t('product.add_to_cart') }}
          </button>
          <button
            type="button"
            [disabled]="!sePuedeComprar() || trabajando()"
            (click)="compraAhora.emit()"
            class="btn btn-primary min-h-12 sm:min-h-10"
          >
            <fa-icon [icon]="iconos.rayo" /> {{ t('product.order_now') }}
          </button>
        </div>

        @if (sesion.haySesion()) {
          <button
            type="button"
            (click)="marcaFavorito.emit()"
            class="btn btn-outline btn-sm min-h-11 sm:min-h-8"
            [class]="esFavorito() ? 'text-red-600 border-red-300 hover:bg-red-50' : ''"
          >
            <fa-icon [icon]="esFavorito() ? iconos.corazonLleno : iconos.corazonVacio" />
            {{ esFavorito() ? t('product.remove_favorite') : t('product.add_favorite') }}
          </button>
        }
      </div>

      <p class="order-9 lg:order-0 text-xs opacity-70 leading-relaxed">
        {{ t('product.price_disclosure') }}
      </p>
    </aside>
  `,
})
export class PanelDeCompra {
  readonly ficha = input.required<FichaDeProducto>();
  readonly trabajando = input(false);
  readonly anadido = input(false);
  /** El texto que explica por qué todavía no se puede comprar. Lo compone la pantalla. */

  readonly anade = output<void>();
  readonly compraAhora = output<void>();
  readonly marcaFavorito = output<void>();
  readonly eligeColor = output<ColorElegido>();
  readonly cambia = output<CambioDeTalla>();
  readonly borraVariante = output<string>();
  readonly filtraPorGrupo = output<void>();
  readonly recarga = output<void>();

  /**
   * Una edición que YA trae la ficha recalculada, para pintarla sin volver a pedir nada.
   *
   * <p>Va aparte de `recarga` a propósito: son dos cosas distintas. `recarga` dice «algo cambió, vuelve
   * a leer» y sigue haciendo falta para los gestos que aún no devuelven su resultado; esto dice «toma,
   * así queda», que es lo que evita repintar la página entera para cambiar un importe.
   */
  readonly actualizada = output<FichaDeProducto>();
  /** El recargo de un tramo cambió: quien monta la ficha lo guarda y recarga. */
  readonly cambiaRecargoDeTramo = output<{ cantidadMinima: number; recargoPct: number | null }>();
  readonly borrada = output<void>();

  private readonly favoritos = inject(FavoritosStore);
  protected readonly seleccion = inject(SeleccionDeLaFicha);
  protected readonly sesion = inject(SesionActual);
  protected readonly t = inject(TraduccionService).t;

  /** El desglose que se pinta: el de la variante elegida, y el de la ficha mientras no hay ninguna. */
  protected readonly desgloseVisible = computed(
    () => this.seleccion.varianteElegida()?.desglose ?? this.ficha().desglose,
  );

  protected readonly iconos = {
    estrella: faStar,
    carrito: faCartPlus,
    rayo: faBolt,
    hecho: faCircleCheck,
    informacion: faCircleInfo,
    lapiz: faPencil,
    corazonLleno: faCorazonLleno,
    corazonVacio: faCorazonVacio,
  };

  private readonly preferencias = inject(PreferenciasService);

  /** Los países donde está el producto, ya con bandera y nombre en el idioma de quien mira. */
  protected readonly paises = computed(() =>
    (this.ficha().paisesConStock ?? []).map((codigo) => ({
      codigo,
      bandera: banderaDePais(codigo),
      nombre: nombreDePaisEnIdioma(codigo, this.preferencias.idioma()),
    })),
  );

  /** Todos marcados: 249 banderas no dicen más que «todos los países». */
  protected readonly estaEnTodos = computed(() => this.paises().length >= CODIGOS_ISO_DE_PAISES.length);
  protected readonly editandoPaises = signal(false);

  protected paisesGuardados(ficha: FichaDeProducto): void {
    this.editandoPaises.set(false);
    this.actualizada.emit(ficha);
  }

  protected readonly valoracion = computed(() => Number(this.ficha().valoracion ?? 0).toFixed(1));
  protected readonly esFavorito = computed(() => this.favoritos.ids().has(this.ficha().id));

  /**
   * El botón se APAGA solo por lo que no tiene arreglo pulsándolo —falta elegir variante, o la elegida
   * está agotada—. Lo demás se explica al pulsar: un botón apagado sin decir por qué es un callejón.
   */
  /** Si el proveedor tiene algo. Se saca aparte porque además de apagar botones hay que DECIRLO. */
  protected readonly hay = computed(() => hayExistencias(this.ficha()));

  protected readonly sePuedeComprar = computed(() => {
    const impedimento = this.seleccion.impedimento();
    return (
      this.hay() &&
      impedimento !== 'falta-elegir-variante' &&
      impedimento !== 'variante-sin-existencias'
    );
  });

  protected cambiaTalla(cambio: CambioDeTalla): void {
    this.cambia.emit(cambio);
  }
}
