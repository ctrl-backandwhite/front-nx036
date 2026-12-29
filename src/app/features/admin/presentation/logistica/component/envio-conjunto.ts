import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBoxesStacked, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import { AppError } from '@shared/error/app-error';
import { Result } from '@shared/result/result';
import { EnviosConjuntos, GrupoDeEnvio, horasQueQuedan } from '../../../domain/logistica/model/envio-conjunto';
import {
  JuntaPedidos,
  SeparaPedidos,
} from '../../../application/logistica/use-case/gestiona-envio-conjunto.use-case';

/**
 * Los paquetes compartidos de UN comprador, dentro de la cola de compras: qué pedidos caben juntos y
 * cuánto se ahorra, cuáles van ya juntos y cuáles saldrán en más de un paquete.
 *
 * <p>No junta nada por su cuenta: lo decide quien pulsa. Con la guía común emitida ya solo informa.
 */
@Component({
  selector: 'nx-envio-conjunto',
  host: { class: 'block' },
  imports: [FaIconComponent],
  template: `
    @for (grupo of tarjetas(); track grupo.clave) {
      <div class="border-b border-ink-200 px-3 py-3 text-sm" data-testid="envio-conjunto">
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p class="flex items-center gap-2 font-medium">
            <fa-icon [icon]="iconos.conjunto" class="text-emerald-600" />
            {{ grupo.titulo }}
          </p>
          @if (grupo.plazo) {
            <span class="text-xs text-ink-500">{{ grupo.plazo }}</span>
          }
        </div>
        <p class="mt-1 text-ink-600">
          <span class="font-mono text-xs break-words">{{ grupo.numeros }}</span>
          · {{ grupo.peso }}
          @if (grupo.datos.valorDeclarado; as valor) {
            · {{ t('admin.joint.declared') }}: {{ valor }}
          }
        </p>
        @if (grupo.datos.ahorro) {
          <p class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-ink-600">
            <span>{{ t('admin.joint.cost_apart') }}: {{ grupo.datos.costePorSeparado }}</span>
            <span>{{ t('admin.joint.cost_together') }}: {{ grupo.datos.costeJuntos }}</span>
            <span class="font-medium text-emerald-700">
              {{ t('admin.joint.savings') }}: {{ grupo.datos.ahorro }}
            </span>
          </p>
        }
        @if (envios().activo && grupo.datos.estado !== 'ISSUED') {
          <div class="mt-2 flex flex-wrap gap-2">
            @if (grupo.datos.estado === 'PROPOSED') {
              <button
                type="button"
                (click)="junta(grupo.datos)"
                [disabled]="ocupado()"
                class="btn btn-sm btn-primary"
              >
                {{ t('admin.joint.join') }}
              </button>
            }
            <button
              type="button"
              (click)="separa(grupo.datos)"
              [disabled]="ocupado()"
              class="btn btn-sm btn-outline"
            >
              {{ t('admin.joint.separate') }}
            </button>
          </div>
        }
      </div>
    }
    @for (partido of envios().partidos; track partido.pedidoId) {
      <p
        class="flex items-start gap-2 border-b border-ink-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        data-testid="pedido-partido"
      >
        <fa-icon [icon]="iconos.aviso" class="mt-0.5" />
        <span>
          <span class="font-mono text-xs">{{ partido.numero }}</span>
          · {{ t('admin.joint.split') }} {{ t('admin.joint.split_' + partido.motivo.toLowerCase()) }}
        </span>
      </p>
    }
  `,
})
export class EnvioConjunto {
  readonly envios = input.required<EnviosConjuntos>();
  /** Algo ha cambiado: la página vuelve a leer la cola. */
  readonly cambia = output<void>();

  private readonly traduccion = inject(TraduccionService);
  private readonly union = inject(JuntaPedidos);
  private readonly separacion = inject(SeparaPedidos);
  private readonly dialogo = inject(DialogoStore);
  private readonly avisos = inject(AvisosStore);

  protected readonly t = this.traduccion.t;
  protected readonly iconos = { conjunto: faBoxesStacked, aviso: faTriangleExclamation };
  protected readonly ocupado = signal(false);

  protected readonly tarjetas = computed(() =>
    this.envios().grupos.map((datos) => ({
      datos,
      clave: datos.pedidos.map((p) => p.pedidoId).join(),
      numeros: datos.pedidos.map((p) => p.numero).join(' + '),
      titulo: this.t('admin.joint.' + datos.estado.toLowerCase()).replace('{n}', String(datos.pedidos.length)),
      peso: this.peso(datos.pesoEnGramos),
      plazo: this.plazo(datos),
    })),
  );

  protected junta(grupo: GrupoDeEnvio): Promise<void> {
    return this.aplica(grupo, (ids) => this.union.ejecuta(ids), 'admin.joint.join_done');
  }

  /** Se confirma: separados, no se vuelven a proponer. */
  protected async separa(grupo: GrupoDeEnvio): Promise<void> {
    const seguro = await this.dialogo.confirma(
      this.t('admin.joint.separate_confirm'),
      this.t('admin.joint.separate'),
    );
    if (seguro) {
      await this.aplica(grupo, (ids) => this.separacion.ejecuta(ids), 'admin.joint.separate_done');
    }
  }

  private async aplica(
    grupo: GrupoDeEnvio,
    accion: (pedidos: readonly string[]) => Promise<Result<void, AppError>>,
    hecho: string,
  ): Promise<void> {
    this.ocupado.set(true);
    try {
      const resultado = await accion(grupo.pedidos.map((p) => p.pedidoId));
      if (resultado.ok) {
        this.avisos.exito(this.t(hecho));
      } else {
        this.avisos.error(resultado.error.mensaje || this.t('admin.purchases.error'));
      }
      // También tras un fallo: lo normal es que la propuesta haya caducado, y hay que enseñar lo de ahora.
      this.cambia.emit();
    } finally {
      this.ocupado.set(false);
    }
  }

  private peso(gramos: number): string {
    return (
      new Intl.NumberFormat(this.traduccion.idioma(), { maximumFractionDigits: 2 }).format(gramos / 1000) + ' kg'
    );
  }

  private plazo(grupo: GrupoDeEnvio): string {
    const horas = grupo.estado === 'ISSUED' ? null : horasQueQuedan(grupo.limite, Date.now());
    return horas === null ? '' : this.t('admin.joint.hours_left').replace('{n}', String(horas));
  }
}
