import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/http/api.service';
import { Result, mapea } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import {
  EnviosConjuntos,
  EstadoDeConjunto,
  GrupoDeEnvio,
} from '../../domain/logistica/model/envio-conjunto';
import { MotivoDeParticion } from '../../domain/logistica/model/pedido';
import { EnvioConjuntoPort } from '../../domain/logistica/port/envio-conjunto.port';

const RUTA = '/admin/purchases/joint-shipments';

interface PedidoDto {
  orderId: string;
  orderNumber: string;
}

interface GrupoDto {
  orders?: PedidoDto[] | null;
  status: EstadoDeConjunto;
  weightGrams?: number;
  declaredValueFormatted?: string | null;
  separateCostFormatted?: string | null;
  jointCostFormatted?: string | null;
  savingsFormatted?: string | null;
  deadlineAt?: string | null;
}

interface EnviosDto {
  enabled?: boolean;
  proposals?: GrupoDto[] | null;
  joined?: GrupoDto[] | null;
  splits?: (PedidoDto & { reason: MotivoDeParticion })[] | null;
}

const aPedido = (dto: PedidoDto) => ({ pedidoId: dto.orderId, numero: dto.orderNumber });

function aGrupo(dto: GrupoDto): GrupoDeEnvio {
  return {
    pedidos: (dto.orders ?? []).map(aPedido),
    estado: dto.status,
    pesoEnGramos: dto.weightGrams ?? 0,
    valorDeclarado: dto.declaredValueFormatted ?? undefined,
    costePorSeparado: dto.separateCostFormatted ?? undefined,
    costeJuntos: dto.jointCostFormatted ?? undefined,
    ahorro: dto.savingsFormatted ?? undefined,
    limite: dto.deadlineAt ?? undefined,
  };
}

/** Los paquetes compartidos contra nuestro backend. */
@Injectable()
export class EnvioConjuntoHttpAdapter implements EnvioConjuntoPort {
  private readonly api = inject(ApiService);

  async de(pedidos: readonly string[]): Promise<Result<EnviosConjuntos, AppError>> {
    const respuesta = await this.api.get<EnviosDto>(RUTA, { orderIds: pedidos.join(',') });
    return mapea(respuesta, (dto) => ({
      activo: dto?.enabled === true,
      grupos: [...(dto?.proposals ?? []), ...(dto?.joined ?? [])].map(aGrupo),
      partidos: (dto?.splits ?? []).map((s) => ({ ...aPedido(s), motivo: s.reason })),
    }));
  }

  async junta(pedidos: readonly string[]): Promise<Result<void, AppError>> {
    return mapea(await this.api.post<unknown>(`${RUTA}/join`, { orderIds: pedidos }), () => undefined);
  }

  async separa(pedidos: readonly string[]): Promise<Result<void, AppError>> {
    return mapea(await this.api.post<unknown>(`${RUTA}/separate`, { orderIds: pedidos }), () => undefined);
  }
}
