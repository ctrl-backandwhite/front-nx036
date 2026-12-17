import { OpcionDeAmbito } from '../../domain/gestion/port/precios.port';

/** Un nodo de `GET /catalog/categories/tree`. */
export interface ArbolDto {
  id: string;
  name?: string;
  slug?: string;
  children?: ArbolDto[];
}

/**
 * El árbol de categorías aplanado en profundidad, cada una con su ruta
 * («Moda y Ropa › Calzado › Chanclas»).
 *
 * <p>Cada rama sale justo detrás de su padre, que es como se lee un árbol. La ruta completa en el
 * rótulo distingue dos «Otros» de ramas distintas y permite buscar por cualquier tramo. La comparten los
 * editores de promociones y de reglas de margen: los dos eligen categorías de cualquier nivel.
 */
export function aplanaCategorias(
  nodos: readonly ArbolDto[] | undefined,
  ruta: readonly string[] = [],
): OpcionDeAmbito[] {
  return (nodos ?? []).flatMap((nodo) => {
    const camino = [...ruta, nodo.name ?? nodo.slug ?? nodo.id];
    return [
      { id: nodo.id, nombre: camino.join(' › ') },
      ...aplanaCategorias(nodo.children, camino),
    ];
  });
}
