import { describe, expect, it } from 'vitest';
import { VarianteDeProducto } from './producto';
import {
  NADA_MARCADO,
  ajustaALasExistencias,
  completaCon,
  desmarca,
  estadoDeLaSeleccion,
  marca,
  marcadasPorValor,
  totalMarcado,
} from './seleccion-por-variante';

function variante(id: string, existencias: number, opciones: Record<string, string> = {}, activa = true) {
  return { id, existencias, opciones, activa } as VarianteDeProducto;
}

const NEGRO_S = variante('n-s', 5, { Color: 'Negro', Talla: 'S' });
const NEGRO_M = variante('n-m', 5, { Color: 'Negro', Talla: 'M' });
const ROJO_S = variante('r-s', 1, { Color: 'Rojo', Talla: 'S' });

describe('selección por variante', () => {
  it('suma variantes distintas y las conserva', () => {
    const dos = marca(marca(NADA_MARCADO, NEGRO_S, 1), ROJO_S, 1);
    expect(dos).toEqual({ 'n-s': 1, 'r-s': 1 });
    expect(totalMarcado(dos)).toBe(2);
  });

  it('no pasa de las existencias y a cero deja de estar marcada', () => {
    expect(marca(NADA_MARCADO, ROJO_S, 3)).toEqual({ 'r-s': 1 });
    expect(marca({ 'n-s': 2 }, NEGRO_S, 0)).toEqual({});
    expect(marca({ 'n-s': 2 }, NEGRO_S, -4)).toEqual({});
    expect(marca({ 'n-s': 2 }, NEGRO_S, Number.NaN)).toEqual({});
    expect(marca(NADA_MARCADO, NEGRO_S, 2.9)).toEqual({ 'n-s': 2 });
  });

  it('una variante retirada no se puede marcar', () => {
    expect(marca(NADA_MARCADO, variante('x', 9, {}, false), 1)).toEqual({});
  });

  it('cambiar la cantidad no mueve la fila de sitio', () => {
    expect(Object.keys(marca({ 'n-s': 1, 'r-s': 1 }, NEGRO_S, 3))).toEqual(['n-s', 'r-s']);
  });

  it('desmarca solo las que se dicen', () => {
    expect(desmarca({ 'n-s': 1, 'r-s': 1 }, ['n-s'])).toEqual({ 'r-s': 1 });
  });

  it('completa con una variante lo que falta, también con mínimos grandes', () => {
    expect(completaCon({ 'n-s': 1, 'r-s': 1 }, NEGRO_S, 1)).toEqual({ 'n-s': 2, 'r-s': 1 });
    expect(completaCon(NADA_MARCADO, variante('g', 9999), 100)).toEqual({ g: 100 });
    expect(completaCon(NADA_MARCADO, ROJO_S, 3)).toEqual({ 'r-s': 1 });
  });

  it('dice si está vacía, incompleta o completa', () => {
    expect(estadoDeLaSeleccion(0, 0)).toBe('vacia');
    expect(estadoDeLaSeleccion(0, 2)).toBe('vacia');
    expect(estadoDeLaSeleccion(1, 1)).toBe('incompleta');
    expect(estadoDeLaSeleccion(2, 0)).toBe('completa');
  });

  it('con datos nuevos quita lo que ya no existe y recorta lo que ya no llega', () => {
    expect(
      ajustaALasExistencias({ 'n-s': 4, 'n-m': 2, 'r-s': 1 }, [variante('n-s', 3), variante('n-m', 0)]),
    ).toEqual({ 'n-s': 3 });
  });

  it('cuenta las unidades de cada color', () => {
    expect(
      marcadasPorValor({ 'n-s': 1, 'n-m': 2, 'r-s': 1 }, [NEGRO_S, NEGRO_M, ROJO_S], ['Negro', 'Rojo']),
    ).toEqual({ Negro: 3, Rojo: 1 });
  });
});
