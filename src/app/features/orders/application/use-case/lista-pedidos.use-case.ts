import { Injectable, inject } from '@angular/core';
import { Result } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import {
  CriterioDePedidos,
  PEDIDOS_POR_PAGINA,
  PaginaDePedidos,
} from '../../domain/model/criterio-de-pedidos';
import { PEDIDOS_PORT } from '../../domain/port/pedidos.port';

/** La zona del navegador; si no se puede leer, UTC, que es lo que el servidor usa por defecto. */
function zonaDeQuienMira(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/**
 * Una página de los pedidos de quien mira, de 50 en 50 y filtrada en el servidor. La zona horaria viaja
 * para que el filtro por día sea el día del reloj de quien compra.
 */
@Injectable()
export class ListaPedidos {
  private readonly pedidos = inject(PEDIDOS_PORT);

  ejecuta(criterio: CriterioDePedidos, pagina: number): Promise<Result<PaginaDePedidos, AppError>> {
    return this.pedidos.pagina(criterio, pagina, PEDIDOS_POR_PAGINA, zonaDeQuienMira());
  }
}
