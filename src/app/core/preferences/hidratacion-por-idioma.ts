import { EnvironmentProviders } from '@angular/core';
import {
  provideClientHydration,
  withHttpTransferCacheOptions,
  withIncrementalHydration,
} from '@angular/platform-browser';
import { filtraLaCacheDeTransferencia } from '../http/cache-de-transferencia';
import {
  COOKIE_IDIOMA,
  IDIOMA_POR_DEFECTO,
  idiomaDelNavegador,
  idiomaValido,
  parseaCookies,
} from './preferencias';

/**
 * El idioma con el que va a arrancar el cliente, calculado ANTES de que exista la aplicación.
 *
 * <p>Es la misma regla que `PreferenciasService`: manda la cookie (validada) y, sin cookie, el idioma
 * del navegador que tenga diccionario. Se duplica a propósito la lectura —no se puede inyectar nada
 * todavía— pero no la regla, que sale de las mismas funciones.
 */
export function idiomaAlArrancar(cabeceraCookie: string, idiomasDelNavegador: readonly string[]): string {
  const guardado = parseaCookies(cabeceraCookie)[COOKIE_IDIOMA];
  return guardado ? idiomaValido(guardado) : idiomaDelNavegador(idiomasDelNavegador);
}

export interface EntornoDeArranque {
  readonly hayVentana: boolean;
  readonly cookie: string;
  readonly idiomas: readonly string[];
}

/**
 * Si se puede HIDRATAR el HTML prerenderizado.
 *
 * <p>Ese HTML está siempre en español. Hidratarlo con otro idioma deja en español lo que Angular no
 * revisa al arrancar —los bloques `@defer (… hydrate on …)` hasta que se disparan, y los hay que no se
 * disparan nunca— y reaprovecha respuestas guardadas en la transferencia que se pidieron en español.
 * Con otro idioma se pinta entero en el cliente: se pierde el reaprovechamiento del HTML, que en ese
 * caso es justo lo erróneo. Con español no cambia nada.
 *
 * <p>En el servidor devuelve cierto: ahí hay que emitir la información de hidratación.
 */
export function hidrataElPrerender(entorno: EntornoDeArranque): boolean {
  if (!entorno.hayVentana) {
    return true;
  }
  return idiomaAlArrancar(entorno.cookie, entorno.idiomas) === IDIOMA_POR_DEFECTO;
}

/** Los proveedores de hidratación, o ninguno si el idioma del cliente no es el del prerender. */
export function proveeHidratacion(): EnvironmentProviders[] {
  const hayVentana = typeof window !== 'undefined' && typeof document !== 'undefined';
  const idiomas = hayVentana ? (navigator.languages ?? [navigator.language]) : [];
  if (!hidrataElPrerender({ hayVentana, cookie: hayVentana ? document.cookie : '', idiomas })) {
    return [];
  }
  return [
    provideClientHydration(
      withIncrementalHydration(),
      /**
       * Las peticiones hechas al generar el HTML viajan DENTRO del documento y el navegador las
       * reaprovecha en vez de repetirlas nada más arrancar. `includePostRequests` apagado a propósito
       * —una petición que escribe no se puede servir de una caché— y sin cabeceras, que llevan la
       * credencial. El FILTRO impide servir precios de otra moneda u otro país (ver el propio filtro).
       */
      withHttpTransferCacheOptions({
        includePostRequests: false,
        includeHeaders: [],
        filter: filtraLaCacheDeTransferencia,
      }),
    ),
  ];
}
