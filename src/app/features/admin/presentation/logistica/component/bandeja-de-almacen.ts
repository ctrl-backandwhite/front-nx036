import { Component, inject, input, output, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronLeft, faChevronRight, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import { AppError } from '@shared/error/app-error';
import {
  CODIGOS_DE_REGISTRO,
  ESTADOS_DE_REGISTRO,
  EstadoDeRegistro,
  MOTIVO_MAX,
  RegistroDeLaBandeja,
  accionesDe,
  cancelaEnElAlmacen,
  motivoValido,
  servicioDe,
} from '../../../domain/logistica/model/registro-almacen';
import {
  CancelaRegistroDeAlmacen,
  ConsultaRegistrosDeAlmacen,
  EnviaRegistroDeAlmacen,
  RedetectaRegistroDeAlmacen,
} from '../../../application/logistica/use-case/gestiona-registro-almacen.use-case';
import { EstadoDelAlmacen } from './estado-del-almacen';
import { InsigniaDeRegistro } from './insignia-de-registro';

const TAMANO_PAGINA = 20;

/**
 * La bandeja «Pendientes de enviar al almacén».
 *
 * <p>Regla del titular: NADA se envía solo. Esta pantalla lista lo que el sistema ha detectado y es el
 * administrador quien pulsa Enviar o Cancelar. Con el registro por API apagado la bandeja solo informa
 * y esconde los botones.
 */
@Component({
  selector: 'nx-bandeja-de-almacen',
  host: { class: 'block' },
  imports: [FaIconComponent, InsigniaDeRegistro, EstadoDelAlmacen],
  template: `
    <section class="rounded-xl border border-ink-200 p-3 md:p-4" [attr.aria-label]="t('admin.pack.title')">
      <header class="mb-3">
        <h2 class="text-lg font-semibold">{{ t('admin.pack.title') }}</h2>
        <p class="text-sm text-ink-500">{{ t('admin.pack.subtitle') }}</p>
      </header>

      @if (!activa()) {
        <div role="status" class="alert alert-warning mb-3 text-sm">
          <fa-icon [icon]="iconos.aviso" />
          <span>{{ t('admin.pack.api_off') }}</span>
        </div>
      }

      <div class="mb-3 flex flex-wrap gap-2" role="group" [attr.aria-label]="t('admin.pack.filter')">
        @for (estado of estados; track estado) {
          <button
            type="button"
            (click)="filtra(estado)"
            [attr.aria-pressed]="filtro() === estado"
            class="btn btn-sm"
            [class.btn-primary]="filtro() === estado"
            [class.btn-ghost]="filtro() !== estado"
          >
            {{ t('admin.pack.status_' + estado.toLowerCase()) }}
          </button>
        }
      </div>

      <!-- Mobile first: cada fila es una tarjeta con su etiqueta; desde md se convierte en tabla. -->
      <table class="table table-sm w-full">
        <thead class="hidden md:table-header-group">
          <tr>
            <th>{{ t('admin.pack.col_order') }}</th>
            <th>{{ t('admin.pack.col_service') }}</th>
            <th>{{ t('admin.pack.col_yt') }}</th>
            <th>{{ t('admin.pack.col_domestic') }}</th>
            <th>{{ t('admin.pack.col_days') }}</th>
            <th>{{ t('admin.pack.col_status') }}</th>
            <th>{{ t('admin.pack.col_detail') }}</th>
            <th>{{ t('admin.pack.col_actions') }}</th>
          </tr>
        </thead>
        <tbody class="block md:table-row-group">
          @for (registro of registros(); track registro.pedidoId) {
            <tr
              class="mb-3 block rounded-lg border border-ink-200 p-2 md:mb-0 md:table-row md:rounded-none md:border-0 md:p-0"
              [attr.data-estado]="registro.estado"
            >
              <td class="celda-etiquetada" [attr.data-label]="t('admin.pack.col_order')">
                <span class="font-mono">{{ registro.numeroDePedido ?? registro.pedidoId }}</span>
              </td>
              <td class="celda-etiquetada" [attr.data-label]="t('admin.pack.col_service')">
                {{ rotuloDeServicio(registro) }}
              </td>
              <td class="celda-etiquetada" [attr.data-label]="t('admin.pack.col_yt')">
                <span class="font-mono">{{ registro.numeroYt ?? '—' }}</span>
              </td>
              <td class="celda-etiquetada" [attr.data-label]="t('admin.pack.col_domestic')">
                <span class="break-all font-mono text-xs">
                  {{ registro.numerosNacionales.join(', ') || '—' }}
                </span>
              </td>
              <td class="celda-etiquetada" [attr.data-label]="t('admin.pack.col_days')">
                @if (registro.diasPendiente !== undefined) {
                  <span
                    [class.font-semibold]="registro.requiereAtencion"
                    [class.text-error]="registro.requiereAtencion"
                  >
                    @if (registro.requiereAtencion) {
                      <fa-icon [icon]="iconos.aviso" />
                      <span class="sr-only">{{ t('admin.pack.attention') }}:</span>
                    }
                    {{ registro.diasPendiente }} {{ t('admin.purchases.days') }}
                  </span>
                } @else {
                  —
                }
              </td>
              <td class="celda-etiquetada" [attr.data-label]="t('admin.pack.col_status')">
                <nx-insignia-de-registro [estado]="registro.estado" />
                @if (registro.borrador) {
                  <span class="badge badge-ghost badge-sm ml-1">{{ t('admin.pack.draft') }}</span>
                }
              </td>
              <td class="celda-etiquetada" [attr.data-label]="t('admin.pack.col_detail')">
                <span class="text-xs" [class.text-error]="!!registro.error">
                  {{ registro.error ?? registro.motivoDeCancelacion ?? '—' }}
                </span>
                <nx-estado-del-almacen class="mt-1" [registro]="registro" />
              </td>
              <td class="celda-etiquetada" [attr.data-label]="t('admin.pack.col_actions')">
                @if (acciones(registro).length) {
                  <div class="flex flex-wrap gap-2">
                    @for (accion of acciones(registro); track accion) {
                      <button
                        type="button"
                        (click)="pulsa(registro, accion)"
                        [disabled]="ocupado() === registro.pedidoId"
                        class="btn btn-sm min-h-11 md:min-h-8"
                        [class.btn-primary]="accion === 'send'"
                        [class.btn-outline]="accion !== 'send'"
                      >
                        {{ rotuloDeAccion(registro, accion) }}
                      </button>
                    }
                  </div>
                } @else if (enCurso(registro)) {
                  <span class="text-xs text-ink-500">{{ t('admin.pack.in_progress') }}</span>
                }
              </td>
            </tr>
          } @empty {
            <tr class="block md:table-row">
              <!-- Un fallo al cargar NO es una bandeja vacía: en PRE (6-dic-2026) un 500 se pintaba como
                   «No hay pedidos» con un pedido real esperando a que alguien pulsara Enviar. -->
              <td
                colspan="8"
                class="block py-6 text-center text-sm md:table-cell"
                [class.text-ink-400]="!falloAlCargar()"
                [class.text-red-600]="falloAlCargar()"
              >
                {{ t(falloAlCargar() ? 'admin.pack.load_error' : 'admin.pack.empty') }}
              </td>
            </tr>
          }
        </tbody>
      </table>

      @if (totalPaginas() > 1) {
        <div class="mt-3 flex items-center justify-center gap-4">
          <button type="button" (click)="mueve(-1)" [disabled]="pagina() === 0" class="btn btn-sm btn-ghost">
            <fa-icon [icon]="iconos.anterior" /> {{ t('pagination.previous') }}
          </button>
          <span class="text-sm text-ink-600">
            {{ t('pagination.page') }} {{ pagina() + 1 }} {{ t('pagination.of') }} {{ totalPaginas() }}
          </span>
          <button
            type="button"
            (click)="mueve(1)"
            [disabled]="pagina() + 1 >= totalPaginas()"
            class="btn btn-sm btn-ghost"
          >
            {{ t('pagination.next') }} <fa-icon [icon]="iconos.siguiente" />
          </button>
        </div>
      }
    </section>
  `,
})
export class BandejaDeAlmacen {
  /** ¿Está encendido el registro por API? Si no, la bandeja informa y esconde los botones. */
  readonly activa = input(true);
  /** Avisa de que un registro cambió, para que la página recargue sus compras. */
  readonly cambia = output<void>();

  protected readonly t = inject(TraduccionService).t;
  protected readonly estados = ESTADOS_DE_REGISTRO;
  protected readonly iconos = {
    aviso: faTriangleExclamation,
    anterior: faChevronLeft,
    siguiente: faChevronRight,
  };

  private readonly consulta = inject(ConsultaRegistrosDeAlmacen);
  private readonly envio = inject(EnviaRegistroDeAlmacen);
  private readonly cancelacion = inject(CancelaRegistroDeAlmacen);
  private readonly redeteccion = inject(RedetectaRegistroDeAlmacen);
  private readonly dialogo = inject(DialogoStore);
  private readonly avisos = inject(AvisosStore);

  protected readonly filtro = signal<EstadoDeRegistro>('PENDING');
  protected readonly pagina = signal(0);
  protected readonly totalPaginas = signal(0);
  protected readonly registros = signal<readonly RegistroDeLaBandeja[]>([]);
  protected readonly falloAlCargar = signal(false);
  protected readonly ocupado = signal<string | null>(null);

  protected readonly acciones = (registro: RegistroDeLaBandeja) =>
    this.activa() ? accionesDe(registro.estado) : [];

  protected readonly enCurso = (registro: RegistroDeLaBandeja) =>
    registro.estado === 'SUBMITTING' || registro.estado === 'UNCERTAIN';

  protected readonly rotuloDeServicio = (registro: RegistroDeLaBandeja): string => {
    const servicio = servicioDe(registro.tipoDeServicio);
    if (!servicio) {
      return registro.tipoDeServicio ?? this.t('admin.pack.service_unknown');
    }
    const nombre = this.t('admin.pack.service_' + servicio.clave);
    return `${nombre} · ${this.t('admin.pack.cost').replace('{cost}', String(servicio.costeCny))}`;
  };

  protected readonly rotuloDeAccion = (registro: RegistroDeLaBandeja, accion: string): string =>
    this.t(
      accion === 'send' && registro.estado === 'FAILED' ? 'admin.pack.retry' : 'admin.pack.' + accion,
    );

  constructor() {
    void this.recarga();
  }

  /** Recarga la bandeja; la página la llama también tras acciones hechas fuera de ella. */
  async recarga(): Promise<void> {
    const respuesta = await this.consulta.bandeja({
      estado: this.filtro(),
      pagina: this.pagina(),
      tamano: TAMANO_PAGINA,
    });
    this.falloAlCargar.set(!respuesta.ok);
    if (respuesta.ok) {
      this.registros.set(respuesta.valor.items);
      this.totalPaginas.set(respuesta.valor.totalPaginas);
    } else {
      this.registros.set([]);
      this.avisos.error(respuesta.error.mensaje || this.t('admin.pack.load_error'));
    }
  }

  protected filtra(estado: EstadoDeRegistro): void {
    this.filtro.set(estado);
    this.pagina.set(0);
    void this.recarga();
  }

  protected mueve(delta: number): void {
    this.pagina.update((p) => Math.max(p + delta, 0));
    void this.recarga();
  }

  protected async pulsa(registro: RegistroDeLaBandeja, accion: string): Promise<void> {
    if (!this.activa()) {
      return;
    }
    this.ocupado.set(registro.pedidoId);
    try {
      if (accion === 'send') {
        await this.envia(registro);
      } else if (accion === 'cancel') {
        await this.cancela(registro);
      } else if (accion === 'reset') {
        await this.redetecta(registro);
      }
    } finally {
      this.ocupado.set(null);
    }
  }

  private nombreDe(registro: RegistroDeLaBandeja): string {
    return registro.numeroDePedido ?? registro.pedidoId;
  }

  private async envia(registro: RegistroDeLaBandeja): Promise<void> {
    const ok = await this.dialogo.confirma(
      this.t('admin.pack.confirm_send_msg')
        .replace('{order}', this.nombreDe(registro))
        .replace('{service}', this.rotuloDeServicio(registro)),
      this.t('admin.pack.confirm_send_title'),
    );
    if (!ok) {
      return;
    }
    const respuesta = await this.envio.ejecuta(registro.pedidoId);
    if (!respuesta.ok) {
      this.avisos.error(this.mensajeDeError(respuesta.error));
    } else if (respuesta.valor.estado === 'FAILED') {
      // Un rechazo del almacén no es un error HTTP: llega como registro FAILED con su motivo.
      this.avisos.error(
        this.t('admin.pack.sent_failed').replace('{error}', respuesta.valor.error ?? ''),
      );
    } else {
      this.avisos.exito(
        this.t(respuesta.valor.estado === 'DRAFT' ? 'admin.pack.sent_draft' : 'admin.pack.sent'),
      );
    }
    await this.refresca();
  }

  private async cancela(registro: RegistroDeLaBandeja): Promise<void> {
    const motivo = await this.pideMotivo(registro);
    if (motivo === null) {
      return;
    }
    const respuesta = await this.cancelacion.ejecuta(registro.pedidoId, motivo);
    if (respuesta.ok) {
      this.avisos.exito(this.t('admin.pack.cancelled'));
    } else {
      this.avisos.error(this.mensajeDeError(respuesta.error));
    }
    await this.refresca();
  }

  /** Pide el motivo (3–200). Si no vale, vuelve a preguntar conservando lo escrito. */
  private async pideMotivo(registro: RegistroDeLaBandeja): Promise<string | null> {
    const aviso = this.t(
      cancelaEnElAlmacen(registro.estado) ? 'admin.pack.cancel_msg_warehouse' : 'admin.pack.cancel_msg_local',
    );
    let escrito = '';
    for (;;) {
      const datos = await this.dialogo.formulario({
        titulo: this.t('admin.pack.cancel_title').replace('{order}', this.nombreDe(registro)),
        mensaje: aviso,
        variante: 'error',
        etiquetaConfirmar: this.t('admin.pack.confirm_cancel'),
        campos: [
          {
            nombre: 'motivo',
            etiqueta: this.t('admin.pack.reason'),
            obligatorio: true,
            valorInicial: escrito,
            ayuda: escrito ? this.t('admin.pack.reason_invalid') : undefined,
          },
        ],
      });
      if (!datos) {
        return null;
      }
      escrito = (datos['motivo'] ?? '').slice(0, MOTIVO_MAX + 50);
      if (motivoValido(escrito)) {
        return escrito.trim();
      }
      this.avisos.error(this.t('admin.pack.reason_invalid'));
    }
  }

  private async redetecta(registro: RegistroDeLaBandeja): Promise<void> {
    const ok = await this.dialogo.confirma(
      this.t('admin.pack.confirm_reset_msg').replace('{order}', this.nombreDe(registro)),
      this.t('admin.pack.confirm_reset_title'),
    );
    if (!ok) {
      return;
    }
    const respuesta = await this.redeteccion.ejecuta(registro.pedidoId);
    if (respuesta.ok) {
      this.avisos.exito(this.t('admin.pack.reset_done'));
    } else {
      this.avisos.error(this.mensajeDeError(respuesta.error));
    }
    await this.refresca();
  }

  private async refresca(): Promise<void> {
    await this.recarga();
    this.cambia.emit();
  }

  /** El texto lo localiza el backend; si no viene, se explica por el código conocido. */
  private mensajeDeError(error: AppError): string {
    if (error.mensaje) {
      return error.mensaje;
    }
    const codigo = (CODIGOS_DE_REGISTRO as readonly string[]).includes(error.codigo ?? '')
      ? error.codigo
      : undefined;
    return this.t(codigo ? 'admin.pack.error_' + codigo.toLowerCase() : 'admin.pack.error');
  }
}
