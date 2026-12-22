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
  /** Por él se ordena: con la bandera delante, el orden era el de los emojis. */
  readonly nombre: string;
  readonly etiqueta: string;
  /** Lo que se compara con el buscador: nombre y código, sin tildes. */
  readonly clave: string;
}

/**
 * Buscador y casillas con todos los países ISO 3166-1, para marcar dónde está un producto: uno, varios o todos.
 *
 * <p>Son casillas y no una lista múltiple del navegador: aquella exigía Ctrl+clic, que en el móvil no existe, y un
 * clic normal borraba lo que ya había elegido.
 *
 * <p>El texto del buscador es solo de la pantalla: lo que sale por `cambia` son los códigos marcados, también los que
 * el buscador esconde. «Marcar todos» y «Quitar todos» valen para TODOS los países, no solo para los que se ven.
 *
 * <p>Los nombres salen de `Intl.DisplayNames` en el idioma activo, no de los diccionarios.
 *
 * <p>`idCampo` es el id del grupo; el buscador es `{idCampo}-filtro`.
 */
@Component({
  selector: 'nx-selector-de-paises',
  imports: [FormField],
  host: { class: 'block' },
  template: `
    <input
      [id]="idCampo() + '-filtro'"
      type="search"
      class="input input-bordered input-sm mb-1 w-full"
      [placeholder]="marcador()"
      [attr.aria-label]="marcador()"
      [formField]="formulario.texto"
    />
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1 text-xs">
      <button type="button" class="btn btn-xs btn-ghost" (click)="marcaTodos()">
        {{ t('countries.mark_all') }}
      </button>
      <button
        type="button"
        class="btn btn-xs btn-ghost"
        [disabled]="elegidos().length === 0"
        (click)="cambia.emit([])"
      >
        {{ t('countries.clear_all') }}
      </button>
      <span class="ml-auto opacity-70" data-testid="paises-marcados">{{ elegidos().length }} / {{ total }}</span>
    </div>
    <div
      [id]="idCampo()"
      role="group"
      [attr.aria-label]="t('product.stock_in')"
      class="h-48 overflow-y-auto rounded-lg border border-base-300 p-1"
    >
      @for (opcion of visibles(); track opcion.codigo) {
        <label class="flex items-center gap-2 px-2 py-1.5 text-sm rounded cursor-pointer hover:bg-base-200">
          <input
            type="checkbox"
            class="checkbox checkbox-sm"
            [value]="opcion.codigo"
            [checked]="marcados().has(opcion.codigo)"
            (change)="alterna(opcion.codigo)"
          />
          {{ opcion.etiqueta }}
        </label>
      }
    </div>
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
  protected readonly t = this.traduccion.t;
  protected readonly total = CODIGOS_ISO_DE_PAISES.length;
  private readonly modelo = signal({ texto: '' });
  protected readonly formulario = form(this.modelo);

  protected readonly marcados = computed(() => new Set(this.elegidos()));

  private readonly opciones = computed<readonly OpcionDePais[]>(() => {
    const idioma = this.traduccion.idioma();
    return CODIGOS_ISO_DE_PAISES.map((codigo) => {
      const nombre = nombreDePaisEnIdioma(codigo, idioma);
      return {
        codigo,
        nombre,
        etiqueta: `${banderaDePais(codigo)} ${nombre}`,
        clave: sinTildes(`${nombre} ${codigo}`),
      };
    }).sort((a, b) => a.nombre.localeCompare(b.nombre, idioma));
  });

  protected readonly visibles = computed(() => {
    const buscado = sinTildes(this.modelo().texto.trim());
    return buscado === '' ? this.opciones() : this.opciones().filter((o) => o.clave.includes(buscado));
  });

  protected alterna(codigo: string): void {
    const actuales = this.elegidos();
    this.cambia.emit(
      actuales.includes(codigo) ? actuales.filter((c) => c !== codigo) : [...actuales, codigo],
    );
  }

  protected marcaTodos(): void {
    this.cambia.emit([...CODIGOS_ISO_DE_PAISES]);
  }
}
