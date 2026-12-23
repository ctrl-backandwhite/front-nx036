/** Los anchos que da el servicio de fotos (`imgproxy`, en `nexadrop-deploy/platform/imagenes`). Otro cualquiera es un 404. */
const ANCHOS = [320, 640] as const;

/** Solo nuestras fotos, y solo en formatos que se reducen: un GIF reducido perdería la animación. */
const FOTO_PROPIA =
  /^(https:\/\/img(?:-pre)?\.nx036\.com\/product-images\/)(media\/[0-9a-f]{2}\/[0-9a-f]{32,64}\.(?:webp|jpe?g|png))$/;

/**
 * Las versiones reducidas de una foto, listas para `srcset`, o `null` si esa foto no las tiene: en local, si aún es la del
 * proveedor o si es un GIF. Quien llama enseña entonces la original.
 */
export function fotosReducidas(direccion: string | null | undefined): string | null {
  const partes = FOTO_PROPIA.exec(direccion ?? '');
  if (!partes) {
    return null;
  }
  const [, almacen, fichero] = partes;
  return ANCHOS.map((ancho) => `${almacen}mini/${ancho}/${fichero} ${ancho}w`).join(', ');
}
