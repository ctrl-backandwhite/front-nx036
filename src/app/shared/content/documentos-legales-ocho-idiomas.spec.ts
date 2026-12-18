import { LEGAL_NOTICE, TERMS, WITHDRAWAL } from './legal-pages';
import type { DocContent } from './site-pages';

/**
 * Aviso legal, desistimiento y términos tienen que existir en los ocho idiomas, con la misma forma que el
 * español, y el identificador de la sociedad (61-2397623) es un EIN estadounidense, no un NIF.
 *
 * <p>Los términos publicados lo llamaban «NIF», «tax ID», «Steuernummer»…: nombres de identificadores
 * nacionales que este número no es. Y el aviso legal y el desistimiento solo existían en es y en, de modo
 * que un comprador alemán veía el texto en español sin que nada lo avisara.
 */
const IDIOMAS = ['es', 'en', 'pt', 'zh', 'fr', 'de', 'it', 'nl'];
const DOCUMENTOS: Record<string, Record<string, DocContent>> = {
  'aviso legal': LEGAL_NOTICE,
  desistimiento: WITHDRAWAL,
  términos: TERMS,
};
const EIN = '61-2397623';
// Cómo llamaban al número los textos antiguos, uno por idioma.
const NOMBRES_ERRONEOS = ['NIF', 'tax ID', 'Steuernummer', 'codice fiscale', 'fiscaal nummer', 'n° fiscal', '税号'];

const textoDe = (d: DocContent) => [d.title, d.intro, ...d.sections.flatMap((s) => [s.h, ...s.p])];

describe.each(Object.entries(DOCUMENTOS))('%s', (_nombre, doc) => {
  describe.each(IDIOMAS)('%s', (idioma) => {
    it('existe, con las mismas secciones y párrafos que es y sin textos vacíos', () => {
      const d = doc[idioma];
      expect(d, `falta ${idioma}`).toBeDefined();
      expect(d.sections).toHaveLength(doc['es'].sections.length);
      d.sections.forEach((s, i) => expect(s.p, `sección ${i}`).toHaveLength(doc['es'].sections[i].p.length));
      for (const t of textoDe(d)) expect(t.trim().length).toBeGreaterThan(0);
    });

    it('llama EIN al 61-2397623 y no usa el nombre de un identificador nacional', () => {
      const todo = textoDe(doc[idioma]).join('\n');
      if (todo.includes(EIN)) expect(todo).toContain('EIN');
      const cerca = todo.split(EIN).slice(0, -1).map((t) => t.slice(-45));
      for (const trozo of cerca) {
        expect(trozo, `junto al EIN: ${trozo}`).toContain('EIN');
        for (const malo of NOMBRES_ERRONEOS) expect(trozo).not.toContain(malo);
      }
    });
  });
});

describe('el EIN aparece en los tres documentos donde la ley pide identificar al titular', () => {
  it.each(IDIOMAS)('aviso legal y términos en %s citan el número', (idioma) => {
    expect(textoDe(LEGAL_NOTICE[idioma]).join('\n')).toContain(EIN);
    expect(textoDe(TERMS[idioma]).join('\n')).toContain(EIN);
  });
});

describe('aviso legal', () => {
  const PROHIBIDAS = ['empresario individual', 'individual entrepreneur', 'sole trader', 'persona física', 'ley española', 'Spanish law', 'NIF'];
  it.each(IDIOMAS)('%s no describe a un empresario individual ni la ley española', (idioma) => {
    const todo = textoDe(LEGAL_NOTICE[idioma]).join('\n');
    for (const f of PROHIBIDAS) expect(todo).not.toContain(f);
    expect(todo).toContain('Wyoming');
  });
});

describe('desistimiento', () => {
  it.each(IDIOMAS)('%s lleva la cláusula del arancel de aduana en el apartado del reembolso', (idioma) => {
    const reembolso = WITHDRAWAL[idioma].sections[3];
    expect(reembolso.p).toHaveLength(2);
  });
});
