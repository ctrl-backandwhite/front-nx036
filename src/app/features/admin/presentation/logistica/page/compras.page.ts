import { Component, computed, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faChevronLeft,
  faChevronRight,
  faCircleCheck,
  faFileExcel,
  faTriangleExclamation,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { CampoBusqueda } from '@ds/component/campo-busqueda/campo-busqueda';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import {
  AvanceDeHoja,
  COLUMNAS_DE_COMPRA,
  CompraAProveedor,
  DIAS_HASTA_DESTRUCCION,
  EstadoDeCompra,
  PasoDeCompra,
  agrupaPorComprador,
  pedidosBloqueados,
} from '../../../domain/logistica/model/compra';
import {
  AnulaCompra,
  ConsultaCompras,
  CopiaDireccionDeAlmacen,
  DescargaHojaDeEmpaquetado,
  MarcaCompraHecha,
  MarcaEnvioDelProveedor,
  MarcaRecepcionEnAlmacen,
  MarcaReempaquetado,
  ReabreCompra,
  ReexportaCompra,
} from '../../../application/logistica/use-case/gestiona-compras.use-case';
import { ConsultaEnviosConjuntos } from '../../../application/logistica/use-case/gestiona-envio-conjunto.use-case';
import { SIN_ENVIOS_CONJUNTOS, enviosDe } from '../../../domain/logistica/model/envio-conjunto';
import { BandejaDeAlmacen } from '../component/bandeja-de-almacen';
import { EnvioConjunto } from '../component/envio-conjunto';
import { TarjetaDeCompra } from '../component/tarjeta-de-compra';

/** Filas por página. En servidor: el tablero no puede cargar la cola entera a volumen alto. */
const TAMANO_PAGINA = 25;

/**
 * La mesa de trabajo del tramo chino: qué comprar, qué está de camino al almacén y qué falta por
 * registrar en el sistema de re-empaquetado.
 *
 * <p>Antes era un Kanban que cargaba la cola ENTERA: con miles de pedidos el navegador se arrastraba.
 * Ahora es una lista PAGINADA en servidor, filtrable por estado (lo que eran las columnas). Los avisos
 * de «en riesgo» y «bloqueados» se piden aparte, acotados, para que no dependan de la página mirada.
 *
 * <p>Va agrupada por COMPRADOR (22-dic-2026), para procesar juntos los pedidos de una misma persona; el orden lo pone el
 * servidor, porque agrupar solo la página dejaría a una persona partida en dos.
 *
 * <p>Un fallo se explica: el caso frecuente es que la pantalla lleve rato abierta y la fila ya no
 * exista; entonces se dice eso y se recarga.
 */
@Component({
  selector: 'nx-compras-page',
  imports: [FaIconComponent, CampoBusqueda, TarjetaDeCompra, BandejaDeAlmacen, EnvioConjunto],
  template: `
    <div class="space-y-6">
      <header class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold">{{ t('admin.purchases.title') }}</h1>
          <p class="text-sm text-ink-500">{{ t('admin.purchases.subtitle') }}</p>
        </div>
        <button
          type="button"
          (click)="descarga()"
          [disabled]="!exportables() || descargando()"
          class="btn btn-success btn-sm"
        >
          <fa-icon [icon]="iconos.hoja" />
          {{ t('admin.purchases.download_sheet') }} ({{ exportables() }})
        </button>
      </header>

      @if (enPeligro().length > 0) {
        <div class="rounded-xl border border-red-300 bg-red-50 p-4" role="alert">
          <p class="flex items-center gap-2 font-medium text-red-800">
            <fa-icon [icon]="iconos.aviso" />
            {{ rotuloDeRiesgo() }}
          </p>
          <p class="mt-1 text-sm text-red-700">{{ ayudaDeRiesgo() }}</p>
          <ul class="mt-2 space-y-1 text-sm">
            @for (compra of enPeligro(); track compra.id) {
              <li class="text-red-800">
                {{ compra.numeroDePedido }} ·
                @if (compra.comprador?.nombre ?? compra.comprador?.correo; as comprador) {
                  {{ comprador }} ·
                }
                {{ compra.seguimientoDomestico }} ·
                {{ compra.diasEnAlmacen }} {{ t('admin.purchases.days') }}
              </li>
            }
          </ul>
        </div>
      }

      @if (bloqueados() > 0) {
        <details class="rounded-xl border border-amber-300 bg-amber-50 p-4">
          <!-- Se cuentan PEDIDOS, no incidencias: uno solo puede acumular varios motivos. -->
          <summary class="cursor-pointer font-medium text-amber-900">
            {{ rotuloDeIncidencias() }}
          </summary>
          <ul class="mt-2 space-y-1 text-sm text-amber-800">
            @for (incidencia of incidencias(); track $index) {
              <li>
                <span class="font-mono">{{ incidencia.numeroDePedido }}</span> —
                {{ incidencia.motivo }}
              </li>
            }
          </ul>
        </details>
      }

      <nx-bandeja-de-almacen [activa]="registroActivo()" (cambia)="recarga()" />

      <!-- Título propio: sin él, sus pestañas se confundían con las de la bandeja del almacén, que
           están justo encima y también tienen un Cancelado. -->
      <header>
        <h2 class="text-lg font-semibold">{{ t('admin.purchases.board_title') }}</h2>
        <p class="text-sm text-ink-500">{{ t('admin.purchases.board_subtitle') }}</p>
      </header>

      <!-- Filtro por estado: lo que antes eran las columnas del Kanban. Alterna: volver a pulsar el
           activo lo quita. Mobile first: las fichas fluyen a varias líneas en pantalla estrecha. -->
      <div class="flex flex-wrap gap-2">
        @for (estado of estados; track estado) {
          <button
            type="button"
            (click)="filtra(estado)"
            class="btn btn-sm"
            [class.btn-primary]="filtroEstado() === estado"
            [class.btn-ghost]="filtroEstado() !== estado"
          >
            {{ t('admin.purchases.status.' + estado.toLowerCase()) }}
          </button>
        }
      </div>

      <nx-campo-busqueda
        class="block max-w-md"
        clase="w-full"
        [marcador]="t('admin.purchases.search')"
        (busca)="buscaComprador($event)"
      />

      <p class="text-sm text-ink-500">{{ rotuloDeTotal() }}</p>

      <div class="space-y-4">
        @for (grupo of grupos(); track grupo.clave) {
          <section class="rounded-lg border border-ink-200" data-testid="comprador">
            <header class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-ink-200 bg-ink-100/60 px-3 py-2">
              <div class="min-w-0 flex items-start gap-2">
                <fa-icon [icon]="iconos.comprador" class="mt-0.5 text-ink-500" />
                <div class="min-w-0">
                  <h3 class="text-sm font-semibold break-words">
                    {{ grupo.comprador?.nombre ?? grupo.comprador?.correo ?? t('admin.purchases.buyer_none') }}
                  </h3>
                  @if (grupo.comprador?.nombre && grupo.comprador?.correo; as correo) {
                    <p class="text-xs text-ink-500 break-all">{{ correo }}</p>
                  }
                </div>
              </div>
              <p class="text-xs text-ink-500">
                {{ t('admin.purchases.buyer_orders') }}: {{ grupo.pedidos.length }} ·
                {{ t('admin.purchases.buyer_purchases') }}: {{ grupo.cuantas }}
                @if (grupo.enOtraPagina > 0) {
                  <span class="font-medium text-amber-700">
                    · {{ t('admin.purchases.buyer_more').replace('{n}', '' + grupo.enOtraPagina) }}
                  </span>
                }
              </p>
            </header>
            <nx-envio-conjunto [envios]="grupo.envios" (cambia)="recarga()" />
            <div class="divide-y divide-ink-200">
              @for (pedido of grupo.pedidos; track pedido.pedido) {
                <div>
                  <div class="flex items-center justify-between gap-2 px-3 pt-2">
                    <span class="font-mono text-xs text-ink-500">{{ pedido.pedido }}</span>
                    @if (pedido.compras.length > 1) {
                      <span class="rounded-full bg-ink-100 px-2 text-[11px] text-ink-500">
                        {{ pedido.compras.length }}
                      </span>
                    }
                  </div>
                  <div class="divide-y divide-ink-200">
                    @for (compra of pedido.compras; track compra.id) {
                      <nx-tarjeta-de-compra
                        [compra]="compra"
                        [ocupado]="ocupada() === compra.id"
                        (pide)="avanza(compra, $event)"
                        (copia)="copiaDireccion(compra)"
                      />
                    }
                  </div>
                </div>
              }
            </div>
          </section>
        } @empty {
          <p class="py-10 text-center text-sm text-ink-400">{{ t('admin.purchases.empty') }}</p>
        }
      </div>

      @if (totalPaginas() > 1) {
        <div class="flex items-center justify-center gap-4">
          <button
            type="button"
            (click)="anterior()"
            [disabled]="!puedeAnterior()"
            class="btn btn-sm btn-ghost"
          >
            <fa-icon [icon]="iconos.anterior" /> {{ t('pagination.previous') }}
          </button>
          <span class="text-sm text-ink-600">{{ rotuloDePagina() }}</span>
          <button
            type="button"
            (click)="siguiente()"
            [disabled]="!puedeSiguiente()"
            class="btn btn-sm btn-ghost"
          >
            {{ t('pagination.next') }} <fa-icon [icon]="iconos.siguiente" />
          </button>
        </div>
      }

      <footer class="rounded-xl border border-ink-200 p-4 text-sm">
        <p class="flex items-center gap-2 font-medium">
          <fa-icon [icon]="iconos.correcto" class="text-emerald-600" />
          {{ t('admin.purchases.howto_title') }}
        </p>
        <ol class="mt-2 list-decimal space-y-1 pl-5 text-ink-600">
          <li>{{ t('admin.purchases.howto_1') }}</li>
          <li>{{ t('admin.purchases.howto_2') }}</li>
          <li>{{ t('admin.purchases.howto_dispatch') }}</li>
          <li>{{ t('admin.purchases.howto_3') }}</li>
          <li>{{ t('admin.purchases.howto_4') }}</li>
        </ol>
      </footer>
    </div>
  `,
})
export class ComprasPage {
  protected readonly t = inject(TraduccionService).t;

  protected readonly iconos = {
    hoja: faFileExcel,
    aviso: faTriangleExclamation,
    comprador: faUser,
    correcto: faCircleCheck,
    anterior: faChevronLeft,
    siguiente: faChevronRight,
  };

  /** Los estados filtrables, en el orden del proceso (lo que eran las columnas del Kanban). */
  protected readonly estados = COLUMNAS_DE_COMPRA;

  private readonly consulta = inject(ConsultaCompras);
  private readonly consultaEnvios = inject(ConsultaEnviosConjuntos);
  private readonly comprada = inject(MarcaCompraHecha);
  private readonly enviada = inject(MarcaEnvioDelProveedor);
  private readonly recibida = inject(MarcaRecepcionEnAlmacen);
  private readonly reempaquetada = inject(MarcaReempaquetado);
  private readonly anulacion = inject(AnulaCompra);
  private readonly reexportacion = inject(ReexportaCompra);
  private readonly reapertura = inject(ReabreCompra);
  private readonly hoja = inject(DescargaHojaDeEmpaquetado);
  private readonly portapapeles = inject(CopiaDireccionDeAlmacen);
  private readonly dialogo = inject(DialogoStore);
  private readonly avisos = inject(AvisosStore);

  /** Qué petición de la cola es la última. */
  private turno = 0;

  protected readonly compras = signal<readonly CompraAProveedor[]>([]);
  protected readonly envios = signal(SIN_ENVIOS_CONJUNTOS);
  protected readonly avance = signal<AvanceDeHoja | null>(null);
  protected readonly enPeligro = signal<readonly CompraAProveedor[]>([]);
  protected readonly ocupada = signal<string | null>(null);
  protected readonly descargando = signal(false);
  protected readonly filtroEstado = signal<EstadoDeCompra | null>(null);
  protected readonly busqueda = signal('');
  protected readonly pagina = signal(0);
  protected readonly total = signal(0);
  protected readonly totalPaginas = signal(0);

  protected readonly grupos = computed(() =>
    agrupaPorComprador(this.compras()).map((grupo) => ({
      ...grupo,
      envios: enviosDe(
        this.envios(),
        grupo.pedidos.flatMap((p) => p.compras.map((c) => c.pedidoId)),
      ),
    })),
  );
  protected readonly exportables = computed(() => this.avance()?.exportables ?? 0);
  /** Sin dato del preview se asume encendido: solo un false explícito apaga la bandeja. */
  protected readonly registroActivo = computed(() => this.avance()?.registroPorApiActivo ?? true);
  protected readonly incidencias = computed(() => this.avance()?.incidencias ?? []);
  protected readonly bloqueados = computed(() => pedidosBloqueados(this.incidencias()));
  protected readonly puedeAnterior = computed(() => this.pagina() > 0);
  protected readonly puedeSiguiente = computed(() => this.pagina() + 1 < this.totalPaginas());

  // Los rótulos con cifra se arman UNA vez por cambio, no en cada repintado, y dejan el número fuera
  // de la cadena traducida para poder encontrarlo.
  protected readonly rotuloDeRiesgo = computed(() =>
    this.t('admin.purchases.at_risk_title').replace('{n}', String(this.enPeligro().length)),
  );
  protected readonly ayudaDeRiesgo = computed(() =>
    this.t('admin.purchases.at_risk_help').replace('{d}', String(DIAS_HASTA_DESTRUCCION)),
  );
  protected readonly rotuloDeIncidencias = computed(() =>
    this.t('admin.purchases.issues_title').replace('{n}', String(this.bloqueados())),
  );
  protected readonly rotuloDeTotal = computed(
    () => `${this.t('pagination.showing')} ${this.compras().length} / ${this.total()}`,
  );
  protected readonly rotuloDePagina = computed(
    () =>
      `${this.t('pagination.page')} ${this.pagina() + 1} ${this.t('pagination.of')} ` +
      `${Math.max(this.totalPaginas(), 1)}`,
  );

  constructor() {
    void this.recarga();
  }

  protected async recarga(): Promise<void> {
    const turno = ++this.turno;
    const [pagina, avance, riesgo] = await Promise.all([
      this.consulta.cola({
        estado: this.filtroEstado() ?? undefined,
        busca: this.busqueda() || undefined,
        pagina: this.pagina(),
        tamano: TAMANO_PAGINA,
      }),
      this.consulta.avanceDeLaHoja(),
      this.consulta.enRiesgo(),
    ]);
    // Una búsqueda anterior que responde tarde no pisa a la última.
    if (turno !== this.turno) {
      return;
    }
    if (pagina.ok) {
      this.compras.set(pagina.valor.items);
      this.total.set(pagina.valor.total);
      this.totalPaginas.set(pagina.valor.totalPaginas);
    }
    if (avance.ok) {
      this.avance.set(avance.valor);
    }
    if (riesgo.ok) {
      this.enPeligro.set(riesgo.valor);
    }
    await this.cargaEnvios(turno);
  }

  /** Aparte y después: es un añadido, y si falla la cola se sigue pudiendo trabajar. */
  private async cargaEnvios(turno: number): Promise<void> {
    const envios = await this.consultaEnvios.ejecuta(this.compras().map((c) => c.pedidoId));
    if (turno === this.turno) {
      this.envios.set(envios.ok ? envios.valor : SIN_ENVIOS_CONJUNTOS);
    }
  }

  /** Alterna el filtro de estado: volver a pulsar el activo lo quita. Vuelve a la primera página. */
  protected filtra(estado: EstadoDeCompra): void {
    this.filtroEstado.set(this.filtroEstado() === estado ? null : estado);
    this.pagina.set(0);
    void this.recarga();
  }

  /** Por nombre, correo o número de pedido. Vuelve a la primera página. */
  protected buscaComprador(texto: string): void {
    this.busqueda.set(texto.trim());
    this.pagina.set(0);
    void this.recarga();
  }

  protected anterior(): void {
    if (this.puedeAnterior()) {
      this.pagina.update((p) => p - 1);
      void this.recarga();
    }
  }

  protected siguiente(): void {
    if (this.puedeSiguiente()) {
      this.pagina.update((p) => p + 1);
      void this.recarga();
    }
  }

  protected async avanza(compra: CompraAProveedor, paso: PasoDeCompra): Promise<void> {
    const accion = await this.accionDelPaso(compra, paso);
    if (!accion) {
      return;
    }
    this.ocupada.set(compra.id);
    try {
      const resultado = await accion();
      if (!resultado.ok) {
        // Un 404 significa que la fila ya no existe: se dice eso, que es lo único accionable, y se
        // recarga. El resto de mensajes llegan ya humanizados por el backend.
        this.avisos.error(
          resultado.error.tipo === 'no-encontrado'
            ? this.t('admin.purchases.gone')
            : resultado.error.mensaje || this.t('admin.purchases.error'),
        );
      }
      await this.recarga();
    } finally {
      this.ocupada.set(null);
    }
  }

  /** Traduce el paso pedido en la llamada que toca, pidiendo antes los datos que hagan falta. */
  private async accionDelPaso(compra: CompraAProveedor, paso: PasoDeCompra) {
    switch (paso) {
      case 'bought':
        return this.pideDatosDeCompra(compra);
      case 'shipped':
        return this.pideDatosDeEnvio(compra);
      case 'received':
        return () => this.recibida.ejecuta(compra.id);
      case 'packed':
        return this.pideDatosDeReempaquetado(compra);
      case 'cancel':
        return this.pideMotivoDeAnulacion(compra);
      case 'reexport':
        return () => this.reexportacion.ejecuta(compra.id);
      case 'reopen':
        return this.confirmaReapertura(compra);
      default:
        return null;
    }
  }

  private async pideDatosDeCompra(compra: CompraAProveedor) {
    const datos = await this.dialogo.formulario({
      titulo: this.t('admin.purchases.form_bought'),
      campos: [
        { nombre: 'ref', etiqueta: this.t('admin.purchases.ask_ref') },
        { nombre: 'coste', etiqueta: this.t('admin.purchases.ask_cost'), tipo: 'number', min: 0 },
        { nombre: 'envio', etiqueta: this.t('admin.purchases.ask_shipping'), tipo: 'number', min: 0 },
      ],
    });
    if (!datos) {
      return null;
    }
    return () =>
      this.comprada.ejecuta(compra.id, {
        referencia: datos['ref'] || undefined,
        costeCny: datos['coste'] ? Number(datos['coste']) : undefined,
        envioCny: datos['envio'] ? Number(datos['envio']) : undefined,
      });
  }

  private async pideDatosDeEnvio(compra: CompraAProveedor) {
    const datos = await this.dialogo.formulario({
      titulo: this.t('admin.purchases.form_shipped'),
      mensaje: this.t('admin.purchases.form_shipped_hint'),
      campos: [
        // Obligatorio: es el dato que dispara la guía internacional, y el almacén empareja el bulto
        // por coincidencia exacta.
        {
          nombre: 'seguimiento',
          etiqueta: this.t('admin.purchases.ask_tracking'),
          obligatorio: true,
        },
        { nombre: 'transportista', etiqueta: this.t('admin.purchases.ask_carrier') },
      ],
    });
    if (!datos) {
      return null;
    }
    return () =>
      this.enviada.ejecuta(compra.id, {
        seguimiento: datos['seguimiento'],
        transportista: datos['transportista'] || undefined,
      });
  }

  private async pideDatosDeReempaquetado(compra: CompraAProveedor) {
    const numero = await this.dialogo.pregunta({
      mensaje: this.t('admin.purchases.ask_pack_no'),
      valorInicial: '',
    });
    if (numero === null) {
      return null;
    }
    return () =>
      this.reempaquetada.ejecuta(compra.id, {
        numeroDeOrden: numero || undefined,
        tipoDeServicio: compra.servicioSugerido,
      });
  }

  private async pideMotivoDeAnulacion(compra: CompraAProveedor) {
    // La confirmación y el motivo van JUNTOS: preguntar y luego pedir el motivo en otra ventana
    // obligaba a decidir dos veces lo mismo.
    const datos = await this.dialogo.formulario({
      titulo: this.t('admin.purchases.confirm_cancel').replace(
        '{order}',
        compra.numeroDePedido ?? compra.pedidoId,
      ),
      // Cancelar la compra es cancelar el PEDIDO y reembolsarlo (regla del titular, 5-dic-2026). Se dice
      // entero porque no se puede deshacer.
      mensaje: this.t('admin.purchases.cancel_scope'),
      variante: 'error',
      etiquetaConfirmar: this.t('admin.purchases.cancel'),
      campos: [{ nombre: 'motivo', etiqueta: this.t('admin.purchases.ask_reason') }],
    });
    if (!datos) {
      return null;
    }
    return async () => {
      const resultado = await this.anulacion.ejecuta(compra.id, datos['motivo'] || undefined);
      if (resultado.ok) {
        this.avisos.exito(this.t('admin.purchases.order_cancelled'));
      }
      return resultado;
    };
  }

  private async confirmaReapertura(compra: CompraAProveedor) {
    const ok = await this.dialogo.confirma(
      this.t('admin.purchases.confirm_reopen_msg').replace(
        '{order}',
        compra.numeroDePedido ?? compra.pedidoId,
      ),
      this.t('admin.purchases.confirm_reopen'),
    );
    if (!ok) {
      return null;
    }
    return async () => {
      const resultado = await this.reapertura.ejecuta(compra.id);
      if (resultado.ok) {
        this.avisos.exito(this.t('admin.purchases.reopened'));
      }
      return resultado;
    };
  }

  protected async descarga(): Promise<void> {
    this.descargando.set(true);
    try {
      const resultado = await this.hoja.ejecuta();
      if (!resultado.ok) {
        this.avisos.error(resultado.error.mensaje || this.t('admin.purchases.error'));
        return;
      }
      // La descarga MARCA las compras como exportadas: hay que recargar para que salgan de la cola.
      await this.recarga();
    } finally {
      this.descargando.set(false);
    }
  }

  protected async copiaDireccion(compra: CompraAProveedor): Promise<void> {
    const copiado = await this.portapapeles.ejecuta(compra.direccionDeAlmacen);
    if (copiado) {
      this.avisos.exito(this.t('admin.purchases.copied'));
    }
  }
}
