import { Component, computed, inject, input } from '@angular/core';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { EstadoDeRegistro } from '../../../domain/logistica/model/registro-almacen';

/** El color de la insignia sigue los tokens del tema (daisyUI): vale en claro y en oscuro. */
const CLASE_POR_ESTADO: Record<EstadoDeRegistro, string> = {
  PENDING: 'badge-warning',
  SUBMITTING: 'badge-info',
  DRAFT: 'badge-info',
  REGISTERED: 'badge-success',
  FAILED: 'badge-error',
  UNCERTAIN: 'badge-warning',
  CANCELLED: 'badge-ghost',
};

/** El estado de un registro en el almacén, con texto (no solo color) y el aviso de atención. */
@Component({
  selector: 'nx-insignia-de-registro',
  // Un elemento personalizado nace inline: se declara su display.
  host: { class: 'inline-flex' },
  template: `
    <span class="badge badge-sm whitespace-nowrap" [class]="clase()">
      {{ rotulo() }}
    </span>
  `,
})
export class InsigniaDeRegistro {
  readonly estado = input.required<EstadoDeRegistro>();

  private readonly t = inject(TraduccionService).t;

  protected readonly clase = computed(() => CLASE_POR_ESTADO[this.estado()] ?? 'badge-ghost');
  protected readonly rotulo = computed(() =>
    this.t('admin.pack.status_' + this.estado().toLowerCase()),
  );
}
