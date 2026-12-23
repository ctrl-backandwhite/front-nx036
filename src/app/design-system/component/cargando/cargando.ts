import { Component, inject, input } from '@angular/core';
import { TraduccionService } from '@core/i18n/traduccion.service';

/**
 * El indicador de carga de toda la web: el círculo girando y «Cargando…», en el idioma de quien mira.
 *
 * <p>Uno solo para que toda espera se reconozca igual. Lleva el texto VISIBLE, no solo para lectores de pantalla:
 * con las animaciones desactivadas, un círculo quieto no se entiende. Donde se sabe qué forma tendrá lo que
 * llega —tarjetas, filas— es mejor el esqueleto.
 */
@Component({
  selector: 'nx-cargando',
  template: `
    <span class="loading loading-spinner text-brand-600" [class]="compacto() ? 'loading-sm' : 'loading-lg'" aria-hidden="true"></span>
    <span>{{ t('common.loading') }}</span>
  `,
  host: {
    role: 'status',
    '[class]':
      '"flex items-center justify-center gap-3 text-sm text-ink-600 " + (compacto() ? "py-2" : "flex-col py-12")',
  },
})
export class Cargando {
  /** En una línea y sin aire alrededor: para celdas de tabla y huecos pequeños. */
  readonly compacto = input(false);

  protected readonly t = inject(TraduccionService).t;
}
