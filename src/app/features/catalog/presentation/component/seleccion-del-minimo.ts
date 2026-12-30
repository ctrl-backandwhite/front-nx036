import { Component, computed, inject, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleCheck, faMinus, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { FichaDeProducto, VarianteDeProducto } from '../../domain/model/producto';
import { fotoParaCompartir } from '../../domain/model/galeria';
import { etiquetaDeVariante } from '../../domain/model/seleccion-de-variante';
import { SeleccionDeLaFicha } from '../seleccion-de-la-ficha';

/**
 * «Tu selección»: lo que se ha ido marcando de un producto con pedido mínimo, y cuánto falta.
 *
 * <p>Sustituye al diálogo «Pedido mínimo» que salía al abrir: aquello se leía una vez y se olvidaba;
 * esto está siempre encima de los botones de compra y enseña las variantes de TODOS los colores a la
 * vez, que es lo que la tabla de tallas —de un solo color— no puede enseñar.
 */
@Component({
  host: { class: 'block' },
  selector: 'nx-seleccion-del-minimo',
  imports: [FaIconComponent],
  template: `
    <section
      class="rounded-lg border p-3"
      [class]="completo() && marcadas() > 0 ? 'border-success' : 'border-base-300'"
      data-testid="seleccion-minimo"
      aria-labelledby="nx-seleccion-titulo"
    >
      <div class="flex items-baseline justify-between gap-2">
        <h3 id="nx-seleccion-titulo" class="text-[13px] font-medium">{{ t('product.selection.title') }}</h3>
        <span class="text-[13px] font-semibold" role="status" data-testid="seleccion-cuenta">
          @if (completo() && marcadas() > 0) {
            <fa-icon [icon]="iconos.hecho" class="text-success" />
          }
          @if (objetivo() > 0) {
            {{ tCon('product.selection.count', { n: marcadas(), moq: objetivo() }) }}
          } @else {
            {{ t('product.qty') }} {{ marcadas() }}
          }
        </span>
      </div>
      <!-- Con el mínimo ya cubierto por el carrito no hay nada que llenar: una barra a tope parecería lo marcado ahora. -->
      @if (objetivo() > 0) {
        <progress
          class="progress mt-2 w-full"
          [class]="completo() ? 'progress-success' : 'progress-primary'"
          [value]="marcadas()"
          [max]="objetivo()"
          [attr.aria-label]="t('product.selection.title')"
        ></progress>
      }
      <p class="mt-1 text-xs opacity-70">
        @if (completo()) {
          {{ t('product.selection.done') }}
        } @else if (seleccion.lineasMarcadas().length === 0) {
          {{ t('product.selection.hint') }}
        } @else {
          {{ tCon('product.selection.missing', { n: seleccion.unidadesQueFaltan() }) }}
        }
        @if (seleccion.yaEnLaCesta() > 0) {
          · {{ tCon('product.selection.in_cart', { n: seleccion.yaEnLaCesta() }) }}
        }
      </p>

      @if (seleccion.lineasMarcadas().length > 0) {
        <!-- Con mínimos de cien y decenas de variantes la lista se desplaza por dentro: si creciera sin
             tope, los botones de compra se irían de la pantalla. -->
        <ul class="mt-2 max-h-72 divide-y divide-base-200 overflow-y-auto">
          @for (linea of seleccion.lineasMarcadas(); track linea.variante.id) {
            @let nombre = nombreDe(linea.variante);
            <li class="flex items-center gap-2 py-1.5" data-testid="seleccion-linea">
              @if (fotoDe(linea.variante); as foto) {
                <img [src]="foto" alt="" loading="lazy" class="h-10 w-10 shrink-0 rounded object-cover" />
              }
              <span class="min-w-0 flex-1 text-[13px] leading-tight line-clamp-2" [title]="nombre">{{ nombre }}</span>
              <div class="join shrink-0">
                <button
                  type="button"
                  class="btn btn-xs join-item min-h-9 w-8 px-0 sm:min-h-6"
                  (click)="seleccion.fijaVariante(linea.variante, linea.cantidad - 1)"
                  [attr.aria-label]="t('common.prev')"
                >
                  <fa-icon [icon]="iconos.menos" class="text-xs" />
                </button>
                <input
                  type="number"
                  min="0"
                  [max]="linea.variante.existencias"
                  [value]="linea.cantidad"
                  (change)="escribe(linea.variante, $event)"
                  class="input input-bordered input-xs join-item min-h-9 w-14 px-1 text-center sm:min-h-6"
                  [attr.aria-label]="t('product.qty') + ' ' + nombre"
                />
                <button
                  type="button"
                  class="btn btn-xs join-item min-h-9 w-8 px-0 sm:min-h-6"
                  [disabled]="linea.cantidad >= linea.variante.existencias"
                  (click)="seleccion.fijaVariante(linea.variante, linea.cantidad + 1)"
                  [attr.aria-label]="t('common.next')"
                >
                  <fa-icon [icon]="iconos.mas" class="text-xs" />
                </button>
              </div>
              <button
                type="button"
                class="btn btn-ghost btn-xs min-h-9 w-8 shrink-0 px-0 sm:min-h-6"
                data-testid="seleccion-quita"
                (click)="seleccion.fijaVariante(linea.variante, 0)"
                [attr.aria-label]="tCon('product.selection.remove', { variant: nombre })"
              >
                <fa-icon [icon]="iconos.quita" />
              </button>
            </li>
          }
        </ul>
      }

      <div class="mt-2 flex flex-wrap gap-2 empty:hidden">
        @if (seleccion.unidadesQueFaltan() > 0) {
          @if (seleccion.varianteParaCompletar(); as variante) {
            <button
              type="button"
              class="btn btn-outline btn-sm h-auto min-h-9 max-w-full py-1 text-left"
              data-testid="seleccion-completa"
              (click)="seleccion.completa()"
            >
              {{ tCon('product.selection.fill', { variant: nombreDe(variante) }) }}
              (+{{ seleccion.unidadesQueFaltan() }})
            </button>
          }
        }
        @if (seleccion.lineasMarcadas().length > 0) {
          <button
            type="button"
            class="btn btn-ghost btn-sm min-h-9"
            data-testid="seleccion-vacia"
            (click)="seleccion.deseleccionaTodo()"
          >
            {{ t('product.selection.clear') }}
          </button>
        }
      </div>
    </section>
  `,
})
export class SeleccionDelMinimo {
  readonly ficha = input.required<FichaDeProducto>();

  protected readonly seleccion = inject(SeleccionDeLaFicha);
  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;
  protected readonly tCon = this.traduccion.tCon;
  protected readonly iconos = { hecho: faCircleCheck, menos: faMinus, mas: faPlus, quita: faXmark };

  /** Solo lo marcado ahora. Lo del carrito se dice aparte: sumado aquí parecía que seguía elegido. */
  protected readonly marcadas = this.seleccion.unidadesElegidas;
  /** Lo que hay que marcar para llegar al mínimo, descontado lo que ya está en el carrito. */
  protected readonly objetivo = computed(() =>
    Math.max(0, this.ficha().moq - this.seleccion.yaEnLaCesta()),
  );
  protected readonly completo = computed(() => this.seleccion.unidadesQueFaltan() === 0);

  protected nombreDe(variante: VarianteDeProducto): string {
    return etiquetaDeVariante(variante) ?? this.ficha().titulo;
  }

  protected fotoDe(variante: VarianteDeProducto): string | undefined {
    return variante.imagen ?? this.ficha().imagenPrincipal ?? fotoParaCompartir(this.ficha().imagenes);
  }

  protected escribe(variante: VarianteDeProducto, evento: Event): void {
    const casilla = evento.target as HTMLInputElement;
    this.seleccion.fijaVariante(variante, casilla.valueAsNumber);
    // Si se pidió más de lo que hay, la señal puede quedarse igual y la casilla enseñaría lo tecleado.
    const quedan = this.seleccion.lineasMarcadas().find((linea) => linea.variante.id === variante.id);
    casilla.value = String(quedan?.cantidad ?? 0);
  }
}
