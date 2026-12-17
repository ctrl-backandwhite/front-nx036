import { COOKIES, COOKIE_TABLE } from './legal-pages';

/**
 * La política de cookies entera —texto y tabla— tiene que existir en los ocho idiomas de la plataforma.
 *
 * <p>Estaba solo en español e inglés: el resto caía al español sin avisar y ninguna prueba lo detectaba.
 * Esta compara cada idioma con el español, así que una cookie o una sección nueva que se quede en un
 * solo idioma rompe aquí y no en la pantalla de un comprador alemán.
 */
const IDIOMAS = ['es', 'en', 'pt', 'zh', 'fr', 'de', 'it', 'nl'];

describe('Política de cookies en los ocho idiomas', () => {
  describe.each(IDIOMAS)('%s', (idioma) => {
    it('la tabla lleva las mismas cookies, con los mismos nombres y en el mismo orden que es', () => {
      const filas = COOKIE_TABLE[idioma];
      expect(filas, `falta la tabla en ${idioma}`).toBeDefined();
      // La última fila («Sesión de pago») no es una cookie con nombre técnico sino la etiqueta de lo que
      // ponen Stripe y PayPal: ahí el nombre sí se traduce, y lo que se compara es el titular.
      const tecnicas = (lista: readonly { name: string }[]) => lista.slice(0, -1).map((f) => f.name);
      expect(tecnicas(filas)).toEqual(tecnicas(COOKIE_TABLE['es']));
      expect(filas).toHaveLength(COOKIE_TABLE['es'].length);
      expect(filas.at(-1)?.owner).toBe('Stripe / PayPal');
    });

    it('la tabla no deja ningún campo vacío', () => {
      for (const fila of COOKIE_TABLE[idioma] ?? []) {
        for (const campo of [fila.name, fila.owner, fila.purpose, fila.duration, fila.category]) {
          expect(campo.trim().length).toBeGreaterThan(0);
        }
      }
    });

    it('el texto tiene título, introducción y las mismas secciones que es', () => {
      const texto = COOKIES[idioma];
      expect(texto, `falta el texto en ${idioma}`).toBeDefined();
      expect(texto.title.trim()).not.toBe('');
      expect(texto.intro.trim()).not.toBe('');
      expect(texto.sections).toHaveLength(COOKIES['es'].sections.length);
      for (const seccion of texto.sections) {
        expect(seccion.h.trim()).not.toBe('');
        expect(seccion.p.length).toBeGreaterThan(0);
      }
    });
  });

  it('solo los nombres técnicos coinciden entre idiomas: el resto está traducido', () => {
    for (const idioma of IDIOMAS.filter((i) => i !== 'es' && i !== 'en')) {
      const filas = COOKIE_TABLE[idioma] ?? [];
      const iguales = filas.filter((f, i) => f.purpose === COOKIE_TABLE['es'][i]?.purpose);
      expect(iguales, `finalidades sin traducir en ${idioma}`).toHaveLength(0);
    }
  });
});
