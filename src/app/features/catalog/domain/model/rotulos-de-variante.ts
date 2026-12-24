import { EjeDeVariante, VarianteDeProducto } from './producto';
import { etiquetaDeValor } from './seleccion-de-variante';

/** ¿Lleva ideogramas? Basta con encontrar uno: un valor mixto tampoco se puede leer en español. */
function esChino(valor: string): boolean {
  return /[\u4e00-\u9fff]/.test(valor);
}

/**
 * El diccionario chino → idioma activo, construido con las opciones del producto.
 *
 * <p>Solo entran TRADUCCIONES DE VERDAD. Lo que sigue en ideogramas no lo es, y colarlo aquí anularía el guion
 * de {@link rotuloDeOpcion}: la tabla acabaría enseñando «06965枪色【单扣头+气泡袋】» a quien navega en español.
 */
export function traduccionesDeValores(
  ejes: readonly EjeDeVariante[],
  idioma: string,
): ReadonlyMap<string, string> {
  const mapa = new Map<string, string>();
  for (const eje of ejes) {
    for (const valor of eje.valores) {
      const etiqueta = etiquetaDeValor(valor, idioma);
      if (valor.valorZh && etiqueta && !esChino(etiqueta)) {
        mapa.set(valor.valorZh, etiqueta);
      }
    }
  }
  return mapa;
}

/**
 * El color o la talla de una variante, en el idioma de quien mira.
 *
 * <p>Sin traducción se enseña el valor tal cual vino, que para las tallas y los códigos es lo correcto —«37» no se
 * traduce—. Pero si son IDEOGRAMAS y no se mira en chino, el guion dice «no lo sé» sin fingir: ocurre cuando una
 * variante quedó con un valor que ya no está entre las opciones declaradas del producto.
 */
export function rotuloDeOpcion(
  variante: VarianteDeProducto,
  eje: string,
  traducciones: ReadonlyMap<string, string>,
  idioma: string,
): string {
  const crudo = variante.opciones[eje];
  if (!crudo) {
    return '—';
  }
  return traducciones.get(crudo) ?? (esChino(crudo) && idioma !== 'zh' ? '—' : crudo);
}
