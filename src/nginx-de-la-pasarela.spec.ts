import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const PASARELA = readFileSync(resolve(process.cwd(), 'nginx.conf'), 'utf8').replace(/^\s*#.*$/gm, '');

/** Cada `location` con su cuerpo. Todos están sangrados a cuatro espacios y se cierran igual. */
const BLOQUES = [...PASARELA.matchAll(/^ {4}location (.+) \{\n([\s\S]*?)^ {4}\}/gm)].map(
  ([, ruta, cuerpo]) => ({ ruta: ruta.trim(), cuerpo }),
);

const bloque = (ruta: string) => BLOQUES.find((b) => b.ruta === ruta)?.cuerpo ?? '';

describe('la pasarela nginx del escaparate', () => {
  /** `add_header` no se hereda en un `location` que declare el suyo: ahí hay que repetirlas todas. */
  it('repite las cabeceras de seguridad en cada location que declara las suyas', () => {
    // `/api/` queda fuera: sus cabeceras las manda el backend y aquí se duplicarían.
    const conCabecerasPropias = BLOQUES.filter((b) => b.cuerpo.includes('add_header') && b.ruta !== '/api/');

    expect(conCabecerasPropias.length).toBeGreaterThanOrEqual(5);
    for (const { ruta, cuerpo } of conCabecerasPropias) {
      for (const cabecera of [
        'X-Frame-Options',
        'X-Content-Type-Options',
        'Referrer-Policy',
        'Permissions-Policy',
        'Strict-Transport-Security',
      ]) {
        expect(cuerpo, `${cabecera} en ${ruta}`).toContain(`add_header ${cabecera} `);
      }
    }
  });

  it('pide la ficha para compartir sin la sesión ni las preferencias de quien visita', () => {
    const subpeticion = bloque('/_ficha_para_compartir/');

    for (const cabecera of ['Cookie', 'Authorization', 'Accept-Language', 'X-Currency', 'CF-IPCountry']) {
      expect(subpeticion).toContain(`proxy_set_header ${cabecera} "";`);
    }
  });

  it('no deja pasar al backend las cabeceras de reenvío que escriba quien visita', () => {
    for (const { ruta, cuerpo } of BLOQUES.filter((b) => b.cuerpo.includes('proxy_pass'))) {
      expect(cuerpo, ruta).toContain('proxy_set_header Forwarded "";');
      expect(cuerpo, ruta).toContain('proxy_set_header X-Forwarded-Prefix "";');
    }
  });

  it('no guarda en caché ninguna respuesta del backend', () => {
    expect(PASARELA).not.toMatch(/\bproxy_cache(?!_bypass)\b/);
  });

  /** 213 de 220 trozos salían sin caché larga porque la regla solo admitía huellas en mayúsculas. */
  it('guarda un año todo fichero con huella, y ninguno que solo lo parezca', () => {
    const regla = BLOQUES.find((b) => b.ruta.includes('chunk-'));
    const patron = new RegExp(regla!.ruta.replace(/^~ "|"$/g, ''));

    for (const fichero of ['/chunk-CqBbt30F.js', '/chunk-a_b-c0Z9.js', '/main-ABCD1234.js', '/media/letra-ABCD1234.woff2']) {
      expect(patron.test(fichero), fichero).toBe(true);
    }
    for (const fichero of ['/email-tracking.js', '/media/chunk-CqBbt30F.js', '/chunk-corto.js', '/index.html']) {
      expect(patron.test(fichero), fichero).toBe(false);
    }
    // Uno que ya no existe no puede quedarse un año en el borde: la tabla solo da caché larga al 200.
    expect(regla!.cuerpo).toMatch(/add_header Cache-Control \$\w+/);
    expect(PASARELA).toMatch(/default "no-store";/);
  });
});
