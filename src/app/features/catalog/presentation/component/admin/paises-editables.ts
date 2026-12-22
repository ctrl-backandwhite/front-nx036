import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { SelectorDePaises } from '@ds/component/pais/selector-de-paises';
import { FichaDeProducto } from '../../../domain/model/producto';
import { EditaLaFicha } from '../../../application/use-case/edita-la-ficha.use-case';

/**
 * Los países donde está el producto, editables desde la propia ficha: uno, varios, todos o ninguno.
 *
 * <p>SOLO para el administrador y en diferido, como el desglose. El dato sirve para mostrar y filtrar: no cambia
 * envío, aduana ni precio.
 */
@Component({
  selector: 'nx-paises-editables',
  imports: [SelectorDePaises],
  host: { class: 'block' },
  template: `
    <div class="mt-2 rounded-lg border border-warning/40 bg-warning/10 p-3" data-testid="editor-de-paises">
      <nx-selector-de-paises
        idCampo="ficha-paises"
        [marcador]="t('filters.search')"
        [elegidos]="elegidos()"
        (cambia)="elegidos.set($event)"
      />
      <div class="mt-2 flex justify-end gap-2">
        <button type="button" class="btn btn-sm btn-ghost" [disabled]="guardando()" (click)="cancela.emit()">
          {{ t('actions.cancel') }}
        </button>
        <button
          type="button"
          class="btn btn-sm btn-primary"
          [disabled]="guardando() || !hayCambios()"
          (click)="guarda()"
        >
          {{ t('actions.save') }}
        </button>
      </div>
    </div>
  `,
})
export class PaisesEditables {
  readonly ficha = input.required<FichaDeProducto>();
  readonly cambiada = output<FichaDeProducto>();
  readonly cancela = output<void>();

  private readonly editor = inject(EditaLaFicha);
  private readonly avisos = inject(AvisosStore);
  protected readonly t = inject(TraduccionService).t;

  private readonly guardados = computed<readonly string[]>(() => this.ficha().paisesConStock ?? []);
  protected readonly elegidos = linkedSignal<readonly string[]>(() => this.guardados());
  protected readonly guardando = signal(false);
  protected readonly hayCambios = computed(
    () => [...this.elegidos()].sort().join() !== [...this.guardados()].sort().join(),
  );

  protected async guarda(): Promise<void> {
    this.guardando.set(true);
    const resultado = await this.editor.guardaPaises(this.ficha().id, this.elegidos());
    this.guardando.set(false);
    if (!resultado.ok) {
      this.avisos.error(resultado.error.mensaje || this.t('admin.catalog.edit.error'));
      return;
    }
    this.avisos.exito(this.t('admin.catalog.edit.ok'));
    this.cambiada.emit(resultado.valor);
  }
}
