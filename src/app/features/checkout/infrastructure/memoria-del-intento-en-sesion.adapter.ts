import { Injectable } from '@angular/core';
import { esNavegador } from '@core/platform/plataforma';
import { IntentoDeCompra, MemoriaDelIntentoPort } from '../domain/port/memoria-del-intento.port';

/** Versionada: si cambia la forma, la clave nueva deja huérfano lo viejo en vez de leerlo mal. */
export const CLAVE_DEL_INTENTO = 'nx036-intento-de-compra-v1';

/**
 * El intento de compra sobre el almacenamiento de SESIÓN: dura lo que la pestaña, que es lo que dura una
 * ida y vuelta a la pasarela.
 *
 * <p>Cada acceso va dentro de un `try`: en navegación privada o con el almacenamiento bloqueado hasta
 * leer lanza, y al prerenderizar no existe. Si no se puede recordar, se pierde la protección al recargar
 * pero la compra sigue funcionando. Lo leído se VALIDA: un JSON roto o de otra forma se ignora y se borra.
 */
@Injectable()
export class MemoriaDelIntentoEnSesionAdapter implements MemoriaDelIntentoPort {
  private readonly disponible = esNavegador();

  lee(): IntentoDeCompra | null {
    if (!this.disponible) {
      return null;
    }
    try {
      const crudo = sessionStorage.getItem(CLAVE_DEL_INTENTO);
      if (crudo === null) {
        return null;
      }
      const valido = interpreta(crudo);
      if (!valido) {
        sessionStorage.removeItem(CLAVE_DEL_INTENTO);
      }
      return valido;
    } catch {
      return null;
    }
  }

  guarda(intento: IntentoDeCompra): void {
    if (!this.disponible) {
      return;
    }
    try {
      sessionStorage.setItem(CLAVE_DEL_INTENTO, JSON.stringify(intento));
    } catch {
      /* Sin almacenamiento el intento vive solo en memoria: no sobrevivirá a una recarga. */
    }
  }

  borra(): void {
    if (!this.disponible) {
      return;
    }
    try {
      sessionStorage.removeItem(CLAVE_DEL_INTENTO);
    } catch {
      /* Nada que hacer. */
    }
  }
}

function interpreta(crudo: string): IntentoDeCompra | null {
  let dato: unknown;
  try {
    dato = JSON.parse(crudo);
  } catch {
    return null;
  }
  if (typeof dato !== 'object' || dato === null) {
    return null;
  }
  const { firma, clave, idDePedido } = dato as Record<string, unknown>;
  const pedidoValido = idDePedido === null || typeof idDePedido === 'string';
  if (typeof firma !== 'string' || typeof clave !== 'string' || !clave || !pedidoValido) {
    return null;
  }
  return { firma, clave, idDePedido: idDePedido as string | null };
}
