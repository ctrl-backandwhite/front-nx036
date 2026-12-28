import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { PreferenciasService } from '@core/preferences/preferencias';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { claveDeEje } from '@shared/i18n/ejes-de-variante';
import { FichaDeProducto } from '../../../domain/model/producto';
import {
  CampoDeBascula,
  FilaDeBascula,
  MedidasEnCm,
  OperacionDeBascula,
  aplicaEnLote,
  cambioDe,
  filaDe,
  filaValida,
  filasCambiadas,
  medidaValida,
  medidasEnCm,
  medidasEnMm,
  valorValido,
} from '../../../domain/model/edicion-de-bascula';
import { rotuloDeOpcion, traduccionesDeValores } from '../../../domain/model/rotulos-de-variante';
import { EditaLaFicha } from '../../../application/use-case/edita-la-ficha.use-case';

const MEDIDAS = ['largo', 'ancho', 'alto'] as const;

/**
 * La báscula, editable: una celda suelta o muchas filas a la vez.
 *
 * <p>SOLO para el administrador y en diferido. Nada se guarda hasta pulsar «Guardar», y entonces va todo en una
 * petición: el peso decide el envío que se cobra, y una tabla a medio guardar cobraría mal unas tallas sí y otras no.
 */
@Component({
  selector: 'nx-bascula-editable',
  host: { class: 'block' },
  template: `
    <div data-testid="editor-de-bascula">
      <fieldset class="rounded-lg border border-warning/40 bg-warning/10 p-3" [disabled]="!paquete()">
        <legend class="px-1 text-sm font-medium">{{ t('pdp.scale.edit.package') }}</legend>
        <p class="text-xs opacity-70 mb-2">{{ t(falloAlLeer() ? 'pdp.scale.edit.package_error' : 'pdp.scale.edit.package_hint') }}</p>
        <div class="flex flex-wrap gap-3">
          @for (campo of medidas; track campo) {
            <label class="flex flex-col gap-1 text-xs">
              {{ rotulo(campo) }}
              <input
                type="number" min="0.1" step="0.1" inputmode="decimal"
                class="input input-sm w-24! text-right"
                [class.input-error]="paquete() && !medidaValida(paquete()![campo])"
                [attr.data-testid]="'paquete-' + campo"
                [value]="paquete()?.[campo] ?? ''"
                (input)="cambiaPaquete(campo, $event)"
              />
            </label>
          }
        </div>
      </fieldset>

      @if (filas().length) {
        <div class="mt-4 flex flex-wrap items-end gap-3">
          @for (filtro of filtros(); track filtro.eje) {
            <label class="flex flex-col gap-1 text-xs">
              {{ filtro.nombre }}
              <select
                class="select select-sm w-40!"
                [attr.data-testid]="'filtro-' + filtro.eje"
                (change)="filtra(filtro.eje, $event)"
              >
                <option value="">{{ t('filters.all') }}</option>
                @for (valor of filtro.valores; track valor) {
                  <option [value]="valor" [selected]="valor === eleccion()[filtro.eje]">{{ valor }}</option>
                }
              </select>
            </label>
          }
          <span class="text-sm pb-2" role="status" data-testid="bascula-elegidas">{{ resumen() }}</span>
        </div>

        <div class="mt-3 flex flex-wrap items-end gap-3">
          <label class="flex flex-col gap-1 text-xs">
            {{ t('pdp.scale.edit.field') }}
            <select class="select select-sm w-36!" data-testid="lote-campo" (change)="campo.set(leeCampo($event))">
              @for (opcion of campos; track opcion) {
                <option [value]="opcion" [selected]="opcion === campo()">{{ rotulo(opcion) }}</option>
              }
            </select>
          </label>
          <label class="flex flex-col gap-1 text-xs">
            {{ t('pdp.scale.edit.operation') }}
            <select class="select select-sm w-48!" data-testid="lote-operacion" (change)="operacion.set(leeOperacion($event))">
              @for (opcion of operaciones; track opcion) {
                <option [value]="opcion" [selected]="opcion === operacion()">{{ t('pdp.scale.edit.op.' + opcion) }}</option>
              }
            </select>
          </label>
          @if (operacion() === 'cambiar') {
            <label class="flex flex-col gap-1 text-xs">
              {{ t('pdp.scale.edit.from') }}
              <input
                type="number" min="0" step="any" inputmode="decimal" class="input input-sm w-24! text-right"
                data-testid="lote-buscado" [value]="buscado() ?? ''" (input)="buscado.set(numero($event))"
              />
            </label>
          }
          <label class="flex flex-col gap-1 text-xs">
            {{ t(operacion() === 'cambiar' ? 'pdp.scale.edit.to' : 'pdp.scale.edit.value') }}
            <input
              type="number" min="0" step="any" inputmode="decimal" class="input input-sm w-24! text-right"
              data-testid="lote-valor" [value]="valor() ?? ''" (input)="valor.set(numero($event))"
              (keydown.enter)="aplica()"
            />
          </label>
          <button type="button" class="btn btn-sm btn-outline" data-testid="lote-aplicar" [disabled]="!puedeAplicar()" (click)="aplica()">
            {{ t('pdp.scale.edit.apply') }}
          </button>
        </div>
        @if (aviso(); as texto) {
          <p class="mt-2 text-sm" role="status" data-testid="lote-aviso">{{ texto }}</p>
        }

        <div class="overflow-x-auto mt-3">
          <table class="table table-sm">
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox" class="checkbox checkbox-sm" data-testid="elige-todas"
                    [checked]="todasElegidas()" [indeterminate]="elegidas().size > 0 && !todasElegidas()"
                    [attr.aria-label]="t('pdp.scale.edit.select_all')" (change)="eligeTodas()"
                  />
                </th>
                @for (eje of ejes(); track eje) {
                  <th class="font-medium">{{ nombreDeEje(eje) }}</th>
                }
                @for (columna of columnas; track columna) {
                  <th class="font-medium text-right">{{ rotulo(columna) }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (fila of filas(); track fila.id) {
                <tr [class.bg-base-200]="elegidas().has(fila.id)" [attr.data-variante]="fila.id">
                  <td>
                    <input
                      type="checkbox" class="checkbox checkbox-sm" [checked]="elegidas().has(fila.id)"
                      [attr.aria-label]="nombreDeFila(fila.id)" (change)="alterna(fila.id)"
                    />
                  </td>
                  @for (eje of ejes(); track eje) {
                    <td>{{ rotuloDe(fila.id, eje) }}</td>
                  }
                  @for (columna of columnas; track columna) {
                    <td class="text-right">
                      <input
                        type="number" inputmode="decimal"
                        class="input input-sm w-24! text-right font-mono"
                        [min]="columna === 'peso' ? 1 : 0.1" [step]="columna === 'peso' ? 1 : 0.1"
                        [class.input-error]="!valorValido(columna, fila[columna])"
                        [class.input-warning]="cambio(fila, columna)"
                        [attr.data-campo]="columna"
                        [attr.aria-label]="rotulo(columna) + ' · ' + nombreDeFila(fila.id)"
                        [value]="fila[columna] ?? ''"
                        (input)="escribe(fila.id, columna, $event)"
                      />
                      @if (cambio(fila, columna)) {
                        <div class="text-xs opacity-70 mt-0.5">{{ textoDeAntes(fila.id, columna) }}</div>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <p class="text-xs opacity-70 mt-3">{{ t('pdp.scale.edit.note') }}</p>
      @if (!todoValido()) {
        <p class="text-sm text-error mt-1" role="alert">{{ t('pdp.scale.edit.invalid') }}</p>
      }
      <div class="mt-3 flex justify-end gap-2">
        <button type="button" class="btn btn-sm btn-ghost" [disabled]="guardando()" (click)="cancela.emit()">
          {{ t('actions.cancel') }}
        </button>
        <button
          type="button" class="btn btn-sm btn-primary" data-testid="guarda-bascula"
          [disabled]="guardando() || !hayCambios() || !todoValido()" (click)="guarda()"
        >
          {{ t('actions.save') }}@if (cambiadas().length) { ({{ cambiadas().length }}) }
        </button>
      </div>
    </div>
  `,
})
export class BasculaEditable implements OnInit {
  readonly ficha = input.required<FichaDeProducto>();
  readonly cambiada = output<FichaDeProducto>();
  readonly cancela = output<void>();

