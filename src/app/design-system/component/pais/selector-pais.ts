import { Component, computed, input, model } from '@angular/core';
import { COUNTRIES } from '@shared/data/countries';
import { banderaDePais, nombreDePais } from './paises';

/** Un país que se puede ofrecer. Basta el código; el nombre del servidor solo cubre los que falten. */
export interface PaisPermitido {
  readonly codigo: string;
  readonly nombre?: string;
}

/**
 * El desplegable de país, con bandera y nombre.
 *
 * <p>En modo de solo lectura —el caso normal, porque el país lo detecta la dirección de red y solo un
 * administrador lo cambia— enseña bandera y nombre sin poder editarse.
 *
 * <p>Con `permitidos` ofrece SOLO esos países: es lo que usan las direcciones, donde un país al que no
 * se envía no sirve para nada (19-dic-2026). Sin la lista —todavía no ha llegado, o el servidor falló—
 * se ofrecen todos: es preferible eso a dejar a alguien sin poder comprar, y el servidor no cotiza un
 * destino sin cobertura de todos modos.
 */
@Component({
  selector: 'nx-selector-pais',
  template: `
    @if (soloLectura()) {
      <div [class]="(clase() || 'input mt-1') + ' bg-ink-50 flex items-center gap-2'">
        @if (valor()) {
          <span>{{ bandera(valor()) }} {{ nombre(valor()) }}</span>
        } @else {
          <span class="text-ink-400">{{ marcador() }}</span>
        }
      </div>
    } @else {
      <!--
        El marcador va marcado A MANO cuando el valor no está en la lista: si no, el navegador pinta la
        primera opción y parece que hay un país elegido que no es el que se guardó.
      -->
      <select
        [attr.aria-label]="etiqueta()"
        [value]="enLaLista() ? valor() : ''"
        (change)="elige($event)"
        [class]="clase() || 'input mt-1'"
      >
        <option value="" [selected]="!enLaLista()">{{ marcador() }}</option>
        @for (pais of paises(); track pais.code) {
          <option [value]="pais.code" [selected]="pais.code === valor()">
            {{ bandera(pais.code) }} {{ pais.name }}
          </option>
        }
      </select>
    }
  `,
})
export class SelectorPais {
  readonly valor = model('');
  readonly soloLectura = input(false);
  readonly clase = input('');
  readonly marcador = input('—');
  /**
   * El nombre accesible del desplegable. Sin él es un `select` anónimo: quien usa un lector de pantalla
   * oye «lista desplegable» sin saber de qué, y en un formulario con varios —prefijo, país, provincia—
   * no hay forma de distinguirlos.
   */
  readonly etiqueta = input('País');
  /** Los únicos países que se ofrecen; `null` = todos. */
  readonly permitidos = input<readonly PaisPermitido[] | null>(null);

  protected readonly paises = computed<readonly { code: string; name: string }[]>(() => {
    const permitidos = this.permitidos();
    if (!permitidos) {
      return COUNTRIES;
    }
    return permitidos
      .filter((pais) => !!pais.codigo)
      .map((pais) => {
        const code = pais.codigo.toUpperCase();
        const delCatalogo = COUNTRIES.find((c) => c.code === code);
        return { code, name: delCatalogo?.name ?? pais.nombre ?? code };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly enLaLista = computed(() =>
    this.paises().some((pais) => pais.code === this.valor()),
  );

  protected readonly bandera = banderaDePais;
  protected readonly nombre = nombreDePais;

  protected elige(evento: Event): void {
    this.valor.set((evento.target as HTMLSelectElement).value);
  }
}
