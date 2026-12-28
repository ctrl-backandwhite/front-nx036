import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPencil } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { FichaDeProducto } from '../../../domain/model/producto';
import { EditaLaFicha } from '../../../application/use-case/edita-la-ficha.use-case';

/** El mismo tope que valida el servidor. */
const MINIMO_MAS_ALTO = 10_000;

/**
 * Cuántas unidades hay que comprar como poco, editable desde la ficha. Es del PRODUCTO, sumando sus variantes.
 *
 * <p>SOLO para el administrador. Avisa de que un mínimo mayor que 1 puede bajar el precio —hay una regla de margen
 * para eso—: sin decirlo, el precio cambiaría al guardar sin que nadie supiera por qué.
 */
@Component({
  selector: 'nx-pedido-minimo-editable',
  imports: [FaIconComponent],
  host: { class: 'block' },
  template: `
    <div class="mt-3 pt-3 border-t border-base-300 text-sm" data-testid="pedido-minimo">
      <div class="flex flex-wrap items-center gap-2">
        <span class="opacity-70">{{ t('quickview.moq') }}:</span>
        @if (editando()) {
          <input
            type="number" min="1" step="1" inputmode="numeric" class="input input-sm w-24! text-right"
            data-testid="pedido-minimo-valor" [class.input-error]="!valido()"
            [attr.aria-label]="t('quickview.moq')" [value]="escrito() ?? ''"
            (input)="escribe($event)" (keydown.enter)="guarda()" (keydown.escape)="cierra()"
          />
          <button
            type="button" class="btn btn-sm btn-primary" data-testid="pedido-minimo-guardar"
            [disabled]="guardando() || !valido() || escrito() === ficha().moq" (click)="guarda()"
          >
            {{ t('actions.save') }}
          </button>
          <button type="button" class="btn btn-sm btn-ghost" [disabled]="guardando()" (click)="cierra()">
            {{ t('actions.cancel') }}
          </button>
        } @else {
          <strong>{{ ficha().moq }}</strong>
          <button
            type="button" class="btn btn-ghost btn-xs" data-testid="pedido-minimo-editar"
            [title]="t('pdp.moq.edit')" [attr.aria-label]="t('pdp.moq.edit')" (click)="editando.set(true)"
          >
            <fa-icon [icon]="lapiz" class="text-[11px]" />
          </button>
        }
      </div>
      @if (editando()) {
        <p class="text-xs opacity-70 mt-1">{{ t('pdp.moq.hint') }}</p>
      }
    </div>
  `,
})
export class PedidoMinimoEditable {
  readonly ficha = input.required<FichaDeProducto>();
  readonly cambiada = output<FichaDeProducto>();

  private readonly editor = inject(EditaLaFicha);
  private readonly avisos = inject(AvisosStore);
  protected readonly t = inject(TraduccionService).t;
  protected readonly lapiz = faPencil;

  protected readonly editando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly escrito = linkedSignal<number | null>(() => this.ficha().moq);
  protected readonly valido = computed(() => {
    const valor = this.escrito();
    return valor !== null && Number.isInteger(valor) && valor >= 1 && valor <= MINIMO_MAS_ALTO;
  });

  protected escribe(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).valueAsNumber;
    this.escrito.set(Number.isFinite(valor) ? valor : null);
  }

  protected cierra(): void {
    this.escrito.set(this.ficha().moq);
    this.editando.set(false);
  }

  protected async guarda(): Promise<void> {
    const valor = this.escrito();
    if (valor === null || !this.valido() || valor === this.ficha().moq || this.guardando()) {
      return;
    }
    this.guardando.set(true);
    const resultado = await this.editor.guardaPedidoMinimo(this.ficha().id, valor);
    this.guardando.set(false);
    if (!resultado.ok) {
      this.avisos.error(resultado.error.mensaje || this.t('admin.catalog.edit.error'));
      return;
    }
    this.avisos.exito(this.t('admin.catalog.edit.ok'));
    this.editando.set(false);
    this.cambiada.emit(resultado.valor);
  }
}
