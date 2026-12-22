import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '@core/http/api.service';
import { APP_CONFIG } from '@core/config/app-config';
import { mapeaError } from '@core/http/mapea-error';
import { Result, exito, fallo, mapea } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import {
  AvanceDeHoja,
  CompraAProveedor,
  Comprador,
  EstadoDeCompra,
  LineaDeCompra,
  PaginaDeCompras,
} from '../../domain/logistica/model/compra';
import {
  AvanceDeCompraPort,
  ComprasPort,
  DatosDeCompraHecha,
  DatosDeEnvioDelProveedor,
  DatosDeReempaquetado,
  FiltroDeColaDeCompras,
  HojaDeEmpaquetadoPort,
} from '../../domain/logistica/port/compras.port';
import { RegistroDto, aRegistro } from './registro-almacen.dto';

interface LineaDto {
  orderItemId: string;
  title?: string;
  titleZh?: string;
  variantName?: string;
  variantNameZh?: string;
  supplierSkuId?: string;
  imageUrl?: string;
  sourceUrl?: string;
  quantity?: number;
}

interface CompraDto {
  id: string;
  orderId: string;
  orderNumber?: string;
  buyerId?: string | null;
  buyerName?: string | null;
  buyerEmail?: string | null;
  buyerPurchases?: number | null;
  status: string;
  supplierName?: string;
  warehouseAddress?: string;
  purchaseRef?: string | null;
  expectedCostCnyFormatted?: string;
  costCnyFormatted?: string | null;
  shippingCnyFormatted?: string | null;
  realCostCnyFormatted?: string;
  costVarianceCnyFormatted?: string;
  overBudget?: boolean;
  realMarginFormatted?: string;
  realMarginPct?: number;
  domesticTracking?: string;
  domesticCarrier?: string | null;
  purchasedAt?: string | null;
  shippedAt?: string | null;
  receivedAt?: string | null;
  packOrderNo?: string | null;
  packServiceType?: string | null;
  exportedAt?: string;
  daysInWarehouse?: number | null;
  suggestedServiceType?: string;
  notes?: string;
  orderStatus?: string | null;
  yunfulfillment?: RegistroDto | null;
  items?: LineaDto[];
}

interface AvanceDto {
  exportable?: number;
  apiRegistrationEnabled?: boolean;
  issues?: { orderId: string; orderNumber: string; reason: string }[];
}

/** La página tal como la devuelve el backend (`PageResponse`). */
interface PaginaDto {
  items?: CompraDto[];
  page?: number;
  size?: number;
  totalElements?: number;
  totalPages?: number;
}

function aLinea(dto: LineaDto): LineaDeCompra {
  return {
    lineaDePedidoId: dto.orderItemId,
    titulo: dto.title ?? '',
    tituloZh: dto.titleZh,
    variante: dto.variantName,
    varianteZh: dto.variantNameZh ?? undefined,
    skuDelProveedor: dto.supplierSkuId ?? undefined,
    imagenUrl: dto.imageUrl,
    origenUrl: dto.sourceUrl,
    cantidad: dto.quantity ?? 0,
  };
}

/**
 * Lo que el admin fue registrando en la compra (pedido de 1688, importes, envío, fechas, orden del almacén).
 * El backend manda null en lo que aún no existe; el dominio lo trata como ausente.
 */
function aDetalleRegistrado(dto: CompraDto): Partial<CompraAProveedor> {
  return {
    numeroEn1688: dto.purchaseRef ?? undefined,
    mercanciaFormateada: dto.costCnyFormatted ?? undefined,
    envioNacionalFormateado: dto.shippingCnyFormatted ?? undefined,
    mensajeriaNacional: dto.domesticCarrier ?? undefined,
    compradaEl: dto.purchasedAt ?? undefined,
    enviadaEl: dto.shippedAt ?? undefined,
    recibidaEl: dto.receivedAt ?? undefined,
    ordenDeAlmacen: dto.packOrderNo ?? undefined,
    servicioDeAlmacen: dto.packServiceType ?? undefined,
  };
}

function aComprador(dto: CompraDto): Comprador | undefined {
  return dto.buyerId
    ? {
        id: dto.buyerId,
        nombre: dto.buyerName ?? undefined,
        correo: dto.buyerEmail ?? undefined,
        comprasEnLaCola: dto.buyerPurchases ?? undefined,
      }
    : undefined;
}

function aCompra(dto: CompraDto): CompraAProveedor {
  return {
    id: dto.id,
    pedidoId: dto.orderId,
    numeroDePedido: dto.orderNumber,
    comprador: aComprador(dto),
    estado: dto.status as EstadoDeCompra,
    proveedor: dto.supplierName,
    direccionDeAlmacen: dto.warehouseAddress,
    costeEsperadoFormateado: dto.expectedCostCnyFormatted,
    costeRealFormateado: dto.realCostCnyFormatted,
    desviacionFormateada: dto.costVarianceCnyFormatted,
    fueraDePresupuesto: dto.overBudget,
    margenRealFormateado: dto.realMarginFormatted,
    margenRealPorcentaje: dto.realMarginPct,
    seguimientoDomestico: dto.domesticTracking,
    ...aDetalleRegistrado(dto),
    exportadoEl: dto.exportedAt,
    // El backend manda null cuando el bulto aún no ha llegado. Pasado tal cual, la tarjeta pintaba
    // «/ 30 días» sin cifra, porque solo esconde el dato cuando falta (undefined).
    diasEnAlmacen: dto.daysInWarehouse ?? undefined,
    servicioSugerido: dto.suggestedServiceType,
    // En el backend, notes solo lo escribe la cancelación: es su motivo.
    motivoDeCancelacion: dto.status === 'CANCELLED' ? dto.notes || undefined : undefined,
    estadoDelPedido: dto.orderStatus ?? undefined,
    registroAlmacen: dto.yunfulfillment ? aRegistro(dto.yunfulfillment) : undefined,
    lineas: (dto.items ?? []).map(aLinea),
  };
}

