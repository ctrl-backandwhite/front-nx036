/**
 * El registro de un pedido de reempaquetado o consolidación en Yunfulfillment (el almacén de YunExpress).
 *
 * <p>Regla del titular: NADA se envía solo. El sistema detecta los pedidos listos y los deja PENDIENTES;
 * es el administrador quien pulsa Enviar o Cancelar. Un paquete sin registrar se destruye a los 30 días,
 * de ahí que la bandeja avise de lo que lleva días esperando.
 */

export type EstadoDeRegistro =
  | 'PENDING'
  | 'SUBMITTING'
  | 'DRAFT'
  | 'REGISTERED'
  | 'FAILED'
  | 'UNCERTAIN'
  | 'CANCELLED';

/** Los estados que se pueden filtrar en la bandeja, en el orden del proceso. */
export const ESTADOS_DE_REGISTRO: readonly EstadoDeRegistro[] = [
  'PENDING',
  'SUBMITTING',
  'DRAFT',
  'REGISTERED',
  'FAILED',
  'UNCERTAIN',
  'CANCELLED',
];

/**
 * El estado de la mercancía DENTRO del almacén, que el backend consulta solo cada 20 minutos.
 * Es independiente del estado del registro (PENDING, REGISTERED…): aquel dice si la orden existe; este,
 * dónde está el paquete.
 */
export type EstadoDeAlmacen =
  | 'EN_REVISION'
  | 'PENDIENTE_DE_ENVIO'
  | 'ENVIO_PARCIAL'
  | 'ENVIADA'
  | 'INCIDENCIA'
  | 'ANULADA';

export const ESTADOS_DE_ALMACEN: readonly EstadoDeAlmacen[] = [
  'EN_REVISION',
  'PENDIENTE_DE_ENVIO',
  'ENVIO_PARCIAL',
  'ENVIADA',
  'INCIDENCIA',
  'ANULADA',
];

/** Lo que se puede hacer con un registro según su estado. */
export type AccionDeRegistro = 'send' | 'cancel' | 'reset';

/** Los códigos de error 422 del backend que la bandeja sabe explicar si el servidor no manda texto. */
export const CODIGOS_DE_REGISTRO = [
  'PACK_ORDER_API_DISABLED',
  'PACK_ORDER_NOT_READY',
  'PACK_ORDER_NOT_PENDING',
  'PACK_ORDER_ALREADY_REGISTERED',
  'PACK_ORDER_IN_PROGRESS',
  'PACK_ORDER_CANCEL_REJECTED',
] as const;

export interface RegistroDeAlmacen {
  readonly pedidoId: string;
  readonly estado: EstadoDeRegistro;
  /** El número de la orden en el almacén, cuando ya existe. */
  readonly codigoDeOrden?: string;
  /** Tal cual lo manda el backend: REPACKAGING (un bulto) o CONSOLIDATE (consolidación). */
  readonly tipoDeServicio?: string;
  readonly numeroYt?: string;
  readonly numerosNacionales: readonly string[];
  /** Creada como borrador (verify=0), solo en certificación. */
  readonly borrador: boolean;
  readonly intentos: number;
  readonly error?: string;
  readonly proximoIntento?: string;
  readonly registradoEl?: string;
  readonly actualizadoEl?: string;
  /** El backend decide cuándo un registro pide atención (lleva días pendiente, falló, se comprueba). */
  readonly requiereAtencion: boolean;
  readonly diasPendiente?: number;
  readonly motivoDeCancelacion?: string;
  /** Lo que el cron consulta al almacén. Todo es opcional: los pedidos viejos no traen nada. */
  readonly estadoDeAlmacen?: EstadoDeAlmacen;
  readonly llegados?: number;
  readonly esperados?: number;
  readonly reempaquetadoEl?: string;
  readonly salioDelAlmacenEl?: string;
  /** La incidencia que cuenta el almacén, tal cual. */
  readonly incidencia?: string;
  /** Coste del servicio en céntimos de CNY. */
  readonly costeDelAlmacenCentimosCny?: number;
  readonly consultadoEl?: string;
  /** Desde cuándo falla la consulta al almacén; si existe, el estado mostrado puede estar desfasado. */
  readonly sinRespuestaDesde?: string;
  readonly errorDeConsulta?: string;
}

/** El número de pedido visible, cuando el backend lo manda junto al registro de la bandeja. */
export interface RegistroDeLaBandeja extends RegistroDeAlmacen {
  readonly numeroDePedido?: string;
}

export interface PaginaDeRegistros {
  readonly items: readonly RegistroDeLaBandeja[];
  readonly pagina: number;
  readonly tamano: number;
  readonly total: number;
  readonly totalPaginas: number;
}

/** Los dos servicios del almacén y lo que cuestan. El nombre se traduce en la pantalla. */
export interface ServicioDeAlmacen {
  readonly clave: 'repack' | 'consolidation';
  readonly costeCny: number;
}

export function servicioDe(tipo: string | undefined): ServicioDeAlmacen | null {
  if (!tipo) {
    return null;
  }
  // El backend manda el nombre de su enum (REPACKAGING / CONSOLIDATE); el nombre chino es el del almacén.
  if (tipo === 'REPACKAGING' || tipo.includes('更换包装')) {
    return { clave: 'repack', costeCny: 2 };
  }
  if (tipo === 'CONSOLIDATE' || tipo.includes('多个快递一个YT单')) {
    return { clave: 'consolidation', costeCny: 5 };
  }
  return null;
}

/** Qué botones salen en cada estado. SUBMITTING y UNCERTAIN no tienen: se están resolviendo solos. */
export function accionesDe(estado: EstadoDeRegistro): readonly AccionDeRegistro[] {
  switch (estado) {
    case 'PENDING':
    case 'FAILED':
      return ['send', 'cancel'];
    case 'DRAFT':
    case 'REGISTERED':
      return ['cancel'];
    case 'CANCELLED':
      return ['reset'];
    default:
      return [];
  }
}

/** ¿La cancelación llega hasta el almacén? Solo si la orden ya existe allí. */
export function cancelaEnElAlmacen(estado: EstadoDeRegistro): boolean {
  return estado === 'DRAFT' || estado === 'REGISTERED';
}

export const MOTIVO_MIN = 3;
export const MOTIVO_MAX = 200;

/** El motivo de cancelación vale entre 3 y 200 caracteres, sin contar espacios en los bordes. */
export function motivoValido(motivo: string): boolean {
  const largo = motivo.trim().length;
  return largo >= MOTIVO_MIN && largo <= MOTIVO_MAX;
}
