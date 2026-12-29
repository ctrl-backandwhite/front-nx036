import { VarianteDeProducto } from './producto';

/**
 * Lo que se va marcando en la ficha cuando el producto exige un pedido mínimo mayor que 1.
 *
 * <p>Se guarda POR VARIANTE —el identificador del SKU, que ya es color y talla juntos— y no por talla
 * dentro de un color: así cambiar de color conserva lo marcado y cambiar de idioma no pierde nada,
 * porque el identificador no se traduce (29-dic-2026, petición del titular).
 */
export type UnidadesPorVariante = Readonly<Record<string, number>>;

/** `vacia` deja salir de la ficha; las otras dos preguntan antes. */
export type EstadoDeLaSeleccion = 'vacia' | 'incompleta' | 'completa';

export const NADA_MARCADO: UnidadesPorVariante = {};

/** Lo que se puede pedir de una variante. Una retirada no se vende aunque el proveedor diga que queda. */
function disponiblesDe(variante: VarianteDeProducto): number {
  return variante.activa ? Math.max(0, variante.existencias) : 0;
}

/** Fija las unidades de una variante, sin pasar de lo que hay. A cero, deja de estar marcada. */
export function marca(
  marcadas: UnidadesPorVariante,
  variante: VarianteDeProducto,
  cantidad: number,
): UnidadesPorVariante {
  const pedidas = Number.isFinite(cantidad) ? Math.floor(cantidad) : 0;
  const permitidas = Math.max(0, Math.min(disponiblesDe(variante), pedidas));
  const resto = desmarca(marcadas, [variante.id]);
  if (permitidas === 0) {
    return resto;
  }
  // Se conserva el sitio que ya tenía en la lista: que una fila salte al final al pulsar «+» despista.
  return variante.id in marcadas
    ? { ...marcadas, [variante.id]: permitidas }
    : { ...resto, [variante.id]: permitidas };
}

export function desmarca(
  marcadas: UnidadesPorVariante,
  ids: readonly string[],
): UnidadesPorVariante {
  return Object.fromEntries(Object.entries(marcadas).filter(([id]) => !ids.includes(id)));
}

export function totalMarcado(marcadas: UnidadesPorVariante): number {
  return Object.values(marcadas).reduce((suma, n) => suma + n, 0);
}

/** Con datos nuevos de la ficha: fuera lo que ya no existe, y recortado lo que ya no llega. */
export function ajustaALasExistencias(
  marcadas: UnidadesPorVariante,
  variantes: readonly VarianteDeProducto[],
): UnidadesPorVariante {
  return Object.fromEntries(
    Object.entries(marcadas).flatMap(([id, cantidad]) => {
      const variante = variantes.find((v) => v.id === id);
      const permitidas = variante ? Math.min(disponiblesDe(variante), cantidad) : 0;
      return permitidas > 0 ? [[id, permitidas] as const] : [];
    }),
  );
}

/** Añade a esa variante las unidades que faltan para el mínimo, hasta donde haya. */
export function completaCon(
  marcadas: UnidadesPorVariante,
  variante: VarianteDeProducto,
  faltan: number,
): UnidadesPorVariante {
  return marca(marcadas, variante, (marcadas[variante.id] ?? 0) + faltan);
}

export function estadoDeLaSeleccion(marcadas: number, faltan: number): EstadoDeLaSeleccion {
  if (marcadas === 0) {
    return 'vacia';
  }
  return faltan > 0 ? 'incompleta' : 'completa';
}

/** Cuántas unidades hay marcadas de cada color (o del valor que sea del eje principal). */
export function marcadasPorValor(
  marcadas: UnidadesPorVariante,
  variantes: readonly VarianteDeProducto[],
  valores: readonly string[],
): Readonly<Record<string, number>> {
  const suma: Record<string, number> = {};
  for (const variante of variantes) {
    const cantidad = marcadas[variante.id] ?? 0;
    const valor = cantidad > 0 ? Object.values(variante.opciones ?? {}).find((v) => valores.includes(v)) : undefined;
    if (valor) {
      suma[valor] = (suma[valor] ?? 0) + cantidad;
    }
  }
  return suma;
}
