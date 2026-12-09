import { Component, computed, inject, input, output } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faBan,
  faBoxOpen,
  faCopy,
  faFileExcel,
  faRotateLeft,
  faUpRightFromSquare,
} from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { LupaImagen } from '@ds/component/lupa/lupa-imagen';
import { EstadoDelAlmacen } from './estado-del-almacen';
import { InsigniaDeRegistro } from './insignia-de-registro';
import {
  CompraAProveedor,
  DIAS_DE_AVISO,
  DIAS_HASTA_DESTRUCCION,
  PasoDeCompra,
  estaCancelada,
  pasoQueToca,
  puedeReexportarse,
} from '../../../domain/logistica/model/compra';

/**
 * Una compra al proveedor en el tablero.
 *
 * <p>Enseña SOLO la acción que toca ahora, para que no haya que recordar en qué punto va cada bulto. El
 * botón de re-exportar aparece únicamente cuando serviría de algo: en una compra ya re-empaquetada, la
 * validación la rechaza por duplicada y ofrecerlo sería prometer algo que no puede pasar.
 */
@Component({
  // Nace en BLOQUE: un elemento personalizado es `inline` por defecto y un inline ignora
  // los márgenes verticales, así que bajo un contenedor con `space-y` se pega al de al lado.
  host: { class: 'block' },
  selector: 'nx-tarjeta-de-compra',
  imports: [FaIconComponent, LupaImagen, InsigniaDeRegistro, EstadoDelAlmacen],
  template: `
    <article class="p-3 text-sm">
      @if (cancelada()) {
        <!-- Cancelada: solo cabe reabrirla. Volver a cancelarla no cambiaría nada. -->
        <div class="mb-2 rounded bg-red-50 px-2 py-1 text-xs text-red-700" role="status">
          <p class="flex items-center gap-1 font-medium">
            <fa-icon [icon]="iconos.anula" /> {{ t('admin.purchases.status.cancelled') }}
          </p>
          <p class="mt-0.5">
            {{ t('admin.purchases.cancel_reason') }}:
            {{ compra().motivoDeCancelacion ?? t('admin.purchases.no_reason') }}
          </p>
          @if (compra().estadoDelPedido === 'PAID') {
            <!-- Compras canceladas antes del 5-dic-2026: entonces cancelar la compra no tocaba el pedido, que
                 sigue cobrado. Desde la tarjeta se cierra con el mismo diálogo que cancela y reembolsa. -->
            <p class="mt-1 font-medium">{{ t('admin.purchases.order_still_paid') }}</p>
            <button
              type="button"
              (click)="pide.emit('cancel')"
              class="btn btn-error btn-xs mt-1"
            >
              <fa-icon [icon]="iconos.anula" /> {{ t('admin.purchases.cancel') }}
            </button>
          }
        </div>
      } @else {
        <div class="mb-2 flex items-center justify-end gap-2">
          <button
            type="button"
            (click)="pide.emit('cancel')"
            [title]="t('admin.purchases.cancel')"
            [attr.aria-label]="t('admin.purchases.cancel')"
            class="text-slate-400 hover:text-red-600"
          >
            <fa-icon [icon]="iconos.anula" />
          </button>
        </div>
      }

      @if (compra().registroAlmacen; as registro) {
        <p class="mb-2 flex flex-wrap items-center gap-2 text-xs text-ink-600">
          <span>{{ t('admin.pack.registration') }}</span>
          <nx-insignia-de-registro [estado]="registro.estado" />
        </p>
        <nx-estado-del-almacen [registro]="registro" />
      }

      @if (compra().exportadoEl; as exportado) {
        <div
          class="mb-2 flex items-center justify-between gap-2 rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-700"
        >
          <span class="inline-flex items-center gap-1">
            <fa-icon [icon]="iconos.hoja" />
            {{ rotuloDeExportacion() }}
          </span>
          @if (reexportable()) {
            <button
              type="button"
              (click)="pide.emit('reexport')"
              [disabled]="ocupado()"
              class="inline-flex items-center gap-1 font-medium text-amber-700 hover:underline disabled:opacity-40"
            >
              <fa-icon [icon]="iconos.reexporta" /> {{ t('admin.purchases.reexport') }}
            </button>
          }
        </div>
      }

      @for (linea of compra().lineas; track linea.lineaDePedidoId) {
        <div class="mb-2 flex gap-2">
          <!-- Ampliable: con 48 píxeles hay que acertar la variante correcta al comprar, y
               equivocarse cuesta un pedido mal servido. -->
          <nx-lupa-imagen
            [src]="linea.imagenUrl"
            [alt]="linea.titulo"
            clase="h-12 w-12 rounded object-cover shrink-0"
            claseMarcador="h-12 w-12 rounded shrink-0"
          />
          <div class="min-w-0 flex-1">
            <p class="truncate font-medium">{{ linea.titulo }}</p>
            <!-- El título chino es el que sirve para buscar en la web del proveedor. -->
            @if (linea.tituloZh; as chino) {
              <p class="truncate text-xs text-slate-500">{{ chino }}</p>
            }
            <p class="text-xs text-slate-500">{{ linea.variante }} × {{ linea.cantidad }}</p>
            <!-- La variante traducida no aparece en la ficha de 1688: hay que elegir la fila por su texto
                 chino. Se puede seleccionar con un clic para pegarla en el buscador de la ficha. -->
            @if (linea.varianteZh || linea.skuDelProveedor) {
              <p class="text-xs text-slate-500">
                {{ t('admin.purchases.variant_1688') }}
                @if (linea.varianteZh; as zh) {
                  <span class="select-all font-medium text-base-content" lang="zh">{{ zh }}</span>
                }
                @if (linea.skuDelProveedor; as sku) {
                  · SKU <span class="select-all font-mono">{{ sku }}</span>
                }
              </p>
            }
            @if (linea.origenUrl; as origen) {
              <a
                [href]="origen"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                {{ t('admin.purchases.open_1688') }} <fa-icon [icon]="iconos.externo" />
              </a>
            }
          </div>
        </div>
      }

      <!-- Todo lo registrado de la compra, para no tener que ir a 1688 a mirarlo. Solo las filas con dato; el
           dinero llega formateado del backend y las fechas se pintan en el idioma de quien mira. -->
      @if (conDetalle()) {
        <section class="mb-2 rounded bg-slate-50 px-2 py-1.5 text-xs">
          <p class="mb-1 font-medium text-slate-600">{{ t('admin.purchases.detail.title') }}</p>
          <dl class="space-y-0.5">
          <div class="flex items-center justify-between gap-2">
            <dt class="text-slate-500">{{ t('admin.purchases.detail.status') }}</dt>
            <dd>{{ t('admin.purchases.status.' + compra().estado.toLowerCase()) }}</dd>
          </div>
          @if (compra().numeroEn1688; as numero) {
            <div class="flex items-center justify-between gap-2">
              <dt class="text-slate-500">{{ t('admin.purchases.detail.order_1688') }}</dt>
              <dd class="flex items-center gap-1">
                <span class="select-all font-mono">{{ numero }}</span>
                <a
                  [href]="enlaceAlPedido1688()"
                  target="_blank"
                  rel="noopener noreferrer"
                  [attr.aria-label]="t('admin.purchases.detail.open_order_1688')"
                  class="text-primary"
                >
                  <fa-icon [icon]="iconos.externo" />
                </a>
              </dd>
            </div>
          }
          @if (fechas().comprada; as fecha) {
            <div class="flex items-center justify-between gap-2">
              <dt class="text-slate-500">{{ t('admin.purchases.detail.bought_on') }}</dt>
              <dd>{{ fecha }}</dd>
            </div>
          }
          @if (compra().mercanciaFormateada; as mercancia) {
            <div class="flex items-center justify-between gap-2">
              <dt class="text-slate-500">{{ t('admin.purchases.detail.goods') }}</dt>
              <dd class="text-right font-mono">
                {{ mercancia }}
                @if (compra().costeEsperadoFormateado; as catalogo) {
                  <span class="ml-1 text-slate-500"
                    >({{ t('admin.purchases.detail.catalog') }} {{ catalogo }}</span
                  >
                  @if (compra().desviacionFormateada; as desviacion) {
                    <span
                      [class.text-amber-600]="compra().fueraDePresupuesto"
                      [class.text-emerald-600]="!compra().fueraDePresupuesto"
                      > · {{ desviacion }}</span
                    >
                  }
                  <span class="text-slate-500">)</span>
                }
              </dd>
            </div>
          }
          @if (compra().envioNacionalFormateado; as envio) {
            <div class="flex items-center justify-between gap-2">
              <dt class="text-slate-500">{{ t('admin.purchases.detail.shipping') }}</dt>
              <dd class="font-mono">{{ envio }}</dd>
            </div>
          }
          @if (compra().costeRealFormateado; as total) {
            <div class="flex items-center justify-between gap-2">
              <dt class="text-slate-500">{{ t('admin.purchases.detail.total') }}</dt>
              <dd class="font-mono font-medium">{{ total }}</dd>
            </div>
          }
          @if (compra().margenRealFormateado; as margen) {
            <div class="flex items-center justify-between gap-2">
              <dt class="text-slate-500">{{ t('admin.purchases.margin_real') }}</dt>
              <dd class="font-mono">
                {{ margen }}
                @if (compra().margenRealPorcentaje !== undefined) {
                  <span class="ml-1 text-slate-500">({{ compra().margenRealPorcentaje }}%)</span>
                }
              </dd>
            </div>
          }
          @if (compra().seguimientoDomestico; as seguimiento) {
            <div
              class="mt-1 flex items-center justify-between gap-2 border-t border-slate-200 pt-1"
            >
              <dt class="text-slate-500">{{ t('admin.purchases.detail.tracking') }}</dt>
              <dd class="text-right">
                @if (compra().mensajeriaNacional; as mensajeria) {
                  <span class="mr-1">{{ mensajeria }}</span>
                }
                <span class="select-all font-mono">{{ seguimiento }}</span>
                @if (fechas().enviada; as fecha) {
                  <span class="block text-slate-500">{{ fecha }}</span>
                }
              </dd>
            </div>
          }
          @if (fechas().recibida || compra().diasEnAlmacen !== undefined) {
            <div class="flex items-center justify-between gap-2">
              <dt class="text-slate-500">{{ t('admin.purchases.detail.received_on') }}</dt>
              <dd class="text-right">
                {{ fechas().recibida }}
                @if (compra().diasEnAlmacen !== undefined) {
                  <span
                    class="ml-1"
                    [class.font-semibold]="enRiesgo()"
                    [class.text-red-600]="enRiesgo()"
                    [class.text-slate-500]="!enRiesgo()"
                    >({{ compra().diasEnAlmacen }} / {{ limite }}
                    {{ t('admin.purchases.days') }})</span
                  >
                }
              </dd>
            </div>
          }
          @if (compra().ordenDeAlmacen; as orden) {
            <div class="flex items-center justify-between gap-2">
              <dt class="text-slate-500">{{ t('admin.purchases.detail.pack_order') }}</dt>
              <dd class="text-right">
                <span class="select-all font-mono">{{ orden }}</span>
                @if (compra().servicioDeAlmacen; as servicio) {
                  <span class="ml-1 text-slate-500">· {{ servicio }}</span>
                }
              </dd>
            </div>
          }
          </dl>
        </section>
      }

      @if (compra().estado === 'PENDING' && compra().direccionDeAlmacen) {
        <button
          type="button"
          (click)="copia.emit()"
          class="mb-2 flex w-full items-center gap-2 rounded bg-slate-100 px-2 py-1 text-left text-xs"
        >
          <fa-icon [icon]="iconos.copia" />
          <span class="truncate">{{ t('admin.purchases.copy_address') }}</span>
        </button>
      }

      @if (cancelada()) {
        <button
          type="button"
          (click)="pide.emit('reopen')"
          [disabled]="ocupado()"
          class="btn btn-outline btn-sm min-h-11 w-full text-xs md:min-h-8"
        >
          <fa-icon [icon]="iconos.reexporta" /> {{ t('admin.purchases.reopen') }}
        </button>
      }

      @if (paso(); as siguiente) {
        <button
          type="button"
          (click)="pide.emit(siguiente)"
          [disabled]="ocupado()"
          class="btn btn-primary btn-sm w-full text-xs"
        >
          @if (siguiente === 'packed') {
            <fa-icon [icon]="iconos.caja" />
          }
          {{ t('admin.purchases.mark_' + siguiente) }}
        </button>
      }
    </article>
  `,
})
export class TarjetaDeCompra {
  readonly compra = input.required<CompraAProveedor>();
  readonly ocupado = input(false);

