import { banderaDe, decideVista, nombreDelPais } from './vista-de-region';

const sinGeo = { pais: null, moneda: null };

describe('decideVista', () => {
  it('sin resolver la sesión no aplica nada', () => {
    expect(decideVista({ resuelta: false, sesion: null, geo: sinGeo })).toEqual({ tipo: 'pendiente' });
  });

  it('el ADMIN ve la lista completa', () => {
    const v = decideVista({ resuelta: true, sesion: { rol: 'ADMIN', pais: 'ES', moneda: 'EUR' }, geo: sinGeo });
    expect(v).toEqual({ tipo: 'lista' });
  });

  it.each(['USER', 'PARTNER', 'OPERATOR', 'REVIEWER'] as const)('%s: una región fija, la de su registro', (rol) => {
    const v = decideVista({ resuelta: true, sesion: { rol, pais: 'AT', moneda: 'EUR' }, geo: sinGeo });
    expect(v).toEqual({ tipo: 'fija', pais: 'AT', moneda: 'EUR', idioma: 'de' });
  });

  it('con sesión sin moneda en /me, la región fija no toca la moneda', () => {
    const v = decideVista({ resuelta: true, sesion: { rol: 'USER', pais: 'CO', moneda: null }, geo: sinGeo });
    expect(v).toEqual({ tipo: 'fija', pais: 'CO', moneda: null, idioma: 'es' });
  });

  it('el invitado con geo CO queda en CO/COP/es', () => {
    const v = decideVista({ resuelta: true, sesion: null, geo: { pais: 'CO', moneda: 'COP' } });
    expect(v).toEqual({ tipo: 'fija', pais: 'CO', moneda: 'COP', idioma: 'es' });
  });

  it('el invitado sin geo (falló o aún no llegó) no tiene región ni lista', () => {
    expect(decideVista({ resuelta: true, sesion: null, geo: sinGeo })).toEqual({ tipo: 'sin-region' });
  });

  it('una cuenta sin país de registro no tiene región', () => {
    const v = decideVista({ resuelta: true, sesion: { rol: 'USER', pais: '', moneda: 'EUR' }, geo: sinGeo });
    expect(v).toEqual({ tipo: 'sin-region' });
  });
});

describe('banderaDe / nombreDelPais', () => {
  it('la bandera sale del código ISO-2', () => {
    expect(banderaDe('es')).toBe('🇪🇸');
    expect(banderaDe('AT')).toBe('🇦🇹');
  });

  it('un código que no es ISO-2 no da bandera', () => {
    expect(banderaDe('XYZ')).toBe('');
  });

  it('el nombre sale en el idioma pedido y, si no se sabe, es el código', () => {
    expect(nombreDelPais('AT', 'es')).toBe('Austria');
    expect(nombreDelPais('DE', 'de')).toBe('Deutschland');
    expect(nombreDelPais('ZZZZ', 'es')).toBe('ZZZZ');
  });
});
