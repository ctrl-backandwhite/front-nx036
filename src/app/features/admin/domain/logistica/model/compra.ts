import { RegistroDeAlmacen } from './registro-almacen';

/**
 * El tramo chino: qué comprar al proveedor, qué está de camino al almacén y qué falta por registrar en
 * el sistema de re-empaquetado.
 *
 * <p>Los estados son los del PROCESO real, no los de una tabla: se compra, el proveedor envía, el
 * almacén recibe y se registra el re-empaquetado. Las cuentas —coste esperado, coste real, desviación y
 * margen— llegan ya formateadas del backend; aquí no se calcula ni un céntimo.
 */

export type EstadoDeCompra =
  | 'PENDING'
  | 'PURCHASED'
  | 'IN_TRANSIT'
  | 'AT_WAREHOUSE'
  | 'PACKED'
  | 'CANCELLED';

/**
 * Los filtros del tablero, en el orden del proceso.
 *
 * <p>Ya no son columnas sino botones que fluyen en varias líneas, así que `CANCELLED` cabe sin empujar
 * nada. Va al final, y es la única forma de llegar a una compra cancelada: sin filtro, el backend no las
 * devuelve. Hasta el 4-dic-2026 no estaba, y una compra cancelada desaparecía de todas las pestañas sin
 * poder reabrirse. `PACKED` sigue por el mismo motivo: sin su filtro, las re-empaquetadas no se veían
 * en cuanto se marcaban.
 */
export const COLUMNAS_DE_COMPRA: readonly EstadoDeCompra[] = [
  'PENDING',
  'PURCHASED',
  'IN_TRANSIT',
  'AT_WAREHOUSE',
  'PACKED',
  'CANCELLED',
];

/** A los 30 días el almacén destruye el bulto sin compensación; a los 20 ya conviene avisar. */
export const DIAS_HASTA_DESTRUCCION = 30;
export const DIAS_DE_AVISO = 20;

/** Una línea del pedido dentro de la compra. El título chino es el que sirve para buscar en 1688. */
export interface LineaDeCompra {
  readonly lineaDePedidoId: string;
  readonly titulo: string;
  readonly tituloZh?: string;
  readonly variante?: string;
  /** La variante con el texto de 1688, tal cual: es la fila que hay que elegir en la ficha del proveedor. */
  readonly varianteZh?: string;
  /** Identificador de la variante en 1688. */
  readonly skuDelProveedor?: string;
  readonly imagenUrl?: string;
  readonly origenUrl?: string;
  readonly cantidad: number;
}

/** De quién es el pedido: la persona que compró o, si entró por la API de socios, el socio. */
export interface Comprador {
  readonly id: string;
  readonly nombre?: string;
  readonly correo?: string;
  /** Cuántas compras tiene en TODA la cola, no solo en la página que se mira. */
  readonly comprasEnLaCola?: number;
}

