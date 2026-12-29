import { LineaDeCarrito, ReferenciaDeLinea, esLaMismaLinea } from './linea-de-carrito';

/**
 * El PEDIDO MÍNIMO (MOQ) del proveedor, aplicado a la cesta.
 *
 * <p>La regla, que costó incidencias reales: el mínimo se cumple con la SUMA de todas las variantes del
 * mismo producto —tres tallas M y dos L cumplen un mínimo de cinco—, así que el control es por PRODUCTO
 * y NUNCA línea a línea. Contarlo por línea bloquea compras que el proveedor sirve sin problema; no
 * controlarlo deja llegar al pago —y cobrar— un pedido que el proveedor no acepta.
 *
 * <p>Vive en el dominio porque estaba copiado en tres pantallas del front anterior (la cesta, el cajón y
 * el pago) y las tres tenían que decidir igual. Aquí se decide una vez y las tres preguntan.
 */

/** Unidades de ESE producto en la cesta, sumando todas sus variantes. */
/** Las unidades de un producto repartidas por variante. Una línea sin variante no tiene a quién apuntarse. */
export function unidadesPorVariante(
  lista: readonly LineaDeCarrito[],
  productId: string,
): Readonly<Record<string, number>> {
  const suma: Record<string, number> = {};
  for (const { variantId, cantidad } of lista.filter((linea) => linea.productId === productId)) {
    if (variantId) {
      suma[variantId] = (suma[variantId] ?? 0) + cantidad;
    }
  }
  return suma;
}

export function unidadesDelProducto(lista: readonly LineaDeCarrito[], productId: string): number {
  return lista
    .filter((linea) => linea.productId === productId)
    .reduce((suma, linea) => suma + linea.cantidad, 0);
}

/** El mínimo del producto. Nunca menos de uno: un mínimo de cero no significa nada. */
export function minimoDelProducto(lista: readonly LineaDeCarrito[], productId: string): number {
  const linea = lista.find((l) => l.productId === productId);
  return Math.max(1, linea?.pedidoMinimo ?? 1);
}

/** Qué se puede hacer con la línea, y por qué no cuando no se puede. */
export type Veredicto =
  /** Adelante. */
  | { readonly permitido: true }
  /**
   * Dejaría el producto por debajo de su mínimo sin llegar a cero. `minimo` es el número que hay que
   * decirle a quien compra, y `salida` indica si se le puede ofrecer hacerlo con el producto entero.
   */
  | { readonly permitido: false; readonly minimo: number; readonly hayProductoEntero: boolean };

const ADELANTE: Veredicto = { permitido: true };

/**
 * ¿Se puede bajar una unidad de esta línea?
 *
 * <p>Llegar a cero SIEMPRE vale —quitarlo del todo es un carrito válido—; lo que no vale es quedarse
 * entre uno y el mínimo, que es un pedido que el proveedor no sirve.
 */
export function puedeBajarUnaUnidad(
  lista: readonly LineaDeCarrito[],
  referencia: ReferenciaDeLinea,
): Veredicto {
  const minimo = minimoDelProducto(lista, referencia.productId);
  const restantes = unidadesDelProducto(lista, referencia.productId) - 1;
  return restantes > 0 && restantes < minimo
    ? { permitido: false, minimo, hayProductoEntero: false }
    : ADELANTE;
}

/**
 * ¿Se puede sacar la línea entera de la cesta (quitándola o apartándola)?
 *
 * <p>Cuando no se puede se ofrece hacerlo con el producto completo. Sin esa salida, un producto con dos
 * líneas quedaría ATRAPADO en la cesta: cada una dejaría a la otra por debajo del mínimo y ninguna de
 * las dos se podría sacar.
 */
export function puedeSacarLaLinea(
  lista: readonly LineaDeCarrito[],
  referencia: ReferenciaDeLinea,
): Veredicto {
  const linea = lista.find((l) => esLaMismaLinea(l, referencia));
  if (!linea) {
    return ADELANTE;
  }
  const minimo = minimoDelProducto(lista, referencia.productId);
  const restantes = unidadesDelProducto(lista, referencia.productId) - linea.cantidad;
  return restantes > 0 && restantes < minimo
    ? { permitido: false, minimo, hayProductoEntero: true }
    : ADELANTE;
}

/** Todas las líneas de un producto: es lo que se saca cuando se acepta la salida del aviso. */
export function lineasDelProducto(
  lista: readonly LineaDeCarrito[],
  productId: string,
): LineaDeCarrito[] {
  return lista.filter((linea) => linea.productId === productId);
}

/** Un producto de la cesta que todavía no llega a su pedido mínimo. */
export interface ProductoPorDebajoDelMinimo {
  readonly productId: string;
  readonly titulo: string;
  readonly minimo: number;
  /** Unidades que faltan, de cualquier variante. */
  readonly faltan: number;
}

/**
 * Los productos que no llegan a su pedido mínimo, sumando todas sus variantes (19-dic-2026).
 *
 * <p>Desde que el mínimo se puede completar variante a variante —1 reloj dorado y 1 negro cumplen un mínimo de
 * dos—, la cesta puede quedarse a medias. No es un error mientras se compone: se avisa en la cesta y en el pago,
 * y el pago no se deja hacer hasta completarlo (el servidor lo rechaza igualmente).
 */
export function productosPorDebajoDelMinimo(
  lista: readonly LineaDeCarrito[],
): ProductoPorDebajoDelMinimo[] {
  const vistos = new Set<string>();
  const out: ProductoPorDebajoDelMinimo[] = [];
  for (const linea of lista) {
    if (vistos.has(linea.productId)) {
      continue;
    }
    vistos.add(linea.productId);
    const minimo = minimoDelProducto(lista, linea.productId);
    const faltan = minimo - unidadesDelProducto(lista, linea.productId);
    if (minimo > 1 && faltan > 0) {
      out.push({ productId: linea.productId, titulo: linea.titulo, minimo, faltan });
    }
  }
  return out;
}
