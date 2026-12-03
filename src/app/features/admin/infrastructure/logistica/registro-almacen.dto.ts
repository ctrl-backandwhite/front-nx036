import {
  EstadoDeRegistro,
  PaginaDeRegistros,
  RegistroDeLaBandeja,
} from '../../domain/logistica/model/registro-almacen';

/**
 * `PackOrderRegistrationDtoOut` tal como lo manda el backend. Es el ÚNICO sitio que conoce estos
 * nombres: si el backend los ajusta, se cambia aquí y nada más.
 */
export interface RegistroDto {
  orderId: string;
  /** Número de pedido legible, si el backend lo incluye en la bandeja. */
  orderNumber?: string;
  status: string;
  orderCode?: string | null;
  serviceType?: string | null;
  ytNumber?: string | null;
  domesticNumbers?: string[] | string | null;
  draft?: boolean;
  attempts?: number;
  error?: string | null;
  nextAttemptAt?: string | null;
  registeredAt?: string | null;
  updatedAt?: string | null;
  needsAttention?: boolean;
  daysPending?: number | null;
  cancelReason?: string | null;
}

/** El `PageResponse` de las vistas de administración paginadas en servidor. */
export interface PaginaDeRegistrosDto {
  items?: RegistroDto[];
  page?: number;
  size?: number;
  totalElements?: number;
  totalPages?: number;
}

function opcional(valor: string | null | undefined): string | undefined {
  return valor ? valor : undefined;
}

/** Los números nacionales pueden llegar como lista o como una cadena separada por comas. */
function aNumeros(valor: RegistroDto['domesticNumbers']): readonly string[] {
  if (Array.isArray(valor)) {
    return valor.filter(Boolean);
  }
  return valor
    ? valor
        .split(/[,;\s]+/)
        .map((n) => n.trim())
        .filter(Boolean)
    : [];
}

export function aRegistro(dto: RegistroDto): RegistroDeLaBandeja {
  return {
    pedidoId: dto.orderId,
    numeroDePedido: opcional(dto.orderNumber),
    estado: dto.status as EstadoDeRegistro,
    codigoDeOrden: opcional(dto.orderCode),
    tipoDeServicio: opcional(dto.serviceType),
    numeroYt: opcional(dto.ytNumber),
    numerosNacionales: aNumeros(dto.domesticNumbers),
    borrador: dto.draft ?? false,
    intentos: dto.attempts ?? 0,
    error: opcional(dto.error),
    proximoIntento: opcional(dto.nextAttemptAt),
    registradoEl: opcional(dto.registeredAt),
    actualizadoEl: opcional(dto.updatedAt),
    requiereAtencion: dto.needsAttention ?? false,
    diasPendiente: dto.daysPending ?? undefined,
    motivoDeCancelacion: opcional(dto.cancelReason),
  };
}

export function aPaginaDeRegistros(dto: PaginaDeRegistrosDto): PaginaDeRegistros {
  return {
    items: (dto.items ?? []).map(aRegistro),
    pagina: dto.page ?? 0,
    tamano: dto.size ?? 20,
    total: dto.totalElements ?? 0,
    totalPaginas: dto.totalPages ?? 0,
  };
}
