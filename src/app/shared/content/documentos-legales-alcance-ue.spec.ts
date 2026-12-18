import { ACCOUNT_DELETION, COOKIES, LEGAL_NOTICE, PRIVACY, TERMS, WITHDRAWAL } from './legal-pages';
import type { DocContent } from './site-pages';

/**
 * Los documentos legales valen para TODA la Unión Europea, no solo para España. Quien vende es una LLC de
 * Wyoming que sirve a consumidores de los veintisiete países, de modo que ningún texto puede presentar la
 * ley española (ni su autoridad de datos, ni su ley de comercio electrónico) como la que rige en general.
 * España solo puede aparecer como EJEMPLO de un país que amplía la garantía.
 *
 * <p>Tampoco se cita la plataforma europea de resolución de litigios en línea (ODR): el Reglamento
 * 524/2013 se derogó con efectos de julio de 2025.
 */
const IDIOMAS = ['es', 'en', 'pt', 'zh', 'fr', 'de', 'it', 'nl'];
const DOCUMENTOS: Record<string, Record<string, DocContent>> = {
  términos: TERMS,
  privacidad: PRIVACY,
  cookies: COOKIES,
  'aviso legal': LEGAL_NOTICE,
  desistimiento: WITHDRAWAL,
  'borrado de cuenta': ACCOUNT_DELETION,
};

const textoDe = (d: DocContent): string => [d.title, d.intro, ...d.sections.flatMap((s) => [s.h, ...s.p])].join('\n');
const parrafos = (d: DocContent): string[] => d.sections.flatMap((s) => s.p);

// Lo que presenta el derecho de un país concreto como el aplicable, por idioma.
const SOLO_ESPANA: Record<string, RegExp> = {
  es: /ley(es)? española|legislación española|normativa española|Agencia Española/i,
  en: /Spanish (law|legislation|Data Protection)/i,
  pt: /lei espanhola|legislação espanhola|Agência Espanhola/i,
  zh: /西班牙(法律|法|数据保护|的)/,
  fr: /droit espagnol|loi espagnole|Agence espagnole/i,
  de: /spanisch(em|en|es|e)? (Recht|Datenschutzbehörde|Gesetz)|nach spanischem/i,
  it: /legge spagnola|Agenzia spagnola|diritto spagnolo/i,
  nl: /Spaanse? (recht|wet|gegevensbescherming)|naar Spaans|Spaanse/i,
};
const SIEMPRE_PROHIBIDO = /AEPD|aepd\.es|LSSI|Zaragoza|CNIL|\bODR\b|plataforma de resolución de litigios en línea/i;

describe.each(Object.entries(DOCUMENTOS))('alcance UE · %s', (_n, doc) => {
  it.each(IDIOMAS)('%s: mismas secciones y párrafos que es, sin textos vacíos', (l) => {
    const d = doc[l];
    expect(d, `falta ${l}`).toBeDefined();
    expect(d.sections).toHaveLength(doc['es'].sections.length);
    d.sections.forEach((s, i) => expect(s.p, `sección ${i}`).toHaveLength(doc['es'].sections[i].p.length));
  });

  it.each(IDIOMAS)('%s: no presenta la legislación española como la que rige en general', (l) => {
    const t = textoDe(doc[l]);
    expect(t).not.toMatch(SOLO_ESPANA[l]);
    expect(t).not.toMatch(SIEMPRE_PROHIBIDO);
  });

  it.each(IDIOMAS)('%s: el país del domicilio va en el idioma del texto', (l) => {
    const t = textoDe(doc[l]);
    if (l !== 'es' && l !== 'pt') expect(t).not.toContain('Estados Unidos');
  });
});