export interface CompraAProveedor {
  readonly id: string;
  readonly pedidoId: string;
  readonly numeroDePedido?: string;
  readonly comprador?: Comprador;
  readonly estado: EstadoDeCompra;
  readonly proveedor?: string;
  /** Dirección china completa con el código de cliente, lista para pegar en 1688. */
  readonly direccionDeAlmacen?: string;
  /** Número del pedido en 1688, el que se apuntó al marcarla comprada. */
  readonly numeroEn1688?: string;
  /** Mercancía según el catálogo. */
  readonly costeEsperadoFormateado?: string;
  /** Mercancía pagada al proveedor. */
  readonly mercanciaFormateada?: string;
  /** Envío nacional pagado. */
  readonly envioNacionalFormateado?: string;
  /** Total pagado: mercancía más envío nacional. */
  readonly costeRealFormateado?: string;
  readonly desviacionFormateada?: string;
  readonly fueraDePresupuesto?: boolean;
  readonly margenRealFormateado?: string;
  readonly margenRealPorcentaje?: number;
  readonly seguimientoDomestico?: string;
  readonly mensajeriaNacional?: string;
  /** Fechas en ISO, tal como llegan; la tarjeta las pinta en el idioma de quien mira. */
  readonly compradaEl?: string;
  readonly enviadaEl?: string;
  readonly recibidaEl?: string;
  /** Orden de re-empaquetado en el almacén y su servicio, cuando ya está registrada. */
  readonly ordenDeAlmacen?: string;
  readonly servicioDeAlmacen?: string;
  /** Ausente = pendiente de exportar al fichero que se sube al sistema del almacén. */
  readonly exportadoEl?: string;
  readonly diasEnAlmacen?: number;
  readonly servicioSugerido?: string;
  /** El motivo que se escribió al cancelarla. Solo lo tienen las canceladas; al reabrir se borra. */
  readonly motivoDeCancelacion?: string;
  /**
   * Estado del PEDIDO del cliente (PAID, CANCELLED…), no de la compra. Cancelar una compra no cancela el
   * pedido ni devuelve el dinero: con esto la tarjeta avisa de una compra cancelada cuyo pedido sigue cobrado.
   */
  readonly estadoDelPedido?: string;
  /** El registro del pedido en Yunfulfillment, si el backend ya lo ha detectado. */
  readonly registroAlmacen?: RegistroDeAlmacen;
  readonly lineas: readonly LineaDeCompra[];
}

export interface IncidenciaDeHoja {
  readonly pedidoId: string;
  readonly numeroDePedido: string;
  readonly motivo: string;
}

export interface AvanceDeHoja {
  readonly exportables: number;
  /** ¿Está encendido el registro por API en el almacén? Si es false, la bandeja no ofrece botones. */
  readonly registroPorApiActivo: boolean;
  readonly incidencias: readonly IncidenciaDeHoja[];
}

/**
 * Una página de la cola de compras. El tablero se pagina en SERVIDOR: con miles de pedidos no se puede
 * traer la cola entera. `total` es el total real en el servidor, no el de la página mostrada.
 */
export interface PaginaDeCompras {
  readonly items: readonly CompraAProveedor[];
  readonly pagina: number;
  readonly tamano: number;
  readonly total: number;
  readonly totalPaginas: number;
}

/** Un pedido con sus compras, una por proveedor. */
export interface PedidoConCompras {
  readonly pedido: string;
  readonly compras: readonly CompraAProveedor[];
}

/** Los pasos que se pueden dar sobre una compra. Cada uno es un endpoint distinto. */
export type PasoDeCompra =
  | 'bought'
  | 'shipped'
  | 'received'
  | 'packed'
  | 'cancel'
  | 'reexport'
  | 'reopen';

/** Qué paso toca ahora según el estado. `null` = no hay nada que hacer desde el tablero. */
export function pasoQueToca(estado: EstadoDeCompra): PasoDeCompra | null {
  switch (estado) {
    case 'PENDING':
      return 'bought';
    case 'PURCHASED':
      return 'shipped';
    case 'IN_TRANSIT':
      return 'received';
    case 'AT_WAREHOUSE':
      return 'packed';
    default:
      return null;
  }
}

/**
 * Las que se acercan a la fecha de destrucción y aún no se han re-empaquetado.
 *
 * <p>Una vez tiene número de re-empaquetado ya no corre peligro: el almacén la ha tomado por su cuenta.
 */
export function enRiesgo(compras: readonly CompraAProveedor[]): readonly CompraAProveedor[] {
  return compras.filter(
    (c) => (c.diasEnAlmacen ?? 0) >= DIAS_DE_AVISO && c.estado !== 'PACKED',
  );
}

/**
 * Reparte las compras de una columna por PEDIDO, conservando el orden de llegada.
 *
 * <p>Un pedido con varios proveedores genera una compra por cada uno. Sueltas, las tarjetas repetían la
 * misma referencia y parecían pedidos distintos; agrupadas se ve de un vistazo qué queda pendiente de
 * un mismo pedido, que es como se decide si ya se puede exportar.
 */
