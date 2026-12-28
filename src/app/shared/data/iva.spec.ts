import { aIva, tasaLegible } from './iva';

describe('aIva', () => {
  it('con el IVA dentro no trae porcentaje', () => {
    expect(aIva({ mode: 'INCLUDED', rateBps: 0 }).modo).toBe('incluido');
    expect(aIva({ mode: 'INCLUDED', rateBps: 0 }).tasa).toBeUndefined();
  });

  it('al recibir trae el porcentaje y la estimación', () => {
    const iva = aIva({ mode: 'ON_DELIVERY', rateBps: 1950, amountFormatted: '9.500 COP' });

    expect(iva).toEqual({ modo: 'al-recibir', tasa: 19.5, importeFormateado: '9.500 COP' });
  });

  it('el porcentaje se escribe con la coma o el punto del idioma', () => {
    const iva = aIva({ mode: 'ON_DELIVERY', rateBps: 1950 });

    expect(tasaLegible(iva, 'es')).toBe('19,5');
    expect(tasaLegible(iva, 'en')).toBe('19.5');
    expect(tasaLegible(undefined, 'es')).toBe('');
  });

  it('sin dato, o con un modo que no se conoce, no se afirma nada', () => {
    expect(aIva(undefined).modo).toBe('ninguno');
    expect(aIva({ mode: 'OTRO' }).modo).toBe('ninguno');
  });
});
