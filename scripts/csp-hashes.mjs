/**
 * Escribe en la configuración de nginx las huellas de los scripts en línea que ha dejado la compilación,
 * en lugar de `'unsafe-inline'` en `script-src`.
 *
 *     node scripts/csp-hashes.mjs <carpeta del HTML> <nginx.conf> <nginx.conf de salida>
 *
 * Lo llama el Dockerfile DESPUÉS de compilar: las huellas dependen de lo que Angular escriba en cada
 * versión, así que no se pueden anotar a mano.
 *
 * Con `CSP_SCRIPTS=unsafe-inline` copia la configuración sin tocarla: es la vuelta atrás.
 *
 * No autoriza «lo que encuentre». Las páginas prerenderizadas llevan dentro datos del catálogo, y
 * firmar a ciegas convertiría un script colado por ahí en un script permitido. Solo valen las dos
 * formas que escribe Angular para repetir los eventos previos a la hidratación; cualquier otro script
 * en línea, cualquier manejador `on…` y cualquier `javascript:` tumban la construcción.
 *
 * Sin dependencias: se ejecuta en la etapa de construcción y tiene que poder leerse entero.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Lo que se sustituye. La configuración del repositorio lo conserva para que funcione sin compilar. */
const DIRECTIVA = "script-src 'self' 'unsafe-inline'";

/** El contrato de eventos de Angular (`withEventReplay`). */
const ID_DEL_CONTRATO = 'ng-event-dispatch-contract';

/** La llamada que arranca la repetición de eventos: solo cambian los nombres de los eventos. */
const ARRANQUE =
  /^window\.__jsaction_bootstrap\(document\.body,"ng",\[("[\w-]+"(,"[\w-]+")*)?\],\[("[\w-]+"(,"[\w-]+")*)?\]\);$/;

/** Tipos que el navegador trata como datos: la política no los mira. */
const TIPOS_DE_DATOS = new Set(['application/json', 'application/ld+json']);

/** nginx no lee un parámetro de más de 4096 bytes: mejor enterarse al construir que al arrancar. */
const LARGO_MAXIMO_DE_LINEA = 4000;

const ENTIDADES = { colon: ':', tab: '\t', newline: '\n', amp: '&' };

/** La huella tal como la calcula el navegador: sobre el texto ya con los saltos normalizados. */
export function huella(contenido) {
  const normalizado = contenido.replace(/\r\n?/g, '\n');
  return `'sha256-${createHash('sha256').update(normalizado, 'utf8').digest('base64')}'`;
}

function descodifica(valor) {
  return valor.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);?/gi, (entera, cuerpo) => {
    if (cuerpo[0] !== '#') {
      return ENTIDADES[cuerpo.toLowerCase()] ?? entera;
    }
    const hexadecimal = cuerpo[1] === 'x' || cuerpo[1] === 'X';
    const punto = parseInt(cuerpo.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10);
    return punto <= 0x10ffff ? String.fromCodePoint(punto) : entera;
  });
}

