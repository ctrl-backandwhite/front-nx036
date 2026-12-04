import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBoxOpen, faFilterCircleXmark } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { Paginador } from '@ds/component/paginador/paginador';
import { ResumenDePedido } from '../../domain/model/pedido';
import {
  CRITERIO_VACIO,
  CriterioDePedidos,
  PaginaDePedidos,
  filtrosPuestos,
} from '../../domain/model/criterio-de-pedidos';
import { ListaPedidos } from '../../application/use-case/lista-pedidos.use-case';
import { FiltrosDePedidos } from '../component/filtros-de-pedidos';
import { TablaDePedidos } from '../component/tabla-de-pedidos';
import { TarjetasDePedidos } from '../component/tarjetas-de-pedidos';
import { CancelacionDePedido } from '../service/cancelacion-de-pedido';

/** Lo que se espera tras el último cambio de filtro antes de preguntar: una petición por tecla no. */
const ESPERA_AL_FILTRAR_MS = 300;

const PAGINA_VACIA: PaginaDePedidos = { items: [], pagina: 0, total: 0, totalDePaginas: 0, anos: [] };

/**
 * Los pedidos de quien mira, de 50 en 50.
 *
 * <p>Filtrar y paginar lo hace el SERVIDOR: antes llegaba la lista entera y se filtraba aquí, así que con
 * cientos de pedidos la página no acababa nunca. Cada cambio de filtro vuelve a la primera página y pide
 * de nuevo; si dos respuestas llegan desordenadas, gana la de la última petición.
 *
 * <p>«Sin ningún pedido» y «sin resultados tras filtrar» son dos vacíos DISTINTOS y se dicen distinto.
 * Enseñar «no tienes pedidos» a alguien que acaba de filtrar por 2019 le hace creer que ha perdido su
 * historial.
 */
@Component({
  selector: 'nx-pedidos',
  imports: [RouterLink, FaIconComponent, FiltrosDePedidos, TablaDePedidos, TarjetasDePedidos, Paginador],
  template: `
    @if (cargando()) {
      <p class="text-sm text-ink-500">{{ t('orders.loading') }}</p>
    } @else if (sinNingunPedido()) {
      <div class="max-w-2xl mx-auto card p-10 text-center">
        <fa-icon [icon]="iconos.caja" class="text-4xl text-ink-300 mb-3" />
        <h1>{{ t('orders.empty.title') }}</h1>
        <p class="text-sm text-ink-500 mt-2">{{ t('orders.empty.desc') }}</p>
        <a routerLink="/catalog" class="btn btn-primary inline-flex mt-5">
          {{ t('cart.see_catalog') }}
        </a>
      </div>
    } @else {
      <div class="max-w-5xl mx-auto space-y-4">
        <header>
          <h1>{{ t('orders.title') }}</h1>
          <p class="text-sm text-ink-500 mt-1">{{ t('orders.subtitle') }}</p>
        </header>

        <nx-filtros-de-pedidos
          [criterio]="criterio()"
          (criterioChange)="cambiaCriterio($event)"
          [anos]="pagina().anos"
        />

        <p class="text-xs text-ink-500">
          {{ t('orders.filter.showing') }}
          <strong class="text-ink-700">{{ pagina().items.length }}</strong> / {{ pagina().total }}
        </p>

        @if (pagina().items.length === 0) {
          <div class="card p-10 text-center">
            <fa-icon [icon]="iconos.sinResultados" class="text-3xl text-ink-300 mb-3" />
            <p class="text-sm text-ink-500">{{ t('orders.no_results') }}</p>
            <button type="button" (click)="cambiaCriterio(vacio)" class="btn btn-ghost btn-sm mt-4">
              {{ t('filters.clear') }}
            </button>
          </div>
        } @else {
          <div class="card overflow-hidden">
            <nx-tabla-de-pedidos [pedidos]="pagina().items" (cancela)="pideCancelar($event)" />
            <nx-tarjetas-de-pedidos [pedidos]="pagina().items" (cancela)="pideCancelar($event)" />
          </div>
          <nx-paginador
            [pagina]="numeroDePagina()"
            (paginaChange)="cambiaPagina($event)"
            [totalDePaginas]="pagina().totalDePaginas"
          />
        }
      </div>
    }
  `,
})
export class PedidosPage implements OnDestroy {
  private readonly lista = inject(ListaPedidos);
  private readonly cancelacion = inject(CancelacionDePedido);
  protected readonly t = inject(TraduccionService).t;
  protected readonly iconos = { caja: faBoxOpen, sinResultados: faFilterCircleXmark };
  protected readonly vacio = CRITERIO_VACIO;

  protected readonly pagina = signal<PaginaDePedidos>(PAGINA_VACIA);
  protected readonly cargando = signal(true);
  protected readonly criterio = signal<CriterioDePedidos>(CRITERIO_VACIO);
  protected readonly numeroDePagina = signal(0);

  /** Sin filtros y sin nada que contar: la persona no tiene pedidos, no es que el filtro no case. */
  protected readonly sinNingunPedido = computed(
    () => this.pagina().total === 0 && filtrosPuestos(this.criterio()) === 0,
  );

  /** Cada petición lleva un número; la respuesta de una que ya no es la última se descarta. */
  private ultimaPeticion = 0;
  private espera: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    void this.carga();
  }

  ngOnDestroy(): void {
    clearTimeout(this.espera);
  }

  /** Un filtro nuevo empieza por la primera página, y se pide tras una pausa para no ir tecla a tecla. */
  protected cambiaCriterio(criterio: CriterioDePedidos): void {
    this.criterio.set(criterio);
    this.numeroDePagina.set(0);
    clearTimeout(this.espera);
    this.espera = setTimeout(() => void this.carga(), ESPERA_AL_FILTRAR_MS);
  }

  protected cambiaPagina(pagina: number): void {
    this.numeroDePagina.set(pagina);
    void this.carga();
  }

  private async carga(): Promise<void> {
    const esta = ++this.ultimaPeticion;
    try {
      const resultado = await this.lista.ejecuta(this.criterio(), this.numeroDePagina());
      if (esta !== this.ultimaPeticion) {
        return;
      }
      // Un fallo deja la página vacía a propósito: el aviso del error ya lo da el interceptor.
      this.pagina.set(resultado.ok ? resultado.valor : PAGINA_VACIA);
    } finally {
      if (esta === this.ultimaPeticion) {
        this.cargando.set(false);
      }
    }
  }

  protected async pideCancelar(pedido: ResumenDePedido): Promise<void> {
    if (await this.cancelacion.pide(pedido.id, pedido.metodoDePago)) {
      // El pedido cambia de estado y deja de ser cancelable: se relee la página en vez de tocar la fila a
      // mano, porque el servidor es quien decide si además pasó a REEMBOLSADO.
      await this.carga();
    }
  }
}