  private readonly editor = inject(EditaLaFicha);
  private readonly avisos = inject(AvisosStore);
  private readonly preferencias = inject(PreferenciasService);
  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;

  protected readonly medidas = MEDIDAS;
  protected readonly columnas: readonly CampoDeBascula[] = [...MEDIDAS, 'peso'];
  protected readonly campos: readonly CampoDeBascula[] = ['peso', ...MEDIDAS];
  protected readonly operaciones: readonly OperacionDeBascula[] = ['sumar', 'restar', 'poner', 'cambiar'];
  protected readonly valorValido = valorValido;
  protected readonly medidaValida = medidaValida;

  /** Las que se pueden comprar, igual que la tabla. */
  private readonly variantes = computed(() => this.ficha().variantes.filter((v) => v.activa));
  private readonly porId = computed(() => new Map(this.variantes().map((v) => [v.id, v])));
  private readonly originales = signal<readonly FilaDeBascula[]>([]);
  private readonly originalPorId = computed(() => new Map(this.originales().map((f) => [f.id, f])));
  protected readonly filas = signal<readonly FilaDeBascula[]>([]);

  private readonly paqueteOriginal = signal<MedidasEnCm | null>(null);
  protected readonly paquete = signal<MedidasEnCm | null>(null);
  protected readonly falloAlLeer = signal(false);

