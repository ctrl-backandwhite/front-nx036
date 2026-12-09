import { Component, computed, inject, input } from '@angular/core';
import { FormatoDeFecha } from '@core/i18n/formato-de-fecha';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { formateaCny } from '../../../domain/logistica/model/operador';
import { EstadoDeAlmacen, RegistroDeAlmacen } from '../../../domain/logistica/model/registro-almacen';

/** El color sigue los tokens del tema (daisyUI): vale en claro y en oscuro. */
const CLASE_POR_ESTADO: Record<EstadoDeAlmacen, string> = {
  EN_REVISION: 'badge-info',
  PENDIENTE_DE_ENVIO: 'badge-warning',
  ENVIO_PARCIAL: 'badge-warning',
  ENVIADA: 'badge-success',
  INCIDENCIA: 'badge-error',
  ANULADA: 'badge-ghost',
};

/**
 * Lo que el almacén dice de la mercancía, consultado por el backend cada 20 minutos: estado, bultos
 * llegados, reempaquetado, salida, coste e incidencia. Solo panel de administración.
 *
 * <p>Todo es opcional y lo que falta no se pinta: los pedidos anteriores a la consulta automática no
 * traen nada, y un bloque vacío o con guiones aparentaría un dato que no existe.
 */
@Component({
  selector: 'nx-estado-del-almacen',
  // Un elemento personalizado nace inline: se declara su display.
  host: { class: 'block' },
  template: `
    @if (hayDatos()) {
      <div class="mb-2 space-y-1 text-xs text-ink-600" data-testid="estado-del-almacen" [attr.aria-label]="t('admin.pack.wh_title')">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          @if (registro().estadoDeAlmacen; as estado) {
            <span class="badge badge-sm whitespace-nowrap" [class]="claseDe(estado)">
              {{ t('admin.pack.wh_status_' + estado.toLowerCase()) }}
            </span>
          }
          @if (llegados(); as texto) {
            <span>{{ texto }}</span>
          }
          @if (registro().costeDelAlmacenCentimosCny !== undefined) {
            <span>{{ coste() }}</span>
          }
        </div>
        @if (reempaquetado(); as texto) {
          <p>{{ texto }}</p>
        }
        @if (salida(); as texto) {
          <p>{{ texto }}</p>
        }
        @if (registro().incidencia; as incidencia) {
          <p role="alert" class="rounded bg-error/10 px-2 py-1 font-medium text-error">
            {{ tCon('admin.pack.wh_exception', { info: incidencia }) }}
          </p>
        }
        @if (sinRespuesta(); as texto) {
          <p role="status" class="font-medium text-warning" [title]="registro().errorDeConsulta ?? ''">
            {{ texto }}
          </p>
        }
        @if (consulta(); as texto) {
          <p class="text-ink-400">{{ texto }}</p>
        }
      </div>
    }
  `,
})
export class EstadoDelAlmacen {
  readonly registro = input.required<RegistroDeAlmacen>();

  private readonly traduccion = inject(TraduccionService);
  private readonly fechas = inject(FormatoDeFecha);
  protected readonly t = this.traduccion.t;
  protected readonly tCon = this.traduccion.tCon;
  protected readonly claseDe = (estado: EstadoDeAlmacen): string => CLASE_POR_ESTADO[estado];

  protected readonly llegados = computed(() => {
    const { llegados, esperados } = this.registro();
    // «Llegados 2/5» solo tiene sentido con el total; sin él no se inventa.
    return esperados === undefined
      ? undefined
      : this.tCon('admin.pack.wh_arrived', { n: llegados ?? 0, total: esperados });
  });

  protected readonly coste = computed(() => {
    const centimos = this.registro().costeDelAlmacenCentimosCny;
    return centimos === undefined
      ? ''
      : this.tCon('admin.pack.wh_fee', { amount: formateaCny(centimos) });
  });

  protected readonly reempaquetado = computed(() => this.conFecha('admin.pack.wh_packed', this.registro().reempaquetadoEl));
  protected readonly salida = computed(() => this.conFecha('admin.pack.wh_outbound', this.registro().salioDelAlmacenEl));
  protected readonly sinRespuesta = computed(() =>
    this.conFecha('admin.pack.wh_unreachable', this.registro().sinRespuestaDesde, true),
  );
  protected readonly consulta = computed(() => this.conFecha('admin.pack.wh_checked', this.registro().consultadoEl, true));

  protected readonly hayDatos = computed(() => {
    const r = this.registro();
    return (
      !!r.estadoDeAlmacen ||
      r.esperados !== undefined ||
      r.costeDelAlmacenCentimosCny !== undefined ||
      !!this.reempaquetado() ||
      !!this.salida() ||
      !!r.incidencia ||
      !!this.sinRespuesta() ||
      !!this.consulta()
    );
  });

  /** Una fecha que no se puede leer no se pinta, en vez de enseñar «Invalid Date» o el ISO crudo. */
  private conFecha(clave: string, iso: string | undefined, conHora = false): string {
    const fecha = conHora ? this.fechas.fechaYHora(iso) : this.fechas.soloFecha(iso);
    return fecha ? this.tCon(clave, { date: fecha }) : '';
  }
}
