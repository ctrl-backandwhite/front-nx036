import { describe, expect, it } from 'vitest';
import {
  FilaDeBascula,
  PeticionEnLote,
  aplicaEnLote,
  cambioDe,
  filaDe,
  filasCambiadas,
  valorValido,
} from './edicion-de-bascula';

const fila = (id: string, peso: number | null, largo: number | null = null): FilaDeBascula => ({
  id, peso, largo, ancho: null, alto: null,
});
const FILAS = [fila('s', 330), fila('l1', 375), fila('l2', 375)];
const lote = (peticion: Partial<PeticionEnLote>, elegidas = ['s', 'l1'], filas: readonly FilaDeBascula[] = FILAS) =>
  aplicaEnLote(filas, new Set(elegidas), { campo: 'peso', operacion: 'sumar', valor: 20, ...peticion });
const pesos = (filas: readonly FilaDeBascula[]) => filas.map((f) => f.peso);

describe('operaciones en lote de la báscula', () => {
  it('suma y resta solo a las elegidas', () => {
    expect(pesos(lote({}).filas)).toEqual([350, 395, 375]);
    expect(pesos(lote({ operacion: 'restar' }).filas)).toEqual([310, 355, 375]);
  });

  it('pone el mismo valor a todas las elegidas', () => {
    expect(lote({ operacion: 'poner', valor: 375 })).toMatchObject({ cambiadas: 1, imposibles: 0 });
    expect(pesos(lote({ operacion: 'poner', valor: 400 }).filas)).toEqual([400, 400, 375]);
  });

  it('cambia un valor por otro solo donde estaba y solo en las elegidas', () => {
    const { filas, cambiadas } = lote({ operacion: 'cambiar', buscado: 375, valor: 380 });
    expect(pesos(filas)).toEqual([330, 380, 375]);
    expect(cambiadas).toBe(1);
  });

  /** A medias sería peor que nada: habría que averiguar qué filas cambiaron antes de repetir. */
  it('si una quedaría sin peso no cambia ninguna y dice cuántas', () => {
    const resultado = lote({ operacion: 'restar', valor: 330 });
    expect(resultado).toEqual({ filas: FILAS, cambiadas: 0, imposibles: 1 });
  });

  it('un peso con decimales no se acepta', () => {
    expect(lote({ valor: 0.5 }).imposibles).toBe(2);
  });

  it('no suma a una medida vacía y no arrastra decimales de coma flotante', () => {
    const { filas } = lote({ campo: 'largo', valor: 0.2 }, ['a', 'b'], [fila('a', 1, 0.1), fila('b', 1)]);
    expect(filas.map((f) => f.largo)).toEqual([0.3, null]);
  });
});

describe('lo que se guarda', () => {
  it('va en milímetros y deja vacía la medida que se borró', () => {
    expect(cambioDe({ id: 'v', peso: 395, largo: 32.5, ancho: null, alto: 5 })).toEqual({
      id: 'v', pesoGramos: 395, largoMm: 325, anchoMm: null, altoMm: 50,
    });
  });

  it('solo lo que ha cambiado, y volver al valor de antes ya no es un cambio', () => {
    expect(filasCambiadas(FILAS, [fila('s', 330), fila('l1', 380), fila('l2', 375)]).map((f) => f.id)).toEqual(['l1']);
    expect(filasCambiadas(FILAS, [...FILAS])).toEqual([]);
  });

  it('un cero del proveedor se lee como «sin medir»', () => {
    const leida = filaDe({ id: 'v', existencias: 0, opciones: {}, activa: true, pesoGramos: 0, largoMm: 0, altoMm: 45 });
    expect(leida).toEqual({ id: 'v', peso: null, largo: null, ancho: null, alto: 4.5 });
  });

  it('el peso es obligatorio y la medida no', () => {
    expect(valorValido('peso', null)).toBe(false);
    expect(valorValido('peso', 100_001)).toBe(false);
    expect(valorValido('largo', null)).toBe(true);
    expect(valorValido('largo', 0)).toBe(false);
  });
});
