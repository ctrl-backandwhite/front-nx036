import { InjectionToken } from '@angular/core';
import { Result } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { ItemACotizar } from '../model/cotizacion-de-carrito';
import { PaqueteDelCarrito } from '../model/paquete-del-carrito';

/**
 * Cuánto pesa el paquete de la cesta y qué cabe en él. Nulo cuando el servidor no puede cotizarlo.
 *
 * <p>Aparte de la cotización porque cuesta mucho más —recalcula el pago varias veces— y porque es prescindible: si
 * falla, la cesta sigue entera.
 */
export interface PaqueteDelCarritoPort {
  consulta(items: readonly ItemACotizar[], idioma: string): Promise<Result<PaqueteDelCarrito | null, AppError>>;
}

export const PAQUETE_DEL_CARRITO_PORT = new InjectionToken<PaqueteDelCarritoPort>('PaqueteDelCarritoPort');
