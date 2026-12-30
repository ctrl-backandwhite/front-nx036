import { Component, inject, input } from '@angular/core';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { GuiaPuntos } from '@ds/component/guia-puntos/guia-puntos';
import { DistintivoDeTransportista } from '@ds/component/transportista/distintivo-de-transportista';
import { IvaAlRecibir } from '@ds/component/iva-al-recibir/iva-al-recibir';
import { esImporteCero } from '@shared/data/importe-cero';
import { Iva } from '@shared/data/iva';
import { CotizacionDeEnvio, OpcionDeEnvio } from '../../domain/model/cotizacion-de-envio';
import { InfoDeAranceles } from './info-de-aranceles';
import { rotuloDelCanal } from './rotulo-del-canal';

/**
 * El desglose del pedido: subtotal, envío, arancel y total, con el IVA ya dentro de cada uno.
 *
 * <p>TODOS los importes llegan escritos por el servidor. Aquí no hay una sola operación con dinero: ni
 * para el total, ni para restar la subvención, ni «para enseñar un aproximado».
 *
 * <p>Cada concepto se enseña en UNA línea y con lo que se paga, ya descontado lo que ponemos nosotros
 * (decisión del titular, 19-nov-2026). Antes eran tres —la tarifa, el descuento y «a pagar»— mientras la
 * tarjeta de la opción de envío enseñaba la tarifa íntegra: dos precios distintos para el mismo envío.
 *
 * <p>Sin país no se finge un total. Enseñar el subtotal como total decía un precio final que no era: en un
 * pedido de prueba pasó de 6,20 € a 14,06 € al elegir España.
 */
@Component({
  // Nace en BLOQUE: un elemento personalizado es `inline` por defecto y un inline ignora
  // los márgenes verticales, así que bajo un contenedor con `space-y` se pega al de al lado.
  host: { class: 'block' },
  selector: 'nx-desglose-del-pedido',
  imports: [GuiaPuntos, InfoDeAranceles, DistintivoDeTransportista, IvaAlRecibir],
  template: `
    <div class="text-sm space-y-1.5">
      <div class="flex items-baseline" data-testid="desglose-subtotal">
        <span class="text-ink-500">{{ t('cart.subtotal') }}</span>
        <nx-guia-puntos />
        <span>{{ subtotal() }}</span>
      </div>

      @if (cubierto() && (cotizacion()?.descuentoCentimos ?? 0) > 0) {
        <div class="flex items-baseline text-emerald-600">
          <span>{{ t('checkout.discount') }}</span>
          <nx-guia-puntos />
          <span>−{{ cotizacion()?.descuentoFormateado }}</span>
        </div>
      }

      @if (cubierto() && (cotizacion()?.descuentoPorLaCompraCentimos ?? 0) > 0) {
        <div class="flex items-baseline text-emerald-600" data-testid="desglose-descuento-compra">
          <span>{{ t('checkout.purchase_discount') }}</span>
          <nx-guia-puntos />
          <span>−{{ cotizacion()?.descuentoPorLaCompraFormateado }}</span>
        </div>
      }

      <div class="flex items-baseline text-ink-500" data-testid="desglose-envio">
        <!-- El plazo es el del canal con el que se ha cotizado, no el genérico del país: si se elige uno
             más rápido y el resumen sigue diciendo el plazo del más barato, se está anunciando una fecha
             de entrega que no es la contratada. -->
        <span>
          {{ t('order.detail.shipping') }}
          @if (cubierto()) {
            <span class="block text-xs opacity-70">
              <nx-distintivo-de-transportista
                class="mr-1"
                [idDeTransportista]="opcionCotizada()?.idDeTransportista"
              />
              {{ rotuloDelEnvio() }} · {{ plazo() }} {{ t('checkout.ship_days') }}
            </span>
            @if (paquetes() > 1) {
              <span class="block text-xs opacity-70" data-testid="desglose-paquetes">{{
                tCon('checkout.ships_in_parcels', { n: paquetes() })
              }}</span>
            }
          }
        </span>
        <nx-guia-puntos />
        <span>{{ importeDelEnvio() }}</span>
      </div>

      @if (hayArancel()) {
        <div class="flex items-baseline text-ink-500" data-testid="desglose-aranceles">
          <span>{{ t('checkout.customs_eu') }}<nx-info-de-aranceles /></span>
          <nx-guia-puntos />
          <span>{{ importeDelArancel() }}</span>
        </div>
      }

      <!-- Cuando el impuesto no va en el total hay que DECIRLO: sin línea de impuesto, quien compra da
           por hecho que está incluido, y se entera de que no en la puerta de su casa. -->
      @if (cubierto() && cotizacion()?.impuestosAlRecibir) {
        <p
          class="text-[12px] text-warning-content/90 bg-warning/10 border border-warning/30 rounded p-2"
          data-testid="desglose-impuestos-al-recibir"
        >
          {{ t('checkout.taxes_on_delivery') }}
        </p>
      }

      <!-- Mientras llega la cotización se reserva la línea que puede venir —el arancel— en vez
           de dejar el resumen corto y que luego dé un salto. Es una barra y no un rótulo a propósito: hasta
           que no responde el servidor no se sabe QUÉ conceptos tiene ese destino, y escribir «Aranceles»
           para después quitarlo sería prometer algo que quizá no aplique. -->
      @if (enEspera()) {
        <div class="space-y-1.5" data-testid="desglose-en-espera" aria-hidden="true">
          @for (fila of filasEnEspera; track fila) {
            <div class="flex items-baseline">
              <span class="h-3 w-24 animate-pulse rounded bg-ink-100"></span>
              <nx-guia-puntos />
              <span class="h-3 w-14 animate-pulse rounded bg-ink-100"></span>
            </div>
          }
        </div>
      }

      <div class="border-t border-ink-100 pt-2 mt-2 flex items-baseline font-medium text-base"
           data-testid="desglose-total">
        <span>
          {{ t('checkout.total') }}
          @if (!enEspera() && iva()?.modo === 'incluido') {
            <span class="ml-1 text-xs font-normal text-ink-500" data-testid="iva-incluido">{{
              t('order.detail.tax_included')
            }}</span>
          }
        </span>
        <nx-guia-puntos />
        @if (!hayPais()) {
          <span class="text-[12px] font-normal text-ink-500">{{
            t('checkout.pick_country_for_total')
          }}</span>
        } @else if (enEspera()) {
          <!-- Ni el subtotal ni un cero: cualquier cifra aquí se lee como el importe final. Con dos
               artículos a España el subtotal eran 23,31 € y lo que se cobra, 51,27 €. -->
          <span class="inline-block h-4 w-20 animate-pulse rounded bg-ink-100" aria-hidden="true"></span>
          <span class="sr-only">{{ t('common.loading') }}</span>
        } @else {
          <span>{{ cubierto() ? cotizacion()?.totalFormateado : subtotal() }}</span>
        }
      </div>

      <!-- Debajo del total y no encima: lo que está encima se lee como sumado. -->
      @if (!enEspera() && iva(); as iva) {
        @if (iva.modo === 'al-recibir' && iva.importeFormateado) {
          <nx-iva-al-recibir [iva]="iva" />
        }
      }
    </div>
  `,
})
export class DesgloseDelPedido {
  readonly cotizacion = input<CotizacionDeEnvio | undefined>(undefined);
  readonly subtotal = input.required<string>();
  readonly hayPais = input.required<boolean>();
  /** El canal con el que se ha cotizado: su plazo es el que se anuncia. */
  readonly opcionCotizada = input<OpcionDeEnvio | undefined>(undefined);
  /** Si el servidor está cotizando ahora mismo. */
  readonly cargando = input(false);