  protected readonly elegidas = signal<ReadonlySet<string>>(new Set());
  protected readonly eleccion = signal<Readonly<Record<string, string>>>({});
  protected readonly campo = signal<CampoDeBascula>('peso');
  protected readonly operacion = signal<OperacionDeBascula>('sumar');
  protected readonly valor = signal<number | null>(null);
  protected readonly buscado = signal<number | null>(null);
  protected readonly aviso = signal('');
  protected readonly guardando = signal(false);

  protected readonly ejes = computed(() => Object.keys(this.variantes()[0]?.opciones ?? {}));
  private readonly traducciones = computed(() =>
    traduccionesDeValores(this.ficha().ejesDeVariante, this.preferencias.idioma()),
  );
  protected readonly filtros = computed(() =>
    this.ejes().map((eje) => ({
      eje,
      nombre: this.nombreDeEje(eje),
      valores: [...new Set(this.variantes().map((v) => this.rotuloDe(v.id, eje)))],
    })),
  );

  protected readonly todasElegidas = computed(
    () => this.filas().length > 0 && this.elegidas().size === this.filas().length,
  );
  protected readonly resumen = computed(() =>
    this.traduccion.tCon('pdp.scale.edit.selected', { n: this.elegidas().size, total: this.filas().length }),
  );
  protected readonly cambiadas = computed(() => filasCambiadas(this.originales(), this.filas()));
  private readonly paqueteCambiado = computed(() => {
    const [antes, ahora] = [this.paqueteOriginal(), this.paquete()];
    return !!antes && !!ahora && MEDIDAS.some((campo) => antes[campo] !== ahora[campo]);
  });
  protected readonly hayCambios = computed(() => this.cambiadas().length > 0 || this.paqueteCambiado());
  /** Solo se juzga lo CAMBIADO: un dato viejo incompleto en otra fila no puede impedir corregir esta. */
  protected readonly todoValido = computed(
    () =>
      this.cambiadas().every(filaValida) &&
      (!this.paqueteCambiado() || MEDIDAS.every((campo) => medidaValida(this.paquete()![campo]))),
  );
  protected readonly puedeAplicar = computed(
    () =>
      this.elegidas().size > 0 &&
      this.valor() !== null &&
      this.valor()! > 0 &&
      (this.operacion() !== 'cambiar' || this.buscado() !== null),
  );

  ngOnInit(): void {
    const filas = this.variantes().map(filaDe);
    this.originales.set(filas);
    this.filas.set(filas);
    void this.leePaquete();
  }

  private async leePaquete(): Promise<void> {
    const leido = await this.editor.leeMedidasDelPaquete(this.ficha().id);
    if (!leido.ok) {
      this.falloAlLeer.set(true);
      return;
    }
    const medidas = medidasEnCm(leido.valor);
    this.paqueteOriginal.set(medidas);
    this.paquete.set(medidas);
  }

