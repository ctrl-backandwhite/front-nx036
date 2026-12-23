import { Component, input } from '@angular/core';
import { Cargando } from './cargando';

/**
 * Contenido que se está sustituyendo: se queda a la vista, atenuado y sin poder pulsarse, con el indicador encima.
 *
 * <p>El indicador va fijo en la ventana y no centrado en el contenido: una lista larga tendría su centro muy por
 * debajo de lo que se ve. No tapa la cabecera ni el menú, que siguen sirviendo para ir a otro sitio.
 */
@Component({
  selector: 'nx-velo-de-carga',
  imports: [Cargando],
  template: `
    <div [class]="activo() ? 'opacity-40 pointer-events-none transition-opacity' : ''" [attr.aria-busy]="activo() || null">
      <ng-content />
    </div>
    @if (activo()) {
      <div class="fixed inset-0 z-30 grid place-items-center pointer-events-none" [class]="conMenuLateral() ? 'lg:left-64' : ''">
        <nx-cargando class="card px-6 shadow-pastel-md" />
      </div>
    }
  `,
  host: { class: 'block' },
})
export class VeloDeCarga {
  readonly activo = input.required<boolean>();
  /** En el panel, el menú lateral ocupa la izquierda: el indicador se centra en lo que queda. */
  readonly conMenuLateral = input(false);
}