  /** Cuántas líneas se reservan mientras se cotiza: el arancel del destino. */
  protected readonly filasEnEspera = [0];

  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;
  protected readonly tCon = this.traduccion.tCon;

  protected iva(): Iva | undefined {
    return this.cubierto() ? this.cotizacion()?.iva : undefined;
  }

  protected cubierto(): boolean {
    return this.cotizacion()?.cubierto === true;
  }

  /**
   * ¿Hay país elegido pero todavía no se sabe lo que cuesta?
   *
   * <p>Es el estado que faltaba. Hasta ahora solo se distinguía «sin país» de «cotizado», así que al
   * recargar el checkout con una dirección puesta el resumen enseñaba el subtotal en la casilla del
   * total durante un par de segundos — un importe que no era el que se iba a cobrar.
   */
  protected enEspera(): boolean {
    return this.hayPais() && (this.cargando() || this.cotizacion() === undefined);
  }

  protected hayArancel(): boolean {
    return this.cubierto() && (this.cotizacion()?.recargoDeAduanaCentimos ?? 0) > 0;
  }

  protected paquetes(): number {
    return this.cotizacion()?.paquetes ?? 0;
  }

  /** La línea de la opción cotizada; «Envío estándar» si el servidor no la dijo. */
  protected rotuloDelEnvio(): string {
    return rotuloDelCanal(this.opcionCotizada(), this.t) ?? this.t('tracking.carrier_default');
  }

  protected plazo(): string {
    const cotizacion = this.cotizacion();
    const minimo = this.opcionCotizada()?.diasMinimos ?? cotizacion?.diasMinimos ?? 0;
    const maximo = this.opcionCotizada()?.diasMaximos ?? cotizacion?.diasMaximos ?? 0;
    return `${minimo}–${maximo}`;
  }

  /** Sin país no hay tarifa; con país no cubierto se dice, mientras viaja se espera y a cero es gratis. */
  protected importeDelEnvio(): string {
    if (!this.hayPais()) {
      return '—';
    }
    const cotizacion = this.cotizacion();
    if (!cotizacion) {
      return '…';
    }
    if (!cotizacion.cubierto) {
      return this.t('checkout.ship_unsupported_short');
    }
    const importe = cotizacion.envioNetoFormateado ?? cotizacion.envioFormateado ?? '…';
    return esImporteCero(importe) ? this.t('catalog.product.free_ship') : importe;
  }

  /** Lo que se paga de arancel; el íntegro solo si el servidor no mandó el neto. */
  protected importeDelArancel(): string {
    const cotizacion = this.cotizacion();
    return cotizacion?.aranceLNetoFormateado ?? cotizacion?.recargoDeAduanaFormateado ?? '';
  }
}
