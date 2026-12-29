import { Iva } from '@shared/data/iva';

/**
 * Un pedido, contado con el vocabulario del NEGOCIO.
 *
 * <p>Los importes llegan ya formateados por el backend y aquí no se tocan. Es norma dura del proyecto:
 * el precio se calcula en el servidor —margen por país de registro, envío, arancel, IVA— y el navegador
 * solo lo pinta. Cualquier resta o conversión hecha aquí acabaría enseñando una cifra distinta de la
 * cobrada, que es exactamente la incidencia que la norma vino a cerrar.
 */
export type EstadoDePedido =
  | 'PENDING'
  | 'AWAITING_PAYMENT'
  | 'PAID'
  | 'FORWARDED'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';

/** Con qué se pagó. Decide adónde se puede devolver el dinero al cancelar. */
export type MetodoDePago = 'CARD' | 'PAYPAL' | 'USDT' | 'WALLET';

/** Los estados que se conocen. El orden es el del listado de filtros. */
export const ESTADOS_DE_PEDIDO: readonly EstadoDePedido[] = [
  'PENDING',
  'AWAITING_PAYMENT',
  'PAID',
  'FORWARDED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

export interface DireccionDePedido {
  readonly nombreCompleto: string;
  readonly telefono?: string;
  readonly linea1: string;
  readonly numero?: string;
  readonly linea2?: string;
  readonly ciudad: string;
  readonly provincia?: string;
  readonly codigoPostal?: string;
  readonly pais: string;
}

export interface LineaDePedido {
  readonly id: string;
  readonly titulo: string;
  readonly variante?: string;
  readonly imagenUrl?: string;
  readonly cantidad: number;
  /** Ya formateado por el backend. Vacío si no vino: no se compone en el navegador. */
  readonly precioUnitarioFormateado: string;
  readonly totalDeLineaFormateado: string;
}

/** Una fila del listado. Trae lo justo para pintarla y decidir qué acciones se ofrecen. */
export interface ResumenDePedido {
  readonly id: string;
  readonly numero: string;
  readonly estado: EstadoDePedido;
  readonly metodoDePago?: MetodoDePago;
  /**
   * ¿Se puede cancelar todavía? Lo decide el SERVIDOR y no se deduce del estado: un pedido PAGADO deja
   * de poder cancelarse en cuanto se compra el género en 1688, y esa compra avanza en su propio tablero
   * sin mover el estado del pedido.
   */
  readonly cancelable: boolean;
  readonly totalFormateado: string;
  readonly articulos: number;
  readonly realizadoEl?: string;
}

export interface Pedido {
  readonly id: string;
  readonly numero: string;
  readonly estado: EstadoDePedido;
  readonly metodoDePago?: MetodoDePago;
  readonly cancelable: boolean;
  /**
   * Si el servidor dice que el pedido tiene factura. Ausente en un backend antiguo: entonces se cae a
   * {@link tieneFactura}, la regla por estado.
   */
  readonly conFactura?: boolean;
  readonly subtotalFormateado: string;
  readonly envioFormateado: string;
  /**
   * Arancel cobrado (en la UE, el cargo por partida y bulto). Cadena vacía cuando no lo hubo. Va
   * aparte del envío y del IVA: sin esta línea el desglose del comprador no sumaba el total.
   */
  readonly arancelFormateado: string;
  /** Impuesto sumado aparte: solo en pedidos anteriores al IVA incluido. Cadena vacía si no lo hay. */
  readonly impuestosFormateado: string;
  readonly iva?: Iva;
  /** Descuento de referido del comprador. Cadena vacía cuando no hay ninguno que enseñar. */
  readonly descuentoFormateado: string;
  /** «Descuento por tu compra» (lo que sobró de la subvención del arancel). Cadena vacía si no lo hubo. */
  readonly descuentoPorLaCompraFormateado?: string;
  readonly totalFormateado: string;
  readonly direccionDeEnvio?: DireccionDePedido;
  readonly notas?: string;
  /** El identificador del transportista; en pantalla es un icono, nunca su nombre. */
  readonly idDeTransportista?: string;
  readonly numeroDeSeguimiento?: string;
  /** Los otros pedidos del comprador que van en el mismo paquete. */
  readonly viajaCon?: readonly string[];
  readonly realizadoEl?: string;
  readonly enviadoEl?: string;
  readonly entregadoEl?: string;
  readonly canceladoEl?: string;
  readonly lineas: readonly LineaDePedido[];
}

/** Un archivo que se le entrega a quien lo pidió, con el nombre con el que debe guardarse. */
export interface ArchivoDescargable {
  readonly contenido: Blob;
  readonly nombre: string;
}

/**
 * Los pasos que recorre un pedido en la línea de tiempo de la ficha, en orden. Son los que le interesan a
 * quien compra: la compra al proveedor y el paso por el almacén son «en preparación».
 */
export const PASOS_DEL_PEDIDO = ['placed', 'paid', 'preparing', 'shipped', 'delivered'] as const;

export type PasoDelPedido = (typeof PASOS_DEL_PEDIDO)[number];

/** El pedido se dio por terminado sin llegar a destino: no hay línea de tiempo que pintar. */
export function estaCancelado(estado: EstadoDePedido): boolean {
  return estado === 'CANCELLED' || estado === 'REFUNDED';
}

/**
 * Hasta qué paso ha llegado el pedido; -1 si se canceló.
 *
 * <p>Manda la FECHA sobre el estado: un pedido que ya tiene fecha de entrega está entregado aunque su
 * estado todavía no se haya movido, y al revés. Enseñar el camión parado cuando el paquete ya está en
 * casa es el tipo de detalle que hace desconfiar del resto del seguimiento.
 */
export function pasoActivo(
  pedido: Pick<Pedido, 'estado' | 'enviadoEl' | 'entregadoEl'>,
): number {
  if (estaCancelado(pedido.estado)) {
    return -1;
  }
  return PASOS_DEL_PEDIDO.indexOf(pasoDe(pedido));
}

function pasoDe(pedido: Pick<Pedido, 'estado' | 'enviadoEl' | 'entregadoEl'>): PasoDelPedido {
  if (pedido.entregadoEl || pedido.estado === 'DELIVERED') {
    return 'delivered';
  }
  if (pedido.enviadoEl || pedido.estado === 'SHIPPED') {
    return 'shipped';
  }
  if (pedido.estado === 'FORWARDED') {
    return 'preparing';
  }
  return pedido.estado === 'PAID' ? 'paid' : 'placed';
}

/** La clave del nombre de un estado para quien compra. El panel usa la suya, que sí nombra al proveedor. */
export function claveDeEstado(estado: string): string {
  return estado === 'FORWARDED' ? 'order.detail.timeline.preparing' : `orders.status.${estado}`;
}

/** Estados con actividad de envío: son los que merecen el acceso directo al seguimiento. */
export function tieneEnvioEnCurso(estado: EstadoDePedido): boolean {
  return estado === 'FORWARDED' || estado === 'SHIPPED' || estado === 'DELIVERED';
}

/**
 * ¿Hay factura que descargar?
 *
 * <p>RESERVA por estado: la verdad la dice el servidor (`Pedido.conFactura`, que incluye al pedido
 * cancelado que se llegó a cobrar). Esta regla solo se usa si el backend no manda el dato (despliegue
 * antiguo) y en el listado, que no lo recibe. No la hay mientras el pedido no se ha cobrado: facturar
 * algo que nadie pagó dejaría un documento con validez fiscal sin operación detrás.
 */
export function tieneFactura(estado: EstadoDePedido): boolean {
  return estado !== 'PENDING' && estado !== 'AWAITING_PAYMENT' && estado !== 'CANCELLED';
}

/**
 * ¿El reembolso sale por una pasarela externa (con sus plazos) en vez de volver a la billetera?
 *
 * <p>Ya no se pregunta adónde va el dinero: el servidor lo devuelve SIEMPRE al método de pago original.
 * Esto solo decide qué aviso se enseña: tarjeta o PayPal se devuelven por la pasarela, con los plazos de
 * su banco; lo pagado con la billetera (o sin método conocido) vuelve a la billetera al instante.
 */
export function reembolsaPorPasarelaExterna(metodo?: MetodoDePago): boolean {
  return metodo === 'CARD' || metodo === 'PAYPAL';
}
