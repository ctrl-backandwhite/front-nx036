import { InjectionToken } from '@angular/core';
import { Result } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import {
  EstadoDeRegistro,
  PaginaDeRegistros,
  RegistroDeAlmacen,
} from '../model/registro-almacen';

export interface FiltroDeRegistros {
  readonly estado: EstadoDeRegistro;
  readonly pagina?: number;
  readonly tamano?: number;
}

/**
 * El registro de pedidos en el almacén. Un rechazo del almacén NO es un fallo del puerto: llega como un
 * registro en estado FAILED con su error. Un fallo (`Result` en error) es que la petición no se pudo
 * atender: API apagada, pedido no pendiente, cancelación rechazada…
 */
export interface RegistroAlmacenPort {
  bandeja(filtro: FiltroDeRegistros): Promise<Result<PaginaDeRegistros, AppError>>;
  envia(pedidoId: string): Promise<Result<RegistroDeAlmacen, AppError>>;
  cancela(pedidoId: string, motivo: string): Promise<Result<RegistroDeAlmacen, AppError>>;
  /** Solo para CANCELLED: el registro desaparece y el pedido vuelve a detectarse como pendiente. */
  redetecta(pedidoId: string): Promise<Result<void, AppError>>;
}

export const REGISTRO_ALMACEN_PORT = new InjectionToken<RegistroAlmacenPort>('RegistroAlmacenPort');
