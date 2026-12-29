import { InjectionToken } from '@angular/core';
import { Result } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { EnviosConjuntos } from '../model/envio-conjunto';

/** Juntar en un paquete los pedidos de un mismo comprador. */
export interface EnvioConjuntoPort {
  de(pedidos: readonly string[]): Promise<Result<EnviosConjuntos, AppError>>;
  junta(pedidos: readonly string[]): Promise<Result<void, AppError>>;
  /** Deshace la unión si la había, y no se vuelve a proponer. */
  separa(pedidos: readonly string[]): Promise<Result<void, AppError>>;
}

export const ENVIO_CONJUNTO_PORT = new InjectionToken<EnvioConjuntoPort>('EnvioConjuntoPort');
