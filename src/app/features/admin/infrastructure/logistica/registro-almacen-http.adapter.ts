import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/http/api.service';
import { Result, mapea } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import {
  PaginaDeRegistros,
  RegistroDeAlmacen,
} from '../../domain/logistica/model/registro-almacen';
import {
  FiltroDeRegistros,
  RegistroAlmacenPort,
} from '../../domain/logistica/port/registro-almacen.port';
import {
  PaginaDeRegistrosDto,
  RegistroDto,
  aPaginaDeRegistros,
  aRegistro,
} from './registro-almacen.dto';

/** El registro de pedidos en Yunfulfillment contra `/api/admin/purchases` (solo rol ADMIN). */
@Injectable()
export class RegistroAlmacenHttpAdapter implements RegistroAlmacenPort {
  private readonly api = inject(ApiService);

  async bandeja(filtro: FiltroDeRegistros): Promise<Result<PaginaDeRegistros, AppError>> {
    const params = new URLSearchParams({
      status: filtro.estado,
      page: String(filtro.pagina ?? 0),
      size: String(filtro.tamano ?? 20),
    });
    const respuesta = await this.api.get<PaginaDeRegistrosDto>(
      `/admin/purchases/pack-orders?${params.toString()}`,
    );
    return mapea(respuesta, aPaginaDeRegistros);
  }

  async envia(pedidoId: string): Promise<Result<RegistroDeAlmacen, AppError>> {
    const respuesta = await this.api.post<RegistroDto>(
      `/admin/purchases/order/${encodeURIComponent(pedidoId)}/pack-order/send`,
    );
    return mapea(respuesta, aRegistro);
  }

  async cancela(pedidoId: string, motivo: string): Promise<Result<RegistroDeAlmacen, AppError>> {
    const respuesta = await this.api.post<RegistroDto>(
      `/admin/purchases/order/${encodeURIComponent(pedidoId)}/pack-order/cancel`,
      { reason: motivo },
    );
    return mapea(respuesta, aRegistro);
  }

  async redetecta(pedidoId: string): Promise<Result<void, AppError>> {
    const respuesta = await this.api.delete<unknown>(
      `/admin/purchases/order/${encodeURIComponent(pedidoId)}/pack-order`,
    );
    return mapea(respuesta, () => undefined);
  }
}