  protected rotulo(campo: CampoDeBascula): string {
    const claves = { peso: 'weight', largo: 'length', ancho: 'width', alto: 'height' };
    return this.t('pdp.scale.' + claves[campo]);
  }

  protected nombreDeEje(clave: string): string {
    const traduccion = claveDeEje(clave);
    return traduccion ? this.t(traduccion) : clave;
  }

  protected rotuloDe(id: string, eje: string): string {
    const variante = this.porId().get(id);
    return variante ? rotuloDeOpcion(variante, eje, this.traducciones(), this.preferencias.idioma()) : '—';
  }

  protected nombreDeFila(id: string): string {
    return this.ejes().map((eje) => this.rotuloDe(id, eje)).join(' · ');
  }

  protected cambio(fila: FilaDeBascula, campo: CampoDeBascula): boolean {
    return this.originalPorId().get(fila.id)?.[campo] !== fila[campo];
  }

  protected textoDeAntes(id: string, campo: CampoDeBascula): string {
    return this.traduccion.tCon('pdp.scale.edit.before', { v: this.originalPorId().get(id)?.[campo] ?? '—' });
  }

  protected numero(evento: Event): number | null {
    const numero = (evento.target as HTMLInputElement).valueAsNumber;
    return Number.isFinite(numero) ? numero : null;
  }

  protected leeCampo(evento: Event): CampoDeBascula {
    return (evento.target as HTMLSelectElement).value as CampoDeBascula;
  }

  protected leeOperacion(evento: Event): OperacionDeBascula {
    return (evento.target as HTMLSelectElement).value as OperacionDeBascula;
  }

  protected escribe(id: string, campo: CampoDeBascula, evento: Event): void {
    const valor = this.numero(evento);
    this.filas.update((filas) => filas.map((f) => (f.id === id ? { ...f, [campo]: valor } : f)));
  }

  protected cambiaPaquete(campo: keyof MedidasEnCm, evento: Event): void {
    const valor = this.numero(evento);
    this.paquete.update((actual) => actual && { ...actual, [campo]: valor });
  }

  protected alterna(id: string): void {
    const elegidas = new Set(this.elegidas());
    if (!elegidas.delete(id)) {
      elegidas.add(id);
    }
    this.elegidas.set(elegidas);
  }

  protected eligeTodas(): void {
    this.elegidas.set(new Set(this.todasElegidas() ? [] : this.filas().map((f) => f.id)));
  }

  /** Un filtro MARCA las filas que casan con todos los elegidos; con todos en «Todos» no queda ninguna marcada. */
  protected filtra(eje: string, evento: Event): void {
    this.eleccion.update((e) => ({ ...e, [eje]: (evento.target as HTMLSelectElement).value }));
    const activos = Object.entries(this.eleccion()).filter(([, valor]) => valor !== '');
    this.elegidas.set(
      new Set(
        activos.length === 0
          ? []
          : this.filas()
              .filter((f) => activos.every(([clave, valor]) => this.rotuloDe(f.id, clave) === valor))
              .map((f) => f.id),
      ),
    );
  }

  protected aplica(): void {
    if (!this.puedeAplicar()) {
      return;
    }
    const resultado = aplicaEnLote(this.filas(), this.elegidas(), {
      campo: this.campo(),
      operacion: this.operacion(),
      valor: this.valor()!,
      buscado: this.buscado(),
    });
    this.filas.set(resultado.filas);
    this.aviso.set(
      resultado.imposibles > 0
        ? this.traduccion.tCon('pdp.scale.edit.impossible', { n: resultado.imposibles })
        : this.traduccion.tCon('pdp.scale.edit.applied', { n: resultado.cambiadas }),
    );
  }

  protected async guarda(): Promise<void> {
    this.guardando.set(true);
    const resultado = await this.editor.guardaMedidas(this.ficha().id, {
      ...(this.paqueteCambiado() ? { paquete: medidasEnMm(this.paquete()!) } : {}),
      variantes: this.cambiadas().map(cambioDe),
    });
    this.guardando.set(false);
    if (!resultado.ok) {
      this.avisos.error(resultado.error.mensaje || this.t('admin.catalog.edit.error'));
      return;
    }
    this.avisos.exito(this.t('admin.catalog.edit.ok'));
    this.cambiada.emit(resultado.valor);
  }
}
