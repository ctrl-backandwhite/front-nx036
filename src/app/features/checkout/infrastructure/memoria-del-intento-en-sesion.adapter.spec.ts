import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CLAVE_DEL_INTENTO,
  MemoriaDelIntentoEnSesionAdapter,
} from './memoria-del-intento-en-sesion.adapter';

const INTENTO = { firma: 'p1:v1:2', clave: 'k-1', idDePedido: 'o1' };

function monta(plataforma: 'browser' | 'server' = 'browser'): MemoriaDelIntentoEnSesionAdapter {
  TestBed.configureTestingModule({
    providers: [{ provide: PLATFORM_ID, useValue: plataforma }, MemoriaDelIntentoEnSesionAdapter],
  });
  return TestBed.inject(MemoriaDelIntentoEnSesionAdapter);
}

describe('MemoriaDelIntentoEnSesionAdapter', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('guarda y lee el intento', () => {
    const memoria = monta();
    memoria.guarda(INTENTO);
    expect(memoria.lee()).toEqual(INTENTO);
  });

  it('acepta un intento sin pedido todavía', () => {
    const memoria = monta();
    memoria.guarda({ ...INTENTO, idDePedido: null });
    expect(memoria.lee()).toEqual({ ...INTENTO, idDePedido: null });
  });

  it('borra', () => {
    const memoria = monta();
    memoria.guarda(INTENTO);
    memoria.borra();
    expect(memoria.lee()).toBeNull();
  });

  it('sin nada guardado devuelve null', () => {
    expect(monta().lee()).toBeNull();
  });

  it.each([
    ['JSON mal formado', '{no es json'],
    ['un número', '42'],
    ['null', 'null'],
    ['sin clave', JSON.stringify({ firma: 'a', idDePedido: null })],
    ['clave vacía', JSON.stringify({ firma: 'a', clave: '', idDePedido: null })],
    ['pedido de tipo incorrecto', JSON.stringify({ firma: 'a', clave: 'k', idDePedido: 7 })],
    ['sin firma', JSON.stringify({ clave: 'k', idDePedido: null })],
  ])('lo corrupto se ignora y se borra: %s', (_caso, crudo) => {
    sessionStorage.setItem(CLAVE_DEL_INTENTO, crudo);
    const memoria = monta();

    expect(memoria.lee()).toBeNull();
    expect(sessionStorage.getItem(CLAVE_DEL_INTENTO)).toBeNull();
  });

  it('en el servidor (prerender) no hace nada ni rompe', () => {
    const memoria = monta('server');
    expect(() => {
      memoria.guarda(INTENTO);
      memoria.borra();
    }).not.toThrow();
    expect(memoria.lee()).toBeNull();
    expect(sessionStorage.getItem(CLAVE_DEL_INTENTO)).toBeNull();
  });

  it('si el almacenamiento lanza (modo privado, cuota) no rompe nada', () => {
    const memoria = monta();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cuota');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });

    expect(memoria.lee()).toBeNull();
    expect(() => memoria.guarda(INTENTO)).not.toThrow();
    expect(() => memoria.borra()).not.toThrow();
  });
});
