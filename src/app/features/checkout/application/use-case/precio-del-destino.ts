import { computed } from '@angular/core';
import { ItemDelPedido } from '../../domain/model/pedido';
import { VistaDeEnvio } from './cotiza-el-envio.use-case';
import { MIENTRAS_LLEGA, VistaDeValoracion } from './valora-la-compra.use-case';

/**
 * Los productos del pago con el precio del país de ENTREGA en cuanto se sabe cuál es.
 *
 * <p>El precio lleva dentro el IVA del país, y la cesta lo tiene con el del comprador. Con entrega en otro
 * país el total salía con un IVA y las líneas con otro: 12,60 € + 9,87 € + 6,35 € no daban los 29,45 € del
 * total (PRE, España comprando para Hungría, 29-dic-2026). La cotización trae las dos cosas ya cuadradas.
 *
 * <p>Sin destino, o si ese destino no se puede cotizar, valen los importes de la cesta.
 */
export function conElPrecioDelDestino(
  cesta: VistaDeValoracion,
  envio: Pick<VistaDeEnvio, 'cotizacion' | 'cargando'>,
): VistaDeValoracion {
  const cotizada = computed(() => {
    const cotizacion = envio.cotizacion();
    return cotizacion?.cubierto && cotizacion.subtotalFormateado ? cotizacion : undefined;
  });
  // Se casa también por CANTIDAD: al subir una unidad se sigue viendo la cotización anterior hasta que llega
  // la nueva, y su total de línea es de las unidades de antes.
  const linea = (item: ItemDelPedido) =>
    cotizada()?.lineas?.find(
      (l) =>
        l.productId === item.productId &&
        (l.variantId ?? '') === (item.variantId ?? '') &&
        l.cantidad === item.cantidad,
    );
  const importe = (delDestino: string | undefined, deLaCesta: () => string): string =>
    delDestino ?? (cotizada() && envio.cargando() ? MIENTRAS_LLEGA : deLaCesta());

  return {
    subtotal: computed(() => cotizada()?.subtotalFormateado ?? cesta.subtotal()),
    unitario: (item) => importe(linea(item)?.unitarioFormateado, () => cesta.unitario(item)),
    totalDeLinea: (item) =>
      importe(linea(item)?.totalDeLineaFormateado, () => cesta.totalDeLinea(item)),
    recarga: () => cesta.recarga(),
  };
}
