import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faBan,
  faCircleCheck,
  faEye,
  faPaperPlane,
  faRotateLeft,
  faTruck,
} from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import {
  AccionSobrePedido,
  BultoDePedido,
  Pedido,
  accionesPermitidas,
  fechaDelPedido,
  filasDelPedido,
  problemaDeCanal,
  MotivoDelCanal,
} from '../../../domain/logistica/model/pedido';
import { Seleccion } from '../../../application/logistica/state/seleccion';
import { InsigniaEstado } from './insignia-estado';

/** Lo que se pide hacer sobre una fila. */
export interface PeticionSobrePedido {
  readonly pedido: Pedido;
  readonly accion: AccionSobrePedido;
}

/**
 * El listado de pedidos.
 *
 * <p>Solo PINTA y avisa: no llama al backend ni decide qué transiciones hay: se las pregunta al dominio.
 * Cada acción se confirma arriba, en la pantalla, porque la confirmación es una decisión de flujo y no
 * de dibujo.
 *
 * <p>Un pedido que sale en varios envíos ocupa una fila por envío (`NX-…-1`, `NX-…-2`), porque cada uno se prepara
 * aparte. El cobro es uno: el total, la casilla y las acciones van en la primera y valen para la compra entera.
 *
 * <p>La tabla se desplaza dentro de su caja. Son diez columnas: sin ese recuadro, en el móvil la página
 * entera se iba de lado y la cabecera del panel quedaba fuera.
 */
