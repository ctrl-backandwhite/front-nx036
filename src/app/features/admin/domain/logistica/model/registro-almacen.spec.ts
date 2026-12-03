import {
  ESTADOS_DE_REGISTRO,
  accionesDe,
  cancelaEnElAlmacen,
  motivoValido,
  servicioDe,
} from './registro-almacen';

describe('registro en el almacén', () => {
  it('cada estado ofrece SUS botones y SUBMITTING/UNCERTAIN ninguno', () => {
    expect(accionesDe('PENDING')).toEqual(['send', 'cancel']);
    expect(accionesDe('FAILED')).toEqual(['send', 'cancel']);
    expect(accionesDe('DRAFT')).toEqual(['cancel']);
    expect(accionesDe('REGISTERED')).toEqual(['cancel']);
    expect(accionesDe('CANCELLED')).toEqual(['reset']);
    expect(accionesDe('SUBMITTING')).toEqual([]);
    expect(accionesDe('UNCERTAIN')).toEqual([]);
    expect(ESTADOS_DE_REGISTRO).toHaveLength(7);
  });

  it('solo DRAFT y REGISTERED existen ya en el almacén', () => {
    expect(cancelaEnElAlmacen('DRAFT')).toBe(true);
    expect(cancelaEnElAlmacen('REGISTERED')).toBe(true);
    expect(cancelaEnElAlmacen('PENDING')).toBe(false);
    expect(cancelaEnElAlmacen('FAILED')).toBe(false);
  });

  it('el servicio sale del tipo chino y lleva su coste', () => {
    expect(servicioDe('更换包装')).toEqual({ clave: 'repack', costeCny: 2 });
    expect(servicioDe('多个快递一个YT单')).toEqual({ clave: 'consolidation', costeCny: 5 });
    expect(servicioDe('REPACKAGING')).toEqual({ clave: 'repack', costeCny: 2 });
    expect(servicioDe('CONSOLIDATE')).toEqual({ clave: 'consolidation', costeCny: 5 });
    expect(servicioDe('otro')).toBeNull();
    expect(servicioDe(undefined)).toBeNull();
  });

  it('el motivo vale entre 3 y 200 caracteres, sin contar los espacios de los bordes', () => {
    expect(motivoValido('ab')).toBe(false);
    expect(motivoValido('  ab  ')).toBe(false);
    expect(motivoValido('abc')).toBe(true);
    expect(motivoValido('a'.repeat(200))).toBe(true);
    expect(motivoValido('a'.repeat(201))).toBe(false);
  });
});
