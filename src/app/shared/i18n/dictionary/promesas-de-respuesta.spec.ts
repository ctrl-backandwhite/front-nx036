// El italiano entra como `italiano`: `import it from './it'` tapa la función `it` de las pruebas.
import de from './de';
import en from './en';
import es from './es';
import fr from './fr';
import italiano from './it';
import nl from './nl';
import pt from './pt';
import zh from './zh';

const TODOS: Record<string, Record<string, string>> = {
  es,
  en,
  pt,
  fr,
  it: italiano,
  de,
  nl,
  zh,
};

/**
 * Lo que se promete sobre el tiempo de respuesta, en los ocho idiomas (19-dic-2026, decisión del
 * titular): «solemos responder lo antes posible», sin plazo en horas.
 */
describe('las promesas de respuesta', () => {
  for (const [idioma, diccionario] of Object.entries(TODOS)) {
    it(`${idioma}: el contacto no promete un plazo de 24–48 horas`, () => {
      for (const clave of ['contact.info', 'seo.contact.desc']) {
        expect(diccionario[clave], `${idioma} ${clave}`).toBeTruthy();
        expect(diccionario[clave], `${idioma} ${clave}`).not.toMatch(/24\s*[–-]\s*48/);
      }
    });

    /**
     * El aviso del chat cuando el asistente no contesta se contradecía: «Escríbenos y te atendemos»,
     * dicho a quien ya está escribiendo en ese chat. Ahora remite al FORMULARIO de contacto.
     */
    it(`${idioma}: los avisos del chat remiten al formulario de contacto`, () => {
      for (const clave of ['chat.unavailable', 'chat.quota']) {
        expect(diccionario[clave], `${idioma} ${clave}`).toMatch(
          /formulario de contacto|contact form|formulário de contacto|formulaire de contact|Kontaktformular|modulo di contatto|contactformulier|联系表单/,
        );
      }
    });
  }
});