/** ¿Lleva a ejecutar código? El navegador ignora espacios y caracteres de control dentro del esquema. */
function esJavascript(valor) {
  const limpio = descodifica(valor)
    .replace(/[\u0000-\u0020]/g, '')
    .toLowerCase();
  return limpio.startsWith('javascript:') || /^\d+;url=['"]?javascript:/.test(limpio);
}

/**
 * Recorre el marcado etiqueta a etiqueta. No vale una expresión regular suelta sobre todo el documento:
 * un `>` dentro de un atributo o un `<script>` dentro de un comentario la engañan.
 */
export function analizaHtml(html) {
  const resultado = { scripts: [], manejadores: [], direccionesJavascript: [] };
  const inicio = /<!--|<([a-zA-Z][^\s/>]*)/g;
  const atributo = /[\s/]*(?:(>)|([^\s/>][^\s/>=]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?)/y;
  let hallado;
  while ((hallado = inicio.exec(html)) !== null) {
    if (hallado[0] === '<!--') {
      const fin = html.indexOf('-->', inicio.lastIndex);
      inicio.lastIndex = fin === -1 ? html.length : fin + 3;
      continue;
    }
    const etiqueta = hallado[1].toLowerCase();
    const atributos = new Map();
    atributo.lastIndex = inicio.lastIndex;
    let trozo;
    while ((trozo = atributo.exec(html)) !== null && !trozo[1]) {
      const nombre = trozo[2].toLowerCase();
      const valor = trozo[3] ?? trozo[4] ?? trozo[5] ?? '';
      atributos.set(nombre, valor);
      if (/^on[a-z]+$/.test(nombre)) {
        resultado.manejadores.push(`<${etiqueta} ${nombre}>`);
      }
      if (esJavascript(valor)) {
        resultado.direccionesJavascript.push(`<${etiqueta} ${nombre}>`);
      }
      inicio.lastIndex = atributo.lastIndex;
    }
    if (trozo) {
      inicio.lastIndex = atributo.lastIndex;
    }
    // Dentro de estas etiquetas no hay marcado, solo texto, hasta su cierre.
    if (['script', 'style', 'textarea', 'title'].includes(etiqueta)) {
      const cierre = new RegExp(`</${etiqueta}(?=[\\s/>])`, 'gi');
      cierre.lastIndex = inicio.lastIndex;
      const fin = cierre.exec(html);
      const contenido = html.slice(inicio.lastIndex, fin ? fin.index : html.length);
      const tipo = (atributos.get('type') ?? '').trim().toLowerCase();
      if (etiqueta === 'script' && !atributos.has('src') && !TIPOS_DE_DATOS.has(tipo)) {
        resultado.scripts.push({ id: atributos.get('id') ?? '', tipo, contenido });
      }
      inicio.lastIndex = fin ? fin.index : html.length;
    }
  }
  return resultado;
}

/** Las huellas de todas las páginas, o una excepción que dice qué página no cumple. */
function huellasDe(paginas) {
  const huellas = new Set();
  const contratos = new Set();
  const fallos = [];
  for (const { fichero, html } of paginas) {
    const { scripts, manejadores, direccionesJavascript } = analizaHtml(html);
    manejadores.forEach((m) => fallos.push(`${fichero}: manejador en línea ${m}`));
    direccionesJavascript.forEach((d) => fallos.push(`${fichero}: dirección javascript: en ${d}`));
    for (const { id, tipo, contenido } of scripts) {
      const esEjecutableCorriente = tipo === '' || tipo === 'text/javascript';
      if (esEjecutableCorriente && id === ID_DEL_CONTRATO) {
        contratos.add(contenido);
        if (contratos.size > 1) {
          fallos.push(`${fichero}: un segundo contrato de eventos distinto del de las demás páginas`);
        }
      } else if (!(esEjecutableCorriente && ARRANQUE.test(contenido))) {
        fallos.push(`${fichero}: script en línea no contemplado: ${contenido.slice(0, 80)}`);
        continue;
      }
      huellas.add(huella(contenido));
    }
  }
  if (fallos.length > 0) {
    throw new Error(`La política de contenido no puede autorizar estas páginas:\n${fallos.join('\n')}`);
  }
  if (huellas.size === 0) {
    throw new Error('No se ha encontrado ningún script en línea: ¿es la carpeta de la compilación?');
  }
  return [...huellas].sort();
}

/**
 * @param paginas   `{ fichero, html }` de cada documento que sirve nginx.
 * @param pasarela  el texto de `nginx.conf`.
 * @param modo      `hashes` (por defecto) o `unsafe-inline` para volver atrás.
 */
export function generaConfiguracion(paginas, pasarela, modo = 'hashes') {
  if (modo !== 'hashes' && modo !== 'unsafe-inline') {
    throw new Error(`CSP_SCRIPTS tiene que ser «hashes» o «unsafe-inline», no «${modo}»`);
  }
  // Las comprobaciones se hacen también en la vuelta atrás: que una página traiga un script ajeno no
  // deja de ser un problema porque la política lo vaya a consentir.
  const huellas = huellasDe(paginas);
  if (modo === 'unsafe-inline') {
    return pasarela;
  }
  if (!pasarela.includes(DIRECTIVA)) {
    throw new Error(`La configuración de nginx no contiene «${DIRECTIVA}»: no hay dónde poner las huellas`);
  }
  const salida = pasarela.replaceAll(DIRECTIVA, `script-src 'self' ${huellas.join(' ')}`);
  if (/script-src[^;"]*'unsafe-inline'/.test(salida.replace(/^\s*#.*$/gm, ''))) {
    throw new Error("Queda un script-src con 'unsafe-inline' escrito de otra forma en nginx");
  }
  if (salida.split('\n').some((linea) => !linea.trim().startsWith('#') && linea.length > LARGO_MAXIMO_DE_LINEA)) {
    throw new Error('La política no cabe en una línea de nginx: hay demasiadas huellas distintas');
  }
  return salida;
}

function paginasDe(carpeta) {
  return readdirSync(carpeta, { recursive: true })
    .filter((nombre) => nombre.endsWith('.html'))
    .sort()
    .map((fichero) => ({ fichero, html: readFileSync(join(carpeta, fichero), 'utf8') }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [carpeta, entrada, salida] = process.argv.slice(2);
  if (!carpeta || !entrada || !salida) {
    console.error('Uso: node scripts/csp-hashes.mjs <carpeta del HTML> <nginx.conf> <salida>');
    process.exit(2);
  }
  const modo = process.env.CSP_SCRIPTS || 'hashes';
  const paginas = paginasDe(carpeta);
  try {
    writeFileSync(salida, generaConfiguracion(paginas, readFileSync(entrada, 'utf8'), modo));
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exit(1);
  }
  console.log(`CSP de scripts en modo «${modo}» a partir de ${paginas.length} páginas → ${salida}`);
}
