import { Component, inject, input } from '@angular/core';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { IvaAlRecibir } from '@ds/component/iva-al-recibir/iva-al-recibir';
import { esImporteCero } from '@shared/data/importe-cero';
import { Pedido } from '../../domain/model/pedido';

/**
 * El desglose de lo que se pagó.
 *
 * <p>TODOS los importes llegan ya formateados por el backend y aquí no se suma, ni se resta, ni se
 * convierte nada: es norma dura del proyecto. Cada línea se convirtió a la moneda mostrada por separado
 * y en el servidor, así que rehacer la cuenta en el navegador da otro número que el cobrado.
 */
@Component({
  // Nace en BLOQUE: un elemento personalizado es `inline` por defecto y un inline ignora
  // los márgenes verticales, así que bajo un contenedor con `space-y` se pega al de al lado.
  host: { class: 'block' },
  selector: 'nx-resumen-de-pago',
  imports: [IvaAlRecibir],
  template: `
    <div class="card p-5">
      <h3>{{ t('order.detail.payment_summary') }}</h3>
      <dl class="text-sm mt-2 space-y-1">
        <div class="flex justify-between">
          <dt class="text-ink-500">{{ t('order.detail.subtotal') }}</dt>
          <dd>{{ pedido().subtotalFormateado || '—' }}</dd>
        </div>
        @if (pedido().descuentoFormateado) {
          <div class="flex justify-between text-emerald-600">
            <dt>{{ t('checkout.discount') }}</dt>
            <dd>−{{ pedido().descuentoFormateado }}</dd>
          </div>
        }
        @if (pedido().descuentoPorLaCompraFormateado) {
          <div class="flex justify-between text-emerald-600" data-testid="pedido-descuento-compra">
            <dt>{{ t('checkout.purchase_discount') }}</dt>
            <dd>−{{ pedido().descuentoPorLaCompraFormateado }}</dd>
          </div>
        }
        <div class="flex justify-between">
          <dt class="text-ink-500">{{ t('order.detail.shipping') }}</dt>
          <dd data-testid="pedido-envio">{{ envio() }}</dd>
        </div>
        @if (pedido().arancelFormateado) {
          <div class="flex justify-between" data-testid="pedido-arancel">
            <dt class="text-ink-500">{{ t('checkout.customs_eu') }}</dt>
            <dd>{{ pedido().arancelFormateado }}</dd>
          </div>
        }
        <!-- Solo en los pedidos anteriores al IVA incluido: en los demás ya va dentro de cada importe. -->
        @if (pedido().impuestosFormateado) {
          <div class="flex justify-between" data-testid="pedido-iva">
            <dt class="text-ink-500">{{ t('order.detail.tax') }}</dt>
            <dd>{{ pedido().impuestosFormateado }}</dd>
          </div>
        }
        <div class="flex justify-between border-t border-ink-100 pt-1.5 mt-1.5 font-medium">
          <dt>
            {{ t('checkout.total') }}
            @if (pedido().iva?.modo === 'incluido') {
              <span class="ml-1 text-xs font-normal text-ink-500" data-testid="iva-incluido">{{
                t('order.detail.tax_included')
              }}</span>
            }
          </dt>
          <dd>{{ pedido().totalFormateado || '—' }}</dd>
        </div>
      </dl>
      @if (pedido().iva; as iva) {
        @if (iva.modo === 'al-recibir' && iva.importeFormateado) {
          <nx-iva-al-recibir class="mt-2 text-sm" [iva]="iva" />
        }
      }
      @if (pedido().notas; as notas) {
        <div class="mt-3 text-xs text-ink-500">
          <strong>{{ t('checkout.notes') }}:</strong> {{ notas }}
        </div>
      }
    </div>
  `,
})
export class ResumenDePago {
  readonly pedido = input.required<Pedido>();

  protected readonly t = inject(TraduccionService).t;

  /** Un envío a cero se anuncia como gratis, igual que en el checkout. */
  protected envio(): string {
    const importe = this.pedido().envioFormateado;
    return esImporteCero(importe) ? this.t('catalog.product.free_ship') : importe || '—';
  }
}
