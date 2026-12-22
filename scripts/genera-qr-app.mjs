/**
 * Genera los QR de la app de Android como SVG estáticos en `public/app/`.
 *
 * Las direcciones salen de los `environment` (una sola fuente): la de pruebas, del de PRE —local y DES
 * tienen que coincidir con él—, y la definitiva, del de PRO.
 *
 *   npm run genera:qr                              escribe los dos SVG
 *   node scripts/genera-qr-app.mjs --comprueba     falla si los SVG no corresponden a las direcciones
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

/** La `url` y el `qr` del bloque `appAndroid` de un fichero de entorno. */
function appAndroidDe(entorno) {
  const texto = readFileSync(join(RAIZ, 'src/environments', `${entorno}.ts`), 'utf8');
  const bloque = texto.match(/appAndroid:\s*\{([^}]*)\}/)?.[1];
  const url = bloque?.match(/url:\s*'([^']+)'/)?.[1];
  const qr = bloque?.match(/qr:\s*'([^']+)'/)?.[1];
  if (!url || !qr) {
    throw new Error(`${entorno}.ts no declara appAndroid con url y qr`);
  }
  return { url, qr };
}

const pruebas = appAndroidDe('environment.pre');
for (const entorno of ['environment', 'environment.des']) {
  const otro = appAndroidDe(entorno);
  if (otro.url !== pruebas.url || otro.qr !== pruebas.qr) {
    throw new Error(`${entorno}.ts y environment.pre.ts no anuncian la misma app de pruebas`);
  }
}

const comprueba = process.argv.includes('--comprueba');

for (const { url, qr } of [pruebas, appAndroidDe('environment.pro')]) {
  // Negro sobre blanco y con margen propio: se tiene que leer igual en el tema oscuro.
  const svg = await QRCode.toString(url, {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: 4,
    color: { dark: '#000000', light: '#ffffff' },
  });
  const destino = join(RAIZ, 'public', qr);
  if (comprueba) {
    if (readFileSync(destino, 'utf8') !== svg) {
      throw new Error(`public${qr} está desfasado: ejecuta npm run genera:qr`);
    }
  } else {
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, svg);
  }
  console.log(`public${qr} -> ${url}`);
}
