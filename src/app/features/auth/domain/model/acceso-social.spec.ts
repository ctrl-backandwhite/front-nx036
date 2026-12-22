import { describe, expect, it } from 'vitest';
import { destinoPorDefecto, destinoSeguro } from './acceso-social';

describe('destinoSeguro', () => {
  it('deja volver a una ruta interna', () => {
    expect(destinoSeguro('/checkout')).toBe('/checkout');
  });

  it('rechaza la dirección absoluta disfrazada de relativa', () => {
    // «//otra-web.com» es absoluta: aceptarla convertiría el retorno en un redirector abierto.
    expect(destinoSeguro('//otra-web.com')).toBeNull();
  });

  it('rechaza lo que no empieza por barra y el propio acceso', () => {
    expect(destinoSeguro('https://otra-web.com')).toBeNull();
    expect(destinoSeguro('/login')).toBeNull();
    expect(destinoSeguro(null)).toBeNull();
  });
});

describe('destinoPorDefecto', () => {
  it('deja al personal de la casa en el panel y a quien compra en la portada', () => {
    expect(destinoPorDefecto('ADMIN')).toBe('/admin');
    expect(destinoPorDefecto('OPERATOR')).toBe('/admin');
    expect(destinoPorDefecto('USER')).toBe('/');
    expect(destinoPorDefecto(undefined)).toBe('/');
  });
});
