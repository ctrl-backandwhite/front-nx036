import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPencil } from '@fortawesome/free-solid-svg-icons';
import { SesionActual } from '@core/auth/sesion-actual';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { PreferenciasService } from '@core/preferences/preferencias';
import { FichaDeProducto, VarianteDeProducto } from '../../domain/model/producto';
import { enCentimetros, hayBascula, volumenCm3 } from '../../domain/model/catalogo-auxiliar';
import { rotuloDeOpcion, traduccionesDeValores } from '../../domain/model/rotulos-de-variante';
import { BasculaEditable } from './admin/bascula-editable';
import { claveDeEje } from '@shared/i18n/ejes-de-variante';

/** Con más de diez variantes la tabla se colapsa, igual que las tallas. */
const TOPE_ANTES_DE_COLAPSAR = 10;

/**
 * La báscula del producto: peso y medidas REALES por variante.
 *
 * <p>El peso decide el porte, así que no es un dato de adorno: es lo que hace que el envío que se
 * cobra sea el que de verdad cuesta. El volumen se CALCULA, no viaja.
 *
 * <p>La variante guarda el valor tal y como vino del proveedor («藏青色») y la traducción está en las
 * opciones del producto. Sin ese cruce, la tabla enseñaba los colores en chino aunque el resto de la
 * ficha estuviera en español.
 */
@Component({
  // Nace en BLOQUE: un elemento personalizado es `inline` por defecto y un inline ignora
  // los márgenes verticales, así que bajo un contenedor con `space-y` se pega al de al lado.
  host: { class: 'block' },
  selector: 'nx-bascula-variantes',
  imports: [FaIconComponent, BasculaEditable],
  template: `
    <div class="card card-border bg-base-100">
      <div class="card-body">
        <div class="flex items-center justify-between gap-2">
          <h2 class="card-title">{{ t('pdp.scale.title') }}</h2>
          @if (sesion.esAdministrador() && !editando()) {
            <button type="button" class="btn btn-sm btn-outline" data-testid="edita-bascula" (click)="editando.set(true)">
              <fa-icon [icon]="lapiz" class="text-[11px]" />
              {{ t('actions.edit') }}
            </button>
          }
        </div>
        @if (sesion.esAdministrador() && editando()) {
          @defer (on immediate) {
            <nx-bascula-editable [ficha]="ficha()" (cambiada)="guardada($event)" (cancela)="editando.set(false)" />
          }
        } @else if (!hayDatos()) {
          <p class="text-[13px] opacity-70 mt-1">{{ t('pdp.scale.empty') }}</p>
        } @else {
          <div class="overflow-x-auto mt-1">
            <table class="table table-zebra table-sm">
              <thead>
                <tr>
                  @for (eje of ejes(); track eje) {
                    <th class="font-medium">{{ nombreDeEje(eje) }}</th>
                  }
                  <th class="font-medium text-right">{{ t('pdp.scale.length') }}</th>
                  <th class="font-medium text-right">{{ t('pdp.scale.width') }}</th>
                  <th class="font-medium text-right">{{ t('pdp.scale.height') }}</th>
                  <th class="font-medium text-right">{{ t('pdp.scale.volume') }}</th>
                  <th class="font-medium text-right">{{ t('pdp.scale.weight') }}</th>
                </tr>
              </thead>
              <tbody>
                @for (variante of visibles(); track variante.id) {
                  <tr>
                    @for (eje of ejes(); track eje) {
                      <td>{{ valorDelEje(variante, eje) }}</td>
                    }
                    <td class="text-right font-mono">{{ cm(variante.largoMm) }}</td>
                    <td class="text-right font-mono">{{ cm(variante.anchoMm) }}</td>
                    <td class="text-right font-mono">{{ cm(variante.altoMm) }}</td>
                    <td class="text-right font-mono">{{ volumen(variante) }}</td>
                    <td class="text-right font-mono">{{ peso(variante) }}</td>
                  </tr>
                }
              </tbody>
            </table>
            @if (colapsable()) {
              <button
                type="button"
                (click)="desplegada.set(!desplegada())"
                class="btn btn-ghost btn-sm w-full mt-2 text-primary font-normal"
              >
                {{
                  desplegada()
                    ? t('pdp.size.show_less')
                    : t('pdp.size.show_more') + ' (' + (variantes().length - tope) + ')'
                }}
              </button>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class BasculaVariantes {
  readonly ficha = input.required<FichaDeProducto>();
  /** La ficha ya corregida, tal como la devuelve el servidor. */
  readonly cambiada = output<FichaDeProducto>();

  private readonly preferencias = inject(PreferenciasService);
  protected readonly t = inject(TraduccionService).t;
  protected readonly tope = TOPE_ANTES_DE_COLAPSAR;
  protected readonly desplegada = signal(false);
  protected readonly sesion = inject(SesionActual);
  protected readonly editando = signal(false);
  protected readonly lapiz = faPencil;

  /**
   * Solo las variantes ACTIVAS.
   *
   * <p>Una variante desactivada no se puede comprar, así que su peso y sus medidas no le sirven a
   * nadie: la tabla estaba prometiendo pesos de combinaciones que no se pueden pedir. Y como una
   * variante retirada suele ser justo la que quedó con datos viejos —un color que ya no figura entre
   * las opciones del producto—, era también por donde asomaban los valores en chino sin traducir.
   */
  protected readonly variantes = computed(() => this.ficha().variantes.filter((v) => v.activa));
  protected readonly hayDatos = computed(() => hayBascula(this.variantes()));
  protected readonly ejes = computed(() => Object.keys(this.variantes()[0]?.opciones ?? {}));
  protected readonly colapsable = computed(() => this.variantes().length > TOPE_ANTES_DE_COLAPSAR);
  protected readonly visibles = computed(() =>
    this.desplegada() || !this.colapsable()
      ? this.variantes()
      : this.variantes().slice(0, TOPE_ANTES_DE_COLAPSAR),
  );

  private readonly traducciones = computed(() =>
    traduccionesDeValores(this.ficha().ejesDeVariante, this.preferencias.idioma()),
  );

  /**
   * El rótulo de la columna, en el idioma de quien mira.
   *
   * <p>Antes componía la clave con `attr.` + el nombre en minúsculas. Eso acierta con «Color»
   * —existe `attr.color`— y FALLA con «Talla», cuya clave se llama `attr.size`: la columna de
   * tallas salía en español fijo en los ocho idiomas. Ahora usa el mismo mapa que el selector de
   * color, que es el que sabe que «talla» y «tamaño» comparten clave.
   */
  protected nombreDeEje(clave: string): string {
    const traduccion = claveDeEje(clave);
    return traduccion ? this.t(traduccion) : clave;
  }

  protected valorDelEje(variante: VarianteDeProducto, eje: string): string {
    return rotuloDeOpcion(variante, eje, this.traducciones(), this.preferencias.idioma());
  }

  protected guardada(ficha: FichaDeProducto): void {
    this.editando.set(false);
    this.cambiada.emit(ficha);
  }

  protected cm(milimetros?: number): string {
    return enCentimetros(milimetros);
  }

  protected volumen(variante: VarianteDeProducto): string {
    return volumenCm3(variante);
  }

  protected peso(variante: VarianteDeProducto): string {
    return variante.pesoGramos != null && variante.pesoGramos > 0
      ? variante.pesoGramos.toLocaleString()
      : '—';
  }
}
