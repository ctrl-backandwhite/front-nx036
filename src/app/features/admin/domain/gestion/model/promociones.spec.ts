import {
  Promocion, descuentoLegible, estadoDePromocion, paraCampoDeFecha, paraElBackend,
  claseDePromocion, claveDeCanal, promocionEnBlanco, resumenDeAmbito,
} from './promociones';

function promocion(cambios: Partial<Promocion> = {}): Promocion {
  return {
    id: 'p1', nombre: 'Rebajas', clase: 'SEASONAL', ambito: 'ALL', canal: 'BOTH', activa: true, vigente: true,
    prioridad: 0, usos: 0, categorias: [], productos: [], ...cambios,
  };
}

describe('promocionEnBlanco', () => {
  it('arranca como rebaja automática de todo el catálogo, activa', () => {
    const nueva = promocionEnBlanco();

    expect(nueva.ambito).toBe('ALL');
    expect(nueva.codigo).toBe('');
    expect(nueva.activa).toBe(true);
    expect(nueva.canal).toBe('BOTH');
  });
});

describe('paraCampoDeFecha', () => {
  /** El campo del navegador no admite zona: con la Z se queda vacío sin decir nada. */
  it('recorta el instante a lo que entiende datetime-local', () => {
    expect(paraCampoDeFecha('2026-03-05T10:30:00.000Z')).toBe('2026-03-05T10:30');
  });

  it('sin fecha devuelve cadena vacía', () => {
    expect(paraCampoDeFecha(undefined)).toBe('');
  });
});

describe('paraElBackend', () => {
  /** Sin zona, el servidor lo lee como su propia hora local y la rebaja empieza cuando no toca. */
  it('devuelve el instante con zona', () => {
    expect(paraElBackend('2026-03-05T10:30')).toBe(new Date('2026-03-05T10:30').toISOString());
  });

  it('sin fecha no manda nada, en vez de mandar una fecha inventada', () => {
    expect(paraElBackend('')).toBeUndefined();
    expect(paraElBackend(undefined)).toBeUndefined();
  });

  it('una fecha imposible tampoco viaja', () => {
    expect(paraElBackend('no es una fecha')).toBeUndefined();
  });
});

describe('estadoDePromocion', () => {
  /**
   * `vigente` y `activa` son cosas distintas: marcada activa pero fuera de fechas no rebaja nada, y
   * pintarla igual que una viva haría creer que el escaparate está de rebajas.
   */
  it('distingue la que descuenta ahora de la programada y de la apagada', () => {
    expect(estadoDePromocion(promocion())).toBe('viva');
    expect(estadoDePromocion(promocion({ vigente: false }))).toBe('programada');
    expect(estadoDePromocion(promocion({ vigente: false, activa: false }))).toBe('apagada');
  });
});

describe('resumenDeAmbito', () => {
  it('cuenta cuántas categorías o productos alcanza', () => {
    expect(resumenDeAmbito(promocion({ ambito: 'CATEGORY', categorias: ['a', 'b'] })))
      .toEqual({ clave: 'admin.promo.scope_cat', cuantos: 2 });
    expect(resumenDeAmbito(promocion({ ambito: 'PRODUCT', productos: ['a'] })))
      .toEqual({ clave: 'admin.promo.scope_prod', cuantos: 1 });
    expect(resumenDeAmbito(promocion())).toEqual({ clave: 'admin.promo.scope_all', cuantos: 0 });
  });
});

describe('descuentoLegible', () => {
  it('prefiere el porcentaje al importe', () => {
    expect(descuentoLegible(promocion({ porcentaje: 20, importeCentimos: 500 }))).toBe('-20%');
  });

  it('cae al importe cuando no hay porcentaje', () => {
    expect(descuentoLegible(promocion({ importeCentimos: 550 }))).toBe('-5.50');
  });

  it('sin descuento pinta un guion', () => {
    expect(descuentoLegible(promocion())).toBe('—');
  });
});

describe('claseDePromocion', () => {
  it('con código es un cupón, aunque llegara como rebaja automática', () => {
    expect(claseDePromocion({ codigo: 'REB10', clase: 'SEASONAL' })).toBe('COUPON');
  });

  it('un código en blanco no cuenta como código', () => {
    expect(claseDePromocion({ codigo: '  ', clase: 'COUPON' })).toBe('SEASONAL');
  });

  it('sin código es una rebaja automática', () => {
    expect(claseDePromocion({ codigo: '', clase: 'SEASONAL' })).toBe('SEASONAL');
    expect(claseDePromocion({ clase: 'DISCOUNT' })).toBe('SEASONAL');
  });

  it('FLASH y CLEARANCE sin código se conservan', () => {
    expect(claseDePromocion({ codigo: '', clase: 'FLASH' })).toBe('FLASH');
    expect(claseDePromocion({ clase: 'CLEARANCE' })).toBe('CLEARANCE');
  });

  /*
   * El descuento de un referido nunca es una rebaja para todos: editado desde el panel tiene que
   * seguir siendo de referido. Pasarlo a SEASONAL lo convertía en una rebaja automática del catálogo.
   */
  it('un referido sigue siendo referido, tenga código o no', () => {
    expect(claseDePromocion({ codigo: 'AMIGO5', clase: 'REFERRAL' })).toBe('REFERRAL');
    expect(claseDePromocion({ codigo: '', clase: 'REFERRAL' })).toBe('REFERRAL');
  });
});

describe('claveDeCanal', () => {
  it('una clave por canal', () => {
    expect(claveDeCanal('WEB')).toBe('admin.promo.channel_web');
    expect(claveDeCanal('APP')).toBe('admin.promo.channel_app');
    expect(claveDeCanal('BOTH')).toBe('admin.promo.channel_both');
  });
});