  readonly pide = output<PasoDeCompra>();
  readonly copia = output<void>();

  protected readonly limite = DIAS_HASTA_DESTRUCCION;
  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;

  protected readonly iconos = {
    anula: faBan,
    hoja: faFileExcel,
    reexporta: faRotateLeft,
    externo: faUpRightFromSquare,
    copia: faCopy,
    caja: faBoxOpen,
  };

  /** El rótulo con la fecha, armado una vez por cambio y no en cada repintado. */
  protected readonly rotuloDeExportacion = computed(() =>
    this.t('admin.purchases.exported_on').replace('{date}', this.compra().exportadoEl ?? ''),
  );

  /** ¿Hay algo registrado que enseñar? Una compra recién creada solo tiene el estado, y eso ya lo dice la pestaña. */
  protected readonly conDetalle = computed(() => {
    const c = this.compra();
    return Boolean(
      c.numeroEn1688 ||
        c.costeRealFormateado ||
        c.seguimientoDomestico ||
        c.recibidaEl ||
        c.diasEnAlmacen !== undefined ||
        c.ordenDeAlmacen,
    );
  });

  /** El detalle del pedido en 1688, para abrirlo sin buscarlo. */
  protected readonly enlaceAlPedido1688 = computed(
    () =>
      'https://air.1688.com/app/ctf-page/trade-order-detail/index.html?orderId=' +
      encodeURIComponent(this.compra().numeroEn1688 ?? ''),
  );

  /** Las fechas en el idioma de quien mira; una fecha que no se entiende no se pinta. */
  protected readonly fechas = computed(() => {
    const c = this.compra();
    const idioma = this.traduccion.idioma();
    const pinta = (iso?: string): string | undefined => {
      if (!iso) {
        return undefined;
      }
      const momento = new Date(iso);
      return Number.isNaN(momento.getTime())
        ? undefined
        : momento.toLocaleString(idioma, { dateStyle: 'short', timeStyle: 'short' });
    };
    return { comprada: pinta(c.compradaEl), enviada: pinta(c.enviadaEl), recibida: pinta(c.recibidaEl) };
  });

  protected readonly paso = computed(() => pasoQueToca(this.compra().estado));
  protected readonly reexportable = computed(() => puedeReexportarse(this.compra()));
  protected readonly cancelada = computed(() => estaCancelada(this.compra()));
  protected readonly enRiesgo = computed(
    () => (this.compra().diasEnAlmacen ?? 0) >= DIAS_DE_AVISO,
  );
}
