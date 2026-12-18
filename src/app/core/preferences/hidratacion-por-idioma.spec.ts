import { describe, expect, it } from 'vitest';
import { hidrataElPrerender, idiomaAlArrancar } from './hidratacion-por-idioma';

/**
 * El HTML prerenderizado está SIEMPRE en español. Hidratarlo con otro idioma deja en español todo lo que
 * Angular no revisa al arrancar (los bloques `@defer (hydrate on …)` sin disparar) y reaprovecha datos
 * pedidos en español. Por eso solo se hidrata cuando el idioma del cliente es el del prerender.
 */
describe('idiomaAlArrancar: el idioma con el que arranca el cliente', () => {
  it('manda la cookie', () => {
    expect(idiomaAlArrancar('nx036-locale=de; nx036-currency=EUR', ['es-ES'])).toBe('de');
  });

  it('sin cookie, el del navegador con diccionario', () => {
    expect(idiomaAlArrancar('', ['fr-CH', 'en'])).toBe('fr');
  });

  it('sin cookie ni idioma conocido, español', () => {
    expect(idiomaAlArrancar('', ['ja'])).toBe('es');
  });

  it('una cookie con basura vale español, no el del navegador: lo mismo que hace PreferenciasService', () => {
    expect(idiomaAlArrancar('nx036-locale=%3Cscript%3E', ['de'])).toBe('es');
  });
});

describe('hidrataElPrerender', () => {
  it('en el servidor (sin ventana) siempre: ahí se genera el HTML que se hidrata', () => {
    expect(hidrataElPrerender({ hayVentana: false, cookie: 'nx036-locale=de', idiomas: ['de'] })).toBe(true);
  });

  it('en español hidrata: no se pierde nada del prerender', () => {
    expect(hidrataElPrerender({ hayVentana: true, cookie: 'nx036-locale=es', idiomas: ['de'] })).toBe(true);
    expect(hidrataElPrerender({ hayVentana: true, cookie: '', idiomas: ['es-ES'] })).toBe(true);
  });

  it.each(['en', 'pt', 'zh', 'fr', 'de', 'it', 'nl'])('con %s NO hidrata: se pinta en el cliente', (idioma) => {
    expect(hidrataElPrerender({ hayVentana: true, cookie: `nx036-locale=${idioma}`, idiomas: ['es'] })).toBe(false);
  });
});
