import { OpcionDeEnvio } from '../../domain/model/cotizacion-de-envio';

/** Las claves de traducción de cada clase de línea que se le puede nombrar a quien compra. */
const CLAVE_DE_LINEA: Readonly<Record<string, string>> = {
  ropa: 'checkout.shipping_line.ropa',
  general: 'checkout.shipping_line.general',
  'con-bateria': 'checkout.shipping_line.con_bateria',
  // Carrito con mercancía general y con batería, repartido en dos envíos, cada uno por su línea (19-dic-2026).
  mixta: 'checkout.shipping_line.mixta',
};

/**
 * Cómo se nombra un canal a quien compra: «Línea de ropa».
 *
 * <p>Ni el código interno del canal ni el nombre de la empresa de envíos se enseñan nunca; a la empresa
 * la distingue el icono de `DistintivoDeTransportista`. La clase `desconocida` no debería llegar; si
 * llega, se devuelve nada en vez de inventar una clase, y quien pinta decide el respaldo.
 */
export function rotuloDelCanal(
  opcion: Pick<OpcionDeEnvio, 'tipoDeLinea'> | undefined,
  t: (clave: string) => string,
): string | undefined {
  const clave = opcion?.tipoDeLinea ? CLAVE_DE_LINEA[opcion.tipoDeLinea] : undefined;
  return clave ? t(clave) : undefined;
}
