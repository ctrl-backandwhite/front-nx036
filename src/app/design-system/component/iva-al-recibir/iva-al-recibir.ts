import { Component, computed, inject, input } from '@angular/core';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { Iva, tasaLegible } from '@shared/data/iva';

/** El IVA que se paga al recibir el paquete: una estimación que no está sumada en el total. */
@Component({
  host: { class: 'block' },
  selector: 'nx-iva-al-recibir',
  template: `
    <div class="flex items-baseline justify-between gap-3 text-ink-500" data-testid="iva-al-recibir">
      <span>{{ tCon('order.detail.tax_estimated', { tasa: tasa() }) }}</span>
      <span class="text-right">
        {{ iva().importeFormateado }}
        <span class="block text-xs">{{ t('order.detail.tax_on_delivery') }}</span>
      </span>
    </div>
  `,
})
export class IvaAlRecibir {
  readonly iva = input.required<Iva>();

  private readonly traduccion = inject(TraduccionService);
  protected readonly tasa = computed(() => tasaLegible(this.iva(), this.traduccion.idioma()));
  protected readonly t = this.traduccion.t;
  protected readonly tCon = this.traduccion.tCon;
}