describe('garantía legal: la regla es la de la UE (Directiva 2019/771), no la española', () => {
  it.each(IDIOMAS)('términos en %s cita la directiva y fija el mínimo en dos años', (l) => {
    const p = parrafos(TERMS[l]).find((x) => x.includes('2019/771'));
    expect(p, `sin garantía UE en ${l}`).toBeDefined();
    const dos = p!.search(/\(2\)|（2）/);
    expect(dos, `el mínimo de dos años en ${l}`).toBeGreaterThan(-1);
    const tres = p!.search(/\(3\)|（3）/);
    if (tres > -1) expect(dos).toBeLessThan(tres); // España solo como ejemplo, después del mínimo
  });

  it.each(IDIOMAS)('desistimiento en %s cita 2011/83 y 2019/771', (l) => {
    const t = textoDe(WITHDRAWAL[l]);
    expect(t).toContain('2011/83');
    expect(t).toContain('2019/771');
  });
});

describe('ley aplicable y fuero: Roma I y Bruselas I bis para quien compra desde la UE', () => {
  it.each(IDIOMAS)('términos en %s: Wyoming, Roma I art. 6 y Bruselas I bis', (l) => {
    const t = textoDe(TERMS[l]);
    expect(t).toContain('Wyoming');
    expect(t).toContain('593/2008');
    expect(t).toContain('1215/2012');
  });

  it.each(IDIOMAS)('aviso legal en %s: Wyoming y Roma I', (l) => {
    const t = textoDe(LEGAL_NOTICE[l]);
    expect(t).toContain('Wyoming');
    expect(t).toContain('593/2008');
  });
});

describe('protección de datos: cualquier autoridad de la UE, no solo la española', () => {
  it.each(IDIOMAS)('privacidad en %s remite a la lista del CEPD y no fija una edad nacional', (l) => {
    const t = textoDe(PRIVACY[l]);
    expect(t).toContain('edpb.europa.eu');
    expect(t).not.toMatch(/\b14\b/);
  });
});

describe('revisión lingüística por idioma', () => {
  const todo = (l: string) =>
    Object.values(DOCUMENTOS)
      .map((d) => textoDe(d[l]))
      .join('\n');

  it('de: trato de «du» en todo el texto y un único nombre para el transportista', () => {
    const t = todo('de');
    expect(t).not.toMatch(/\b(Ihr|Ihre|Ihren|Ihrem|Ihres|Ihnen)\b/);
    expect(t).not.toMatch(/Transporteur|Frachtführer/);
    expect(t).not.toContain('vom Vertrag zurückzutreten');
    expect(t).not.toContain('Erstattung verweigern');
  });

  it('nl: trato de «je» y nombres correctos', () => {
    const t = todo('nl');
    expect(t).not.toMatch(/\b(u|uw)\b/);
    expect(t).not.toContain('Consumenten Centra');
    expect(t).not.toContain('geen enkele economische');
  });

  it('pt: trato de «você» y «os cookies» en masculino', () => {
    const t = todo('pt');
    expect(t).not.toMatch(/\b(teu|tua|teus|tuas|exerceres|recusas)\b/);
    expect(t).not.toMatch(/\b(as|das|nas|essas) cookies?\b/i);
    expect(t).not.toMatch(/(?<!cookie )\ba cookie\b/i);
    expect(t).not.toMatch(/(?<![.@\w-])email\b/);
  });

  it('fr: apóstrofos tipográficos, «signalez-le-nous» y sociedad con «siège»', () => {
    const t = todo('fr');
    expect(t).not.toMatch(/\w'\w/);
    expect(t).not.toContain('signalez-le nous');
    expect(t).not.toContain('domicilié');
    expect(t).not.toContain('n° fiscal');
  });

  it('it: apóstrofos tipográficos y «Unione europea» en minúscula', () => {
    const t = todo('it');
    expect(t).not.toMatch(/\w'\w/);
    expect(t).not.toContain('Unione Europea');
    expect(t).not.toContain('come tali nei suoi');
  });

  it('zh: puntuación de ancho completo junto a los caracteres chinos y un único término para el transportista', () => {
    const t = todo('zh');
    expect(t).not.toMatch(/[一-鿿][,:;()]|[,:;()][一-鿿]/);
    expect(t).not.toContain('承运商');
    expect(t).not.toContain('退货权');
  });

  it('es: «solo» sin tilde', () => {
    expect(todo('es')).not.toMatch(/\bsólo\b/i);
  });
});
