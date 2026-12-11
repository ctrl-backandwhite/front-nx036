import { Component, computed, inject, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconDefinition, faCloud, faDove } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';

interface Distintivo {
  readonly icono: IconDefinition;
  readonly clase: string;
  /** Clave del rótulo que leen el lector de pantalla y el rótulo emergente. */
  readonly rotulo: string;
}

/**
 * El icono de cada transportista.
 *
 * <p>Los dibujos salen del nombre chino de cada empresa —云途 lleva «nube» y 菜鸟 lleva «pájaro»— para que
 * dentro de casa se reconozcan, sin ser su logotipo ni decirle a quien compra con quién trabajamos.
 */
const DISTINTIVOS: Readonly<Record<string, Distintivo>> = {
  YUNEXPRESS: { icono: faCloud, clase: 'text-info', rotulo: 'checkout.shipping_carrier.a' },
  FOURPX: { icono: faDove, clase: 'text-success', rotulo: 'checkout.shipping_carrier.b' },
};

/**
 * Distingue con qué empresa viaja el paquete SIN nombrarla (decisión del titular, 10-dic-2026).
 *
 * <p>De uno que no se conoce no se pinta nada: enseñar su identificador sería decir el nombre.
 */
@Component({
  selector: 'nx-distintivo-de-transportista',
  host: { class: 'inline-block align-middle' },
  imports: [FaIconComponent],
  template: `
    @if (distintivo(); as d) {
      <span role="img" [attr.aria-label]="t(d.rotulo)" [title]="t(d.rotulo)" [class]="d.clase">
        <fa-icon [icon]="d.icono" aria-hidden="true" />
      </span>
    }
  `,
})
export class DistintivoDeTransportista {
  /** El identificador del transportista («YUNEXPRESS», «FOURPX»), tal como llega en la cotización. */
  readonly idDeTransportista = input<string | undefined>(undefined);

  protected readonly t = inject(TraduccionService).t;

  protected readonly distintivo = computed(() => {
    const id = this.idDeTransportista();
    return id ? DISTINTIVOS[id] : undefined;
  });
}
