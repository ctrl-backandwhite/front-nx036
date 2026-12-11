/**
 * Con qué identificador se conoce a cada transportista, según el nombre con que lo mande el servidor.
 *
 * <p>La cotización manda el identificador, pero el pedido y el seguimiento mandan un nombre, y no el
 * mismo para los dos: 4PX se guarda como «4PX» y YunExpress como «Standard Shipping», que es como el
 * backend lo rotula de cara a quien compra.
 */
const POR_NOMBRE: Readonly<Record<string, string>> = {
  yunexpress: 'YUNEXPRESS',
  'standard shipping': 'YUNEXPRESS',
  '4px': 'FOURPX',
  fourpx: 'FOURPX',
  cainiao: 'FOURPX',
};

/** El identificador del transportista; nada si no se reconoce, para no soltar su nombre en pantalla. */
export function identificaTransportista(nombre: string | undefined): string | undefined {
  return nombre ? POR_NOMBRE[nombre.trim().toLowerCase()] : undefined;
}