export function agrupaPorPedido(
  compras: readonly CompraAProveedor[],
): readonly PedidoConCompras[] {
  const porPedido = new Map<string, CompraAProveedor[]>();
  for (const compra of compras) {
    // Sin número de pedido se agrupa por su propio id: mejor una tarjeta suelta que meterlas todas
    // juntas bajo una cabecera vacía.
    const clave = compra.numeroDePedido ?? compra.id;
    const existentes = porPedido.get(clave);
    if (existentes) {
      existentes.push(compra);
    } else {
      porPedido.set(clave, [compra]);
    }
  }
  return [...porPedido.entries()].map(([pedido, lista]) => ({ pedido, compras: lista }));
}

/** Las compras de una persona, repartidas en sus pedidos. */
export interface ComprasDeUnComprador {
  readonly clave: string;
  /** Ausente si el pedido no tiene dueño conocido. */
  readonly comprador?: Comprador;
  readonly cuantas: number;
  /** Las que tiene en otra página de la cola. */
  readonly enOtraPagina: number;
  readonly pedidos: readonly PedidoConCompras[];
}

/**
 * Junta los pedidos de cada persona, en el orden en que llega la cola, para procesarlos de una vez.
 *
 * <p>Es solo la vista: cada pedido sigue llevando su propia guía y su dirección.
 */
export function agrupaPorComprador(
  compras: readonly CompraAProveedor[],
): readonly ComprasDeUnComprador[] {
  const porComprador = new Map<string, CompraAProveedor[]>();
  for (const compra of compras) {
    // Sin dueño, cada pedido va solo: juntarlos diría que son de la misma persona.
    const clave = compra.comprador?.id ?? compra.pedidoId;
    const existentes = porComprador.get(clave);
    if (existentes) {
      existentes.push(compra);
    } else {
      porComprador.set(clave, [compra]);
    }
  }
  return [...porComprador.entries()].map(([clave, lista]) => {
    const comprador = lista[0].comprador;
    return {
      clave,
      comprador,
      cuantas: lista.length,
      enOtraPagina: Math.max(0, (comprador?.comprasEnLaCola ?? 0) - lista.length),
      pedidos: agrupaPorPedido(lista),
    };
  });
}

/**
 * Cuántos PEDIDOS distintos están bloqueados.
 *
 * <p>Se cuentan pedidos y no incidencias: uno solo puede acumular varios motivos, y decir «2 pedidos»
 * cuando es uno con dos fallos hace buscar un pedido que no existe.
 */
export function pedidosBloqueados(incidencias: readonly IncidenciaDeHoja[]): number {
  return new Set(incidencias.map((i) => i.pedidoId)).size;
}

/**
 * Re-exportar una compra ya re-empaquetada no lleva a ninguna parte: la validación la rechaza por
 * duplicada —ya tiene orden en el sistema del almacén— y el fichero seguiría a cero.
 */
export function puedeReexportarse(compra: CompraAProveedor): boolean {
  return !!compra.exportadoEl && compra.estado !== 'PACKED' && compra.estado !== 'CANCELLED';
}

/**
 * Cancelada, la compra solo admite reabrirse: volver a cancelarla no cambia nada, y el backend no
 * regenera las compras de un pedido que ya las tiene, así que reabrir es la única forma de deshacer
 * una cancelación por error.
 */
export function estaCancelada(compra: CompraAProveedor): boolean {
  return compra.estado === 'CANCELLED';
}

/** Nombre del fichero de re-empaquetado, con marca de tiempo ordenable para saber cuál es el último. */
export function nombreDeHoja(momento: Date): string {
  const dosDigitos = (n: number) => String(n).padStart(2, '0');
  const sello =
    `${momento.getFullYear()}-${dosDigitos(momento.getMonth() + 1)}-${dosDigitos(momento.getDate())}` +
    `_${dosDigitos(momento.getHours())}-${dosDigitos(momento.getMinutes())}`;
  return `yunfulfillment-packorder_${sello}.xls`;
}
