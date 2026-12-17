import { Component, computed, input, output, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { OpcionDeAmbito } from '../../../domain/gestion/port/precios.port';

/** Minúsculas y sin acentos, para comparar texto tecleado con rótulos. */
export function sinTildes(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/**
 * Buscador + desplegable de categorías de todo el árbol, para los editores del panel.
 *
 * <p>Lo usan la promoción (varias categorías) y la regla de margen (una sola): lo que cambia es
 * `multiple`. El texto del buscador es solo de la pantalla y nunca sale de aquí; lo que sale por
 * `cambia` son los identificadores marcados.
 *
 * <p>Lo ya elegido se queda visible aunque no case con el buscador, porque la elección se lee de las
 * opciones marcadas del DOM: una opción filtrada fuera dejaría de contar y se perdería al guardar sin
 * que nadie lo viera. La comparación no distingue mayúsculas ni tildes.
 *
 * <p>`idCampo` es el id del desplegable (el `label` del padre apunta a él); el buscador es
 * `{idCampo}-filtro`.
 */
@Component({
  selector: 'nx-selector-de-categorias',
  imports: [FormField],
  template: `
    <input
      [id]="idCampo() + '-filtro'"
      type="search"
      class="input input-bordered input-sm mb-1 w-full"
      [placeholder]="marcador()"
      [attr.aria-label]="marcador()"
      [formField]="formulario.texto"
    />
    <select
      [id]="idCampo()"
      [multiple]="multiple()"
      class="select select-bordered text-sm w-full"
      [class.h-48]="multiple()"
      (change)="elige($event)"
    >
      @if (!multiple()) {
        <option value="" [selected]="elegidas().length === 0">—</option>
      }
      @for (opcion of visibles(); track opcion.id) {
        <option [value]="opcion.id" [selected]="elegidas().includes(opcion.id)">
          {{ opcion.nombre }}
        </option>
      }
    </select>
  `,
})
export class SelectorDeCategorias {
  readonly opciones = input<readonly OpcionDeAmbito[]>([]);
  readonly elegidas = input<readonly string[]>([]);
  readonly multiple = input(false);
  readonly idCampo = input.required<string>();
  readonly marcador = input('');

  /** Los identificadores marcados, tal y como quedan tras cada cambio. */
  readonly cambia = output<readonly string[]>();

  private readonly modelo = signal({ texto: '' });
  protected readonly formulario = form(this.modelo);

  protected readonly visibles = computed(() => {
    const buscado = sinTildes(this.modelo().texto.trim());
    if (buscado === '') {
      return this.opciones();
    }
    const elegidas = this.elegidas();
    return this.opciones().filter(
      (o) => elegidas.includes(o.id) || sinTildes(o.nombre).includes(buscado),
    );
  });

  protected elige(evento: Event): void {
    const marcadas = Array.from((evento.target as HTMLSelectElement).selectedOptions)
      .map((opcion) => opcion.value)
      .filter((id) => id !== '');
    this.cambia.emit(marcadas);
  }
}
