import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { CODIGOS_ISO_DE_PAISES, nombreDePaisEnIdioma } from './nombres-de-paises';
import { banderaDePais } from './paises';

/** Minúsculas y sin acentos, para comparar lo tecleado con los nombres («espana» encuentra «España»). */
function sinTildes(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

interface OpcionDePais {
  readonly codigo: string;
  readonly etiqueta: string;
  /** Lo que se compara con el buscador: nombre y código, sin tildes. */
  readonly clave: string;
}

/**
 * Buscador + lista múltiple con todos los países ISO 3166-1, para marcar dónde está un producto.
 *
 * <p>Mismo patrón que el selector de categorías del panel: el texto del buscador es solo de la pantalla
 * y NUNCA sale de aquí; lo que sale por `cambia` son los códigos marcados. Lo ya elegido se queda
 * visible aunque no case con el buscador, porque la elección se lee de las opciones marcadas del DOM:
 * una opción filtrada fuera dejaría de contar y se perdería al guardar sin que nadie lo viera.
 *
 * <p>Los nombres salen de `Intl.DisplayNames` en el idioma activo, no de los diccionarios.
 *
 * <p>`idCampo` es el id de la lista (el `label` del padre apunta a él); el buscador es `{idCampo}-filtro`.
 */
@Component({
  selector: 'nx-selector-de-paises',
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
      multiple
      class="select select-bordered text-sm w-full h-40"
      (change)="elige($event)"
    >
      @for (opcion of visibles(); track opcion.codigo) {
        <option [value]="opcion.codigo" [selected]="elegidos().includes(opcion.codigo)">
          {{ opcion.etiqueta }}
        </option>
      }
    </select>
  `,
})
export class SelectorDePaises {
  /** Los códigos ISO marcados ahora. */
  readonly elegidos = input<readonly string[]>([]);
  readonly idCampo = input.required<string>();
  readonly marcador = input('');

  /** Los códigos marcados, tal y como quedan tras cada cambio. */
  readonly cambia = output<readonly string[]>();

  private readonly traduccion = inject(TraduccionService);
  private readonly modelo = signal({ texto: '' });
  protected readonly formulario = form(this.modelo);

  private readonly opciones = computed<readonly OpcionDePais[]>(() => {
    const idioma = this.traduccion.idioma();
    return CODIGOS_ISO_DE_PAISES.map((codigo) => {
      const nombre = nombreDePaisEnIdioma(codigo, idioma);
      return {
        codigo,
        etiqueta: `${banderaDePais(codigo)} ${nombre}`,
        clave: sinTildes(`${nombre} ${codigo}`),
      };
    }).sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, idioma));
  });

  protected readonly visibles = computed(() => {
    const buscado = sinTildes(this.modelo().texto.trim());
    if (buscado === '') {
      return this.opciones();
    }
    const elegidos = this.elegidos();
    return this.opciones().filter(
      (o) => elegidos.includes(o.codigo) || o.clave.includes(buscado),
    );
  });

  protected elige(evento: Event): void {
    const marcados = Array.from((evento.target as HTMLSelectElement).selectedOptions).map(
      (opcion) => opcion.value,
    );
    this.cambia.emit(marcados);
  }
}
