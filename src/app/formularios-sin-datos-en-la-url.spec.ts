import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Un `<form>` sin `method` se envía por GET: si el navegador lo envía antes de que Angular lo atienda, lo escrito —también
 * una contraseña— acaba en la dirección, en el historial y en el registro del servidor. Con `method="post"` no.
 */
describe('Ningún formulario puede llevar sus datos a la dirección', () => {
  function ficheros(dir: string): string[] {
    return readdirSync(dir).flatMap((n) => {
      const p = join(dir, n);
      if (statSync(p).isDirectory()) return ficheros(p);
      return p.endsWith('.ts') && !p.endsWith('.spec.ts') ? [p] : [];
    });
  }

  /** Sin comentarios: varios explican con palabras lo que hace un `<form>`. */
  const sinComentarios = (t: string) => t.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '');
  const formularios = ficheros(join(process.cwd(), 'src/app')).flatMap((ruta) =>
    [...sinComentarios(readFileSync(ruta, 'utf8')).matchAll(/<form\b[^>]*>/g)].map((m) => ({ ruta, etiqueta: m[0] })),
  );

  it('todos llevan method="post"', () => {
    expect(formularios.length).toBeGreaterThan(20);
    expect(formularios.filter((f) => !f.etiqueta.includes('method="post"'))).toEqual([]);
  });
});