@Component({
  // Nace en BLOQUE: un elemento personalizado es `inline` por defecto y un inline ignora
  // los márgenes verticales, así que bajo un contenedor con `space-y` se pega al de al lado.
  host: { class: 'block' },
  selector: 'nx-tabla-de-pedidos',
  imports: [RouterLink, FaIconComponent, InsigniaEstado],
  template: `
    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="table table-zebra table-sm">
          <thead class="bg-ink-50 text-ink-500 text-left text-[12px]">
            <tr>
              <th class="px-3 py-2 w-8">
                <input
                  type="checkbox"
                  class="checkbox checkbox-xs"
                  [checked]="todosMarcados()"
                  (change)="seleccion().alternaTodos(identificadores())"
                  [attr.aria-label]="t('admin.categories.select_all')"
                />
              </th>
              <th class="px-4 py-2 font-medium">{{ t('admin.dashboard.col.number') }}</th>
              <th class="px-4 py-2 font-medium">{{ t('admin.dashboard.col.status') }}</th>
              <th class="px-4 py-2 font-medium">{{ t('admin.orders.col.customer') }}</th>
              <th class="px-4 py-2 font-medium">{{ t('admin.orders.col.shop') }}</th>
              <th class="px-4 py-2 font-medium">{{ t('admin.orders.col.supplier') }}</th>
              <th class="px-4 py-2 font-medium">{{ t('admin.orders.col.items') }}</th>
              <th class="px-4 py-2 font-medium text-right">{{ t('admin.dashboard.col.total') }}</th>
              <th class="px-4 py-2 font-medium">{{ t('admin.orders.col.placed') }}</th>
              <th class="px-4 py-2 font-medium w-72">{{ t('admin.orders.col.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            @for (fila of filas(); track fila.numero) {
              @let pedido = fila.pedido;
              <tr
                class="border-t border-ink-100 hover:bg-ink-50/50"
                [class.bg-brand-50]="fila.destacado || seleccion().tiene(pedido.id)"
                data-testid="fila-de-pedido"
              >
                <td class="px-3 py-2 w-8">
                  @if (fila.llevaElCobro) {
                    <input
                      type="checkbox"
                      class="checkbox checkbox-xs"
                      [checked]="seleccion().tiene(pedido.id)"
                      (change)="seleccion().alterna(pedido.id)"
                      [attr.aria-label]="pedido.numero"
                    />
                  }
                </td>
                <td class="px-4 py-2 font-mono text-[12px]">
                  <a
                    [routerLink]="['/admin/orders', pedido.id]"
                    class="text-brand-700 hover:underline whitespace-nowrap"
                    >{{ fila.numero }}</a
                  >
                  <!-- La insignia solo sale con un problema declarado o sin canal: un pedido que sale
                       sin su canal no emite guia, y en la lista era invisible hasta abrir la ficha. -->
                  @if (fila.problema; as motivo) {
                    <span
                      class="badge badge-sm badge-error block mt-1 w-fit"
                      data-testid="insignia-canal"
                      [title]="t(claveDeMotivo(motivo))"
                    >
                      {{ t('admin.orders.badge.channel_problem') }}
                    </span>
                  }
                </td>
                <td class="px-4 py-2">
                  @if (fila.envio; as envio) {
                    @if (envio.previsto) {
                      <span class="badge badge-sm badge-outline">{{
                        t('admin.orders.shipment.planned')
                      }}</span>
                    } @else {
                      <nx-insignia-estado [estado]="envio.estado || pedido.estado" />
                    }
                    <!-- Las acciones son de la compra entera: si su estado no es el de este envío, se dice. -->
                    @if (fila.llevaElCobro && (envio.previsto || envio.estado !== pedido.estado)) {
                      <span class="mt-1 block whitespace-nowrap text-[11px] text-ink-500">
                        {{ t('admin.orders.shipment.purchase') }}:
                        <nx-insignia-estado [estado]="pedido.estado" />
                      </span>
                    }
                  } @else {
                    <nx-insignia-estado [estado]="pedido.estado" />
                  }
                </td>
                <td class="px-4 py-2 text-[12px]">{{ pedido.emailCliente || '—' }}</td>
                <td class="px-4 py-2 text-[12px] text-ink-600">{{ pedido.tienda || '—' }}</td>
                <td class="px-4 py-2 text-[12px] text-ink-600">{{ pedido.proveedor || '—' }}</td>
                <td class="px-4 py-2">
                  @if (fila.envio; as envio) {
                    <div class="min-w-52 max-w-80 text-[12px]" data-testid="contenido-del-envio">
                      @for (articulo of envio.contenido; track $index) {
                        <div class="line-clamp-1" [title]="articulo.titulo">
                          ×{{ articulo.cantidad }} {{ articulo.titulo
                          }}{{ articulo.variante ? ' · ' + articulo.variante : '' }}
                        </div>
                      }
                      <div class="font-mono text-[11px] text-ink-500">{{ datosDelEnvio(envio) }}</div>
                    </div>
                  } @else {
                    {{ pedido.articulos }}
                  }
                </td>
                <!-- El importe lo formatea el BACKEND: reconvertirlo aquí mostraba un céntimo menos
                     de lo cobrado, porque el cobro suma las líneas ya convertidas. -->
                <td class="px-4 py-2 text-right font-medium">
                  @if (fila.llevaElCobro) {
                    {{ pedido.totalFormateado || '—' }}
                  } @else {
                    <span class="whitespace-nowrap text-[12px] font-normal text-ink-500">{{
                      t('admin.orders.shipment.same_purchase')
                    }}</span>
                  }
                </td>
                <!-- Escrita, no en ISO: el backend manda el instante con microsegundos y zona, y
                     pintarlo tal cual llenaba la columna de algo que nadie lee. -->
                <td class="px-4 py-2 text-[12px] text-ink-500 whitespace-nowrap">
                  {{ fechaDe(pedido) || '—' }}
                </td>
                <td class="px-4 py-2">
                  @if (fila.llevaElCobro) {
                    <div class="flex gap-1 flex-wrap">
                      <a
                        [routerLink]="['/admin/orders', pedido.id]"
                        class="btn btn-outline btn-square text-[11px]"
                        [attr.aria-label]="t('admin.orders.actions.view')"
                        [title]="t('admin.orders.actions.view')"
                      >
                        <fa-icon [icon]="iconos.ver" />
                      </a>
                      @for (accion of fila.acciones; track accion) {
                        <button
                          type="button"
                          (click)="pide.emit({ pedido, accion })"
                          class="btn btn-outline btn-square text-[11px]"
                          [class.text-red-600]="accion === 'cancel'"
                          [attr.aria-label]="t('admin.orders.actions.' + accion)"
                          [title]="t('admin.orders.actions.' + accion)"
                        >
                          <fa-icon [icon]="iconos[accion]" />
                        </button>
                      }
                    </div>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="10" class="px-4 py-10 text-center text-ink-500 text-[13px]">
                  {{ t('filters.no_results') }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TablaDePedidos {
  readonly pedidos = input.required<readonly Pedido[]>();
  readonly seleccion = input.required<Seleccion>();
  /** Identificador o número que llega por la dirección para resaltar una fila concreta. */
  readonly resaltado = input<string | null>(null);

  readonly pide = output<PeticionSobrePedido>();

  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;

  /** La fecha del pedido en el idioma del panel. */
  protected fechaDe(pedido: Pedido): string {
    return fechaDelPedido(pedido.realizadoEl, this.traduccion.idioma());
  }

  /** «1200 g · THPHR · YT26…»: lo que hace falta para prepararlo sin abrir la ficha. */
  protected datosDelEnvio(envio: BultoDePedido): string {
    return [
      envio.pesoEnGramos ? `${envio.pesoEnGramos} g` : undefined,
      envio.canalEmitido,
      envio.numeroDeSeguimiento ?? envio.numeroDeGuia,
    ]
      .filter(Boolean)
      .join(' · ');
  }

  protected claveDeMotivo(motivo: MotivoDelCanal): string {
    return `admin.orders.channel.reason.${motivo.replaceAll('-', '_')}`;
  }

  protected readonly iconos = {
    ver: faEye,
    forward: faPaperPlane,
    ship: faTruck,
    deliver: faCircleCheck,
    refund: faRotateLeft,
    cancel: faBan,
  };

  protected readonly identificadores = computed(() => this.pedidos().map((p) => p.id));

  /**
   * Las filas con lo que se deduce de cada pedido ya resuelto.
   *
   * <p>Se resalta tanto por identificador como por número: quien enlaza aquí usa uno u otro. Antes
   * las dos cosas se preguntaban desde la plantilla, fila a fila y en cada repintado.
   */
  protected readonly filas = computed(() => {
    const buscado = this.resaltado();
    return this.pedidos().flatMap((pedido) =>
      filasDelPedido(pedido).map((fila) => ({
        ...fila,
        acciones: accionesPermitidas(pedido.estado),
        // Solo se marca lo que el servidor declara inadmisible: sin veredicto, «no lo sé» no es «mal».
        problema:
          fila.llevaElCobro && pedido.canalAdmisible === false ? problemaDeCanal(pedido) : undefined,
        destacado: !!buscado && [pedido.id, pedido.numero, fila.numero].includes(buscado),
      })),
    );
  });
  protected readonly todosMarcados = computed(() =>
    this.seleccion().todosMarcados(this.identificadores()),
  );

}
