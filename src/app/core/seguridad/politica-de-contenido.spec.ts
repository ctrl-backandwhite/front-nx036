import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Lo que la política de seguridad (CSP) deja cargar al navegador.
 *
 * <p>Se vigila aquí porque su fallo es MUDO: lo que no está en la lista no da error en pantalla, solo no
 * aparece. Del 23-oct al 11-dic-2026 faltó `media-src`, el navegador cayó en `default-src 'self'` y todos
 * los vídeos de las fichas se vieron en negro, estando copiados y bien servidos.
 */
describe('La política de contenido de nginx', () => {
  const raiz = join(__dirname, '..', '..', '..', '..');
  const nginx = readFileSync(join(raiz, 'nginx.conf'), 'utf8');
  const politica = /map \$host \$politica_de_contenido \{\s*default "([^"]+)";/.exec(nginx)?.[1] ?? '';

  function directiva(nombre: string): string[] {
    const suya = politica.split(';').map((d) => d.trim().split(/\s+/)).find(([n]) => n === nombre);
    return suya?.slice(1) ?? [];
  }

  /** Tres copias a mano son tres políticas distintas en cuanto se corrige una. */
  it('se define una sola vez y todos los sitios la usan', () => {
    expect(politica).toContain("default-src 'self'");
    const usos = [...nginx.matchAll(/add_header Content-Security-Policy\s+(\S+)/g)].map((m) => m[1]);
    expect(usos).toEqual([
      '$politica_de_contenido',
      '$politica_de_contenido',
      '$politica_de_contenido',
    ]);
  });

  it('deja reproducir los vídeos de nuestro almacén', () => {
    expect(directiva('media-src')).toContain('https://*.nx036.com');
  });

  /** Si se abriera a cualquier sitio, el navegador de quien compra le pediría el vídeo al proveedor. */
  it('no deja pedir vídeos a nadie más', () => {
    expect(directiva('media-src')).toEqual(["'self'", 'https://*.nx036.com']);
  });

  it('mantiene cerrado lo que contiene un ataque', () => {
    expect(directiva('object-src')).toEqual(["'none'"]);
    expect(directiva('frame-ancestors')).toEqual(["'none'"]);
    expect(directiva('script-src')).toEqual(["'self'", "'unsafe-inline'", 'https://js.stripe.com']);
  });
});
