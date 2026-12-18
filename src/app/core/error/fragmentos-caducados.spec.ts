import { ErrorHandler, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import {
  CLAVE_RECARGA,
  VENTANA,
  VENTANA_SIN_REPETIR_MS,
  esFragmentoCaducado,
  proveeRecargaPorFragmentoCaducado,
  tocaRecargar,
} from './fragmentos-caducados';

/**
 * Una pestaña con la versión anterior de la web se recupera sola, una vez.
 *
 * <p>Qué se rompía (PRO, 17-dic-2026): tras un despliegue, la pestaña ya abierta pedía fragmentos que no
 * existían. La portada se quedaba sin productos y el botón de Google no hacía nada, sin ningún aviso.
 *
 * <p>La ventana es FALSA, inyectada por token: las specs comparten el documento (vitest sin aislar) y tocar
 * `sessionStorage` o `location` de verdad contaminaría las demás.
 */
function ventanaFalsa(almacenado: Record<string, string> = {}, bloqueado = false) {
  const datos = { ...almacenado };
  const reload = vi.fn();
  const sessionStorage = {
    getItem: (clave: string) => {
      if (bloqueado) {
        throw new Error('SecurityError');
      }
      return datos[clave] ?? null;
    },
    setItem: (clave: string, valor: string) => {
      datos[clave] = valor;
    },
  };
  return { ventana: { sessionStorage, location: { reload } } as unknown as Window, reload, datos };
}

function manejador(ventana: Window, plataforma = 'browser'): ErrorHandler {
  TestBed.configureTestingModule({
    providers: [
      proveeRecargaPorFragmentoCaducado(),
      { provide: VENTANA, useValue: ventana },
      { provide: PLATFORM_ID, useValue: plataforma },
    ],
  });
  return TestBed.inject(ErrorHandler);
}

const CHROME = new TypeError('Failed to fetch dynamically imported module: https://nx036.com/chunk-AB12CD34.js');

describe('esFragmentoCaducado', () => {
  it('reconoce los mensajes de Chrome, Safari y Firefox, también envueltos como causa', () => {
    expect(esFragmentoCaducado(CHROME)).toBe(true);
    expect(esFragmentoCaducado(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(esFragmentoCaducado(new Error('error loading dynamically imported module: /chunk-X.js'))).toBe(true);
    expect(esFragmentoCaducado(new Error('NG04002: la navegación falló', { cause: CHROME }))).toBe(true);
    // Así llega en producción el fallo de un `@defer`: código y nada más.
    expect(esFragmentoCaducado(new Error('NG0750'))).toBe(true);
    expect(esFragmentoCaducado(new Error('NG0750: Find more at https://angular.dev/errors/NG0750'))).toBe(true);
  });

  it('no confunde otros fallos con un fragmento caducado', () => {
    expect(esFragmentoCaducado(new Error('la API no responde'))).toBe(false);
    expect(esFragmentoCaducado(null)).toBe(false);
    expect(esFragmentoCaducado(new Error('NG07501'))).toBe(false);
    expect(esFragmentoCaducado({ message: 'Failed to fetch dynamically imported module' })).toBe(false);
  });
});

describe('tocaRecargar', () => {
  it('recarga si nunca lo hizo o si pasó más de un minuto, y no si fue hace menos', () => {
    const ahora = 1_000_000;
    expect(tocaRecargar(null, ahora)).toBe(true);
    expect(tocaRecargar(String(ahora - VENTANA_SIN_REPETIR_MS), ahora)).toBe(true);
    expect(tocaRecargar(String(ahora - 1_000), ahora)).toBe(false);
    expect(tocaRecargar('basura', ahora)).toBe(true);
  });
});

describe('ManejadorConRecargaPorFragmento', () => {
  afterEach(() => vi.restoreAllMocks());

  it('ante un fragmento caducado recarga UNA vez y apunta la hora', () => {
    const { ventana, reload, datos } = ventanaFalsa();
    const consola = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    manejador(ventana).handleError(CHROME);

    expect(reload).toHaveBeenCalledTimes(1);
    expect(datos[CLAVE_RECARGA]).toBeDefined();
    // Recargando, el fallo no se escribe: va a desaparecer con la página.
    expect(consola).not.toHaveBeenCalled();
  });

  it('no recarga dos veces seguidas: si el fallo persiste, no es un despliegue y entraría en bucle', () => {
    const { ventana, reload } = ventanaFalsa({ [CLAVE_RECARGA]: String(Date.now() - 1_000) });
    const consola = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    manejador(ventana).handleError(CHROME);

    expect(reload).not.toHaveBeenCalled();
    expect(consola).toHaveBeenCalled();
  });

  it('con el almacenamiento bloqueado no recarga: no podría evitar el bucle', () => {
    const { ventana, reload } = ventanaFalsa({}, true);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    manejador(ventana).handleError(CHROME);

    expect(reload).not.toHaveBeenCalled();
  });

  it('cualquier otro fallo sigue el camino de siempre: a la consola y sin recargar', () => {
    const { ventana, reload } = ventanaFalsa();
    const consola = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    manejador(ventana).handleError(new Error('la API no responde'));

    expect(reload).not.toHaveBeenCalled();
    expect(consola).toHaveBeenCalled();
  });

  it('al prerenderizar no hace nada', () => {
    const { ventana, reload } = ventanaFalsa();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    manejador(ventana, 'server').handleError(CHROME);

    expect(reload).not.toHaveBeenCalled();
  });
});
