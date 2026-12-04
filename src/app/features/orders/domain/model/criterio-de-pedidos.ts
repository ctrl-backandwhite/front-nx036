import { ResumenDePedido } from './pedido';

/**
 * Lo que se puede filtrar de un listado de pedidos. Todo opcional y todo combinable.
 *
 * <p>Qué pedidos casan lo decide el servidor (filtra y pagina); aquí solo vive la forma del criterio.
 */
export interface CriterioDePedidos {
  /** Se busca por número de pedido, que es lo único que la gente recuerda o copia de su correo. */
  readonly texto: string;
  readonly estado: string | null;
  readonly ano: string | null;
  readonly mes: string | null;
  readonly dia: string | null;
  /** Fechas en formato `AAAA-MM-DD`, tal como las escribe un campo de tipo fecha. */
  readonly desde: string;
  readonly hasta: string;
}

export const CRITERIO_VACIO: CriterioDePedidos = {
  texto: '',
  estado: null,
  ano: null,
  mes: null,
  dia: null,
  desde: '',
  hasta: '',
};

/** Cuántos filtros hay puestos. Es lo que se enseña en la insignia del botón del móvil. */
export function filtrosPuestos(criterio: CriterioDePedidos): number {
  return [
    criterio.texto,
    criterio.estado,
    criterio.ano,
    criterio.mes,
    criterio.dia,
    criterio.desde,
    criterio.hasta,
  ].filter(Boolean).length;
}

/** Pedidos por página en «Mis pedidos». */
export const PEDIDOS_POR_PAGINA = 50;

/**
 * Una página de «Mis pedidos», ya filtrada por el SERVIDOR. Filtrar aquí sobre la lista entera obligaba a
 * descargarla siempre completa, y con cientos de pedidos la lista no acababa nunca.
 */
export interface PaginaDePedidos {
  readonly items: readonly ResumenDePedido[];
  readonly pagina: number;
  readonly total: number;
  readonly totalDePaginas: number;
  /** Años con pedidos —de todos, no de la página—, del más reciente al más antiguo. */
  readonly anos: readonly string[];
}
