import { describe, expect, it } from 'vitest';
import { CRITERIO_VACIO, filtrosPuestos } from './criterio-de-pedidos';

/* Qué pedidos casan con el criterio lo decide el servidor, que filtra y pagina; sus pruebas viven en el
 * backend. Aquí queda lo que sigue siendo del dominio del front: contar los filtros puestos. */
describe('criterio de pedidos', () => {
  describe('filtrosPuestos', () => {
    it('sin nada puesto cuenta cero', () => {
      expect(filtrosPuestos(CRITERIO_VACIO)).toBe(0);
    });

    it('cuenta cada filtro con valor', () => {
      expect(filtrosPuestos({ ...CRITERIO_VACIO, texto: 'NX', estado: 'PAID' })).toBe(2);
    });

    it('cuenta también las fechas', () => {
      expect(filtrosPuestos({ ...CRITERIO_VACIO, desde: '2026-01-01', hasta: '2026-12-31' })).toBe(2);
    });
  });
});
