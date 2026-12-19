import { Injectable } from '@angular/core';
import { esNavegador } from '@core/platform/plataforma';
import { PaisDelDispositivoPort } from './pais-del-dispositivo.port';

/**
 * El país sacado del idioma del navegador («es-ES» → «ES»).
 *
 * <p>Al PRERENDERIZAR no hay navegador, así que devuelve vacío. Que el aviso de cookies no entre en el
 * HTML que se escribe al construir lo garantiza `DecideSobreCookies.arranca()`, que fuera del navegador
 * no hace nada: hasta el 19-dic-2026 sí arrancaba, el aviso quedaba en el HTML y reaparecía al recargar.
 */
@Injectable()
export class PaisDelDispositivoAdapter implements PaisDelDispositivoPort {
  private readonly enNavegador = esNavegador();

  codigo(): string {
    if (!this.enNavegador) {
      return '';
    }
    try {
      return (navigator.language ?? '').split('-')[1]?.toUpperCase() ?? '';
    } catch {
      return '';
    }
  }
}
