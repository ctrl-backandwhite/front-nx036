import { idiomaDelPais } from './idioma-del-pais';

describe('idiomaDelPais', () => {
  it.each([
    ['ES', 'es'], ['MX', 'es'], ['CO', 'es'], ['AR', 'es'], ['CL', 'es'], ['PE', 'es'],
    ['FR', 'fr'], ['LU', 'fr'], ['DE', 'de'], ['AT', 'de'], ['IT', 'it'],
    ['PT', 'pt'], ['BR', 'pt'], ['NL', 'nl'], ['BE', 'nl'], ['CN', 'zh'], ['HK', 'zh'],
  ])('%s habla %s', (pais, idioma) => {
    expect(idiomaDelPais(pais)).toBe(idioma);
  });

  it('el resto del mundo, en inglés', () => {
    expect(idiomaDelPais('US')).toBe('en');
    expect(idiomaDelPais('JP')).toBe('en');
    expect(idiomaDelPais('SA')).toBe('en');
  });

  it('acepta minúsculas y espacios, y un código vacío cae al inglés', () => {
    expect(idiomaDelPais(' at ')).toBe('de');
    expect(idiomaDelPais('')).toBe('en');
    expect(idiomaDelPais(null)).toBe('en');
  });
});
