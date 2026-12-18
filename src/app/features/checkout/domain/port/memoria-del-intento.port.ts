import { InjectionToken } from '@angular/core';

/**
 * El intento de compra en curso: la cesta que se está comprando (su firma), la clave de idempotencia con
 * la que se pidió el pedido y el pedido que el servidor ya creó para ella.
 */
export interface IntentoDeCompra {
  readonly firma: string;
  readonly clave: string;
  readonly idDePedido: string | null;
}

/**
 * Dónde se recuerda el intento de compra para que sobreviva a lo que borra la memoria de la aplicación.
 *
 * <p>PayPal y Stripe Checkout sacan el navegador del sitio con una redirección completa. Al volver
 * —o al recargar— la aplicación arranca de cero: sin esto salía una clave nueva y el servidor creaba OTRO
 * pedido por cada reintento. Dura lo que la pestaña: es la misma compra mientras la persona siga en ella.
 *
 * <p>El contrato es que NUNCA lanza (navegación privada, almacenamiento bloqueado, prerenderizado).
 */
export interface MemoriaDelIntentoPort {
  /** El intento guardado, o nada si no hay o lo guardado no es válido (en ese caso se borra). */
  lee(): IntentoDeCompra | null;
  guarda(intento: IntentoDeCompra): void;
  borra(): void;
}

export const MEMORIA_DEL_INTENTO_PORT = new InjectionToken<MemoriaDelIntentoPort>(
  'MemoriaDelIntentoPort',
);