/**
 * Las compras al proveedor contra nuestro backend.
 *
 * <p>La HOJA de re-empaquetado se pide como binario —es un fichero de hoja de cálculo— y por eso esa
 * llamada usa el cliente HTTP directamente. Su fallo se traduce con el mismo `mapeaError` que el resto,
 * para que hacia el dominio siga saliendo un `AppError`.
 */
@Injectable()
export class ComprasHttpAdapter implements ComprasPort, AvanceDeCompraPort, HojaDeEmpaquetadoPort {
  private readonly api = inject(ApiService);
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  async cola(filtro: FiltroDeColaDeCompras): Promise<Result<PaginaDeCompras, AppError>> {
    const params = new URLSearchParams();
    if (filtro.estado) {
      params.set('status', filtro.estado);
    }
    if (filtro.busca) {
      params.set('search', filtro.busca);
    }
    params.set('page', String(filtro.pagina ?? 0));
    params.set('size', String(filtro.tamano ?? 25));
    const respuesta = await this.api.get<PaginaDto>(`/admin/purchases?${params.toString()}`);
    return mapea(respuesta, (dto) => ({
      items: (dto.items ?? []).map(aCompra),
      pagina: dto.page ?? 0,
      tamano: dto.size ?? 25,
      total: dto.totalElements ?? 0,
      totalPaginas: dto.totalPages ?? 0,
    }));
  }

  async enRiesgo(): Promise<Result<readonly CompraAProveedor[], AppError>> {
    const respuesta = await this.api.get<CompraDto[]>('/admin/purchases/at-risk');
    return mapea(respuesta, (filas) => (filas ?? []).map(aCompra));
  }

  async marcaComprada(id: string, datos: DatosDeCompraHecha): Promise<Result<void, AppError>> {
    const respuesta = await this.api.post<unknown>(`/admin/purchases/${id}/bought`, {
      purchaseRef: datos.referencia,
      costCny: datos.costeCny,
      shippingCny: datos.envioCny,
    });
    return mapea(respuesta, () => undefined);
  }

  async marcaEnviada(
    id: string,
    datos: DatosDeEnvioDelProveedor,
  ): Promise<Result<void, AppError>> {
    const respuesta = await this.api.post<unknown>(`/admin/purchases/${id}/shipped`, {
      domesticTracking: datos.seguimiento,
      domesticCarrier: datos.transportista,
    });
    return mapea(respuesta, () => undefined);
  }

  async marcaRecibida(id: string): Promise<Result<void, AppError>> {
    return mapea(await this.api.post<unknown>(`/admin/purchases/${id}/received`), () => undefined);
  }

  async marcaReempaquetada(
    id: string,
    datos: DatosDeReempaquetado,
  ): Promise<Result<void, AppError>> {
    const respuesta = await this.api.post<unknown>(`/admin/purchases/${id}/packed`, {
      packOrderNo: datos.numeroDeOrden,
      serviceType: datos.tipoDeServicio,
    });
    return mapea(respuesta, () => undefined);
  }

  async anula(id: string, motivo?: string): Promise<Result<void, AppError>> {
    // El motivo viaja como parámetro de consulta, no en el cuerpo: es como lo espera el endpoint.
    const ruta = motivo
      ? `/admin/purchases/${id}/cancel?reason=${encodeURIComponent(motivo)}`
      : `/admin/purchases/${id}/cancel`;
    return mapea(await this.api.post<unknown>(ruta), () => undefined);
  }

  async reexporta(id: string): Promise<Result<void, AppError>> {
    return mapea(await this.api.post<unknown>(`/admin/purchases/${id}/reexport`), () => undefined);
  }

  async reabre(id: string): Promise<Result<void, AppError>> {
    return mapea(await this.api.post<unknown>(`/admin/purchases/${id}/reopen`), () => undefined);
  }

  async avance(): Promise<Result<AvanceDeHoja, AppError>> {
    const respuesta = await this.api.get<AvanceDto>('/admin/purchases/pack-sheet/preview');
    return mapea(respuesta, (dto) => ({
      exportables: dto.exportable ?? 0,
      // Solo un false explícito apaga la bandeja: si el backend aún no manda el campo, no se oculta nada.
      registroPorApiActivo: dto.apiRegistrationEnabled !== false,
      incidencias: (dto.issues ?? []).map((i) => ({
        pedidoId: i.orderId,
        numeroDePedido: i.orderNumber,
        motivo: i.reason,
      })),
    }));
  }

  async descarga(): Promise<Result<Blob, AppError>> {
    try {
      const blob = await firstValueFrom(
        this.http.post(
          `${this.config.apiBase}/api/admin/purchases/pack-sheet`,
          null,
          { responseType: 'blob' },
        ),
      );
      return exito(blob);
    } catch (error) {
      return fallo(mapeaError(error));
    }
  }
}
