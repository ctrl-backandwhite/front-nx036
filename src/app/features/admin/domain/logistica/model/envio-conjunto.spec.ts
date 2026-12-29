import { describe, expect, it } from 'vitest';
import { EnviosConjuntos, enviosDe, horasQueQuedan } from './envio-conjunto';

const ENVIOS: EnviosConjuntos = {
  activo: true,
  grupos: [
    {
      pedidos: [
        { pedidoId: 'o1', numero: 'NX-1' },
        { pedidoId: 'o2', numero: 'NX-2' },
      ],
      estado: 'PROPOSED',
      pesoEnGramos: 1630,
    },
  ],
  partidos: [{ pedidoId: 'o3', numero: 'NX-3', motivo: 'WEIGHT' }],
};

describe('envíos conjuntos', () => {
  it('un grupo toca a quien tenga uno de sus pedidos, aunque el otro esté en otra página', () => {
    expect(enviosDe(ENVIOS, ['o2']).grupos).toHaveLength(1);
    expect(enviosDe(ENVIOS, ['o2']).partidos).toHaveLength(0);
  });

  it('lo de un comprador no sale en otro', () => {
    const otro = enviosDe(ENVIOS, ['o3']);
    expect(otro.grupos).toHaveLength(0);
    expect(otro.partidos.map((p) => p.numero)).toEqual(['NX-3']);
    expect(otro.activo).toBe(true);
  });

  it('las horas se redondean hacia arriba, nunca bajan de cero y sin plazo no hay cifra', () => {
    const ahora = Date.parse('2026-12-29T10:00:00Z');
    expect(horasQueQuedan('2026-12-30T16:30:00Z', ahora)).toBe(31);
    expect(horasQueQuedan('2026-12-29T09:00:00Z', ahora)).toBe(0);
    expect(horasQueQuedan(undefined, ahora)).toBeNull();
  });
});
