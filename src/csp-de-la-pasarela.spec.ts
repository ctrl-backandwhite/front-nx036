import { createHash } from 'node:crypto';
import {
  analizaHtml,
  generaConfiguracion,
  huella,
} from '../scripts/csp-hashes.mjs';

const CONTRATO = '(()=>{window.__contrato=1})();';
const ARRANQUE = 'window.__jsaction_bootstrap(document.body,"ng",["click","submit"],[]);';
const PASARELA = `map $host $politica { default "default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com; style-src 'self' 'unsafe-inline'"; }`;

const sha = (texto: string) => `'sha256-${createHash('sha256').update(texto, 'utf8').digest('base64')}'`;

const pagina = (cuerpo: string) => `<!doctype html><html><head><title>x</title></head><body>${cuerpo}</body></html>`;

const paginaDeAngular = pagina(
  `<script type="text/javascript" id="ng-event-dispatch-contract">${CONTRATO}</script>` +
    `<script>${ARRANQUE}</script>` +
    `<script id="ng-state" type="application/json">{"a":"<b onclick=1> javascript:"}</script>` +
    `<script src="main-AAAAAAAA.js" type="module"></script>`,
);

const genera = (paginas: string[], modo?: string) =>
  generaConfiguracion(
    paginas.map((html, i) => ({ fichero: `p${i}.html`, html })),
    PASARELA,
    modo,
  );

describe('huellas de los scripts en línea para la política de contenido', () => {
  it('sustituye unsafe-inline de script-src por las huellas y deja style-src como está', () => {
    const salida = genera([paginaDeAngular, paginaDeAngular]);

    expect(salida).toContain(
      `script-src 'self' ${[sha(ARRANQUE), sha(CONTRATO)].sort().join(' ')} https://js.stripe.com;`,
    );
    expect(salida).toContain("style-src 'self' 'unsafe-inline'");
    expect(salida).not.toContain('unsafe-hashes');
  });

  it('calcula la huella como el navegador, con los saltos de línea normalizados', () => {
    expect(huella('a\r\nb')).toBe(sha('a\nb'));
  });

  it('no cuenta los datos en JSON ni los scripts con dirección propia', () => {
    expect(analizaHtml(paginaDeAngular).scripts).toHaveLength(2);
  });

  it('cambia todas las políticas que encuentra, no solo la primera', () => {
    const salida = generaConfiguracion([{ fichero: 'a.html', html: paginaDeAngular }], `${PASARELA}\n${PASARELA}`);

    expect(salida).not.toContain("script-src 'self' 'unsafe-inline'");
  });

  it.each([
    ['un script en línea que no conoce', '<script>alert(1)</script>'],
    ['un script que imita al arranque y lleva algo detrás', `<script>${ARRANQUE}alert(1)</script>`],
    ['un mapa de importación', '<script type="importmap">{}</script>'],
    ['un manejador en un atributo', '<img src="x" onerror="alert(1)">'],
    ['un manejador tras un atributo con el signo mayor', '<a title="a>b" onclick=x()>y</a>'],
    ['una dirección javascript:', '<a href="javascript:alert(1)">y</a>'],
    ['una dirección javascript: escondida con entidades', '<a href=" JAVA&#x09;script&colon;alert(1)">y</a>'],
  ])('hace fallar la construcción ante %s', (_, veneno) => {
    expect(() => genera([paginaDeAngular, pagina(veneno)])).toThrow(/p1\.html/);
  });

  it('hace fallar la construcción si aparecen dos contratos de eventos distintos', () => {
    const otro = pagina('<script type="text/javascript" id="ng-event-dispatch-contract">robo()</script>');

    expect(() => genera([paginaDeAngular, otro])).toThrow(/contrato/);
  });

  it('ignora lo que está dentro de un comentario', () => {
    expect(() => genera([paginaDeAngular, pagina('<!-- <script>alert(1)</script> -->')])).not.toThrow();
  });

  it('hace fallar la construcción si no hay ningún script que autorizar', () => {
    expect(() => genera([pagina('')])).toThrow(/ningún/);
  });

  it('hace fallar la construcción si la pasarela no tiene la política que se espera', () => {
    expect(() => generaConfiguracion([{ fichero: 'a.html', html: paginaDeAngular }], 'server {}')).toThrow(
      /script-src/,
    );
  });

  it('en modo de vuelta atrás deja la pasarela tal como está', () => {
    expect(genera([paginaDeAngular], 'unsafe-inline')).toBe(PASARELA);
  });

  it('rechaza un modo que no existe en vez de elegir por su cuenta', () => {
    expect(() => genera([paginaDeAngular], 'hash')).toThrow(/CSP_SCRIPTS/);
  });
});
