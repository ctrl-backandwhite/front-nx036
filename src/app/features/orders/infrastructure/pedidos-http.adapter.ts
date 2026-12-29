import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/http/api.service';
import { IvaDto, aIva } from '@shared/data/iva';
import { Result, mapea } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { identificaTransportista } from '@shared/data/transportistas';
import {
  DireccionDePedido,
  EstadoDePedido,
  LineaDePedido,
  MetodoDePago,
  Pedido,
  ResumenDePedido,
} from '../domain/model/pedido';
import { CriterioDePedidos, PaginaDePedidos } from '../domain/model/criterio-de-pedidos';
import { CancelacionDePedidoPort, PedidosPort } from '../domain/port/pedidos.port';

/** La forma en que el BACKEND habla. Vive aquí y no sale de este fichero. */
interface DireccionDto {
  fullName: string;
  phone?: string;
  line1: string;
  houseNumber?: string | null;
  line2?: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
}

interface LineaDto {
  id: string;
  productTitle: string;
  variantName?: string;
  imageUrl?: string;
  quantity: number;
  unitPriceFormatted?: string;
  lineTotalFormatted?: string;
}

interface ResumenDto {
  id: string;
  orderNumber: string;
  status: EstadoDePedido;
  paymentMethod?: MetodoDePago;
  cancellable?: boolean;
  totalFormatted?: string;
  itemCount: number;
  placedAt: string;
}

interface PaginaDto {
  items?: ResumenDto[] | null;
  page: number;
  totalElements: number;
  totalPages: number;
  years?: number[] | null;
}

interface PedidoDto {
  id: string;
  orderNumber: string;
  status: EstadoDePedido;
  paymentMethod?: MetodoDePago;
  cancellable?: boolean;
  /** Si el pedido tiene factura (también la de un pedido cancelado que se llegó a cobrar). Ausente en backends antiguos. */
  invoiceAvailable?: boolean;
  subtotalFormatted?: string;
  shippingFormatted?: string;
  taxFormatted?: string;
  saleTax?: IvaDto;
  customsDuty?: string | number;
  customsDutyFormatted?: string;
  discountFormatted?: string;
  totalFormatted?: string;
  discount?: string;
  /** «Descuento por tu compra». Ausente en backends antiguos. */
  purchaseDiscount?: string | number;
  purchaseDiscountFormatted?: string;
  shippingAddress?: DireccionDto;
  notes?: string;
  trackingCarrier?: string;
  trackingNumber?: string;
  /** Números de los pedidos que comparten el paquete. Ausente en backends antiguos. */
  travelsWith?: string[] | null;
  placedAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  items: LineaDto[];
}

/**
 * Se pinta lo que el backend ya formateó, y nada más.
 *
 * <p>El front de React tenía aquí un respaldo que CONVERTÍA la cifra canónica en dólares a la moneda
 * activa cuando el importe formateado no venía. Ese respaldo no viaja: la norma del proyecto es que los
 * importes los calcula el servidor, y una conversión hecha en el navegador enseña un número distinto del
 * que se cobra en cuanto el tipo de cambio del cliente y el del servidor no coinciden. Sin importe
 * formateado se pinta un guion, que dice la verdad.
 */
function importe(formateado?: string): string {
  return formateado ?? '';
}

function aDireccion(dto: DireccionDto): DireccionDePedido {
  return {
    nombreCompleto: dto.fullName,
    telefono: dto.phone,
    linea1: dto.line1,
    numero: dto.houseNumber ?? undefined,
    linea2: dto.line2,
    ciudad: dto.city,
    provincia: dto.state,
    codigoPostal: dto.postalCode,
    pais: dto.country,
  };
}

function aLinea(dto: LineaDto): LineaDePedido {
  return {
    id: dto.id,
    titulo: dto.productTitle,
    variante: dto.variantName,
    imagenUrl: dto.imageUrl,
    cantidad: dto.quantity,
    precioUnitarioFormateado: importe(dto.unitPriceFormatted),
    totalDeLineaFormateado: importe(dto.lineTotalFormatted),
  };
}

function aResumen(dto: ResumenDto): ResumenDePedido {
  return {
    id: dto.id,
    numero: dto.orderNumber,
    estado: dto.status,
    metodoDePago: dto.paymentMethod,
    cancelable: !!dto.cancellable,
    totalFormateado: importe(dto.totalFormatted),
    articulos: dto.itemCount,
    realizadoEl: dto.placedAt,
  };
}

function aPedido(dto: PedidoDto): Pedido {
  return {
    id: dto.id,
    numero: dto.orderNumber,
    estado: dto.status,
    metodoDePago: dto.paymentMethod,
    cancelable: !!dto.cancellable,
    conFactura: dto.invoiceAvailable,
    subtotalFormateado: importe(dto.subtotalFormatted),
    envioFormateado: importe(dto.shippingFormatted),
    // Igual que el descuento: el backend manda «0» cuando no hay arancel (todo destino fuera de la UE),
    // y una fila a cero haría pensar que se cobró algo.
    arancelFormateado: Number(dto.customsDuty ?? 0) > 0 ? importe(dto.customsDutyFormatted) : '',
    impuestosFormateado: importe(dto.taxFormatted),
    iva: aIva(dto.saleTax),
    // El descuento solo se enseña si de verdad lo hubo: el backend manda «0» cuando no aplica y una
    // línea «Descuento −0,00 €» hace pensar que se perdió una promoción por el camino.
    descuentoFormateado: Number(dto.discount ?? 0) > 0 ? importe(dto.discountFormatted) : '',
    descuentoPorLaCompraFormateado:
      Number(dto.purchaseDiscount ?? 0) > 0 ? importe(dto.purchaseDiscountFormatted) : '',
    totalFormateado: importe(dto.totalFormatted),
    direccionDeEnvio: dto.shippingAddress ? aDireccion(dto.shippingAddress) : undefined,
    notas: dto.notes,
    idDeTransportista: identificaTransportista(dto.trackingCarrier),
    numeroDeSeguimiento: dto.trackingNumber,
    viajaCon: dto.travelsWith ?? [],
    realizadoEl: dto.placedAt,
    enviadoEl: dto.shippedAt,
    entregadoEl: dto.deliveredAt,
    canceladoEl: dto.cancelledAt,
    lineas: (dto.items ?? []).map(aLinea),
  };
}

/**
 * Los pedidos contra nuestro backend.
 *
 * <p>Implementa dos puertos porque los dos se resuelven contra el mismo servicio; lo que importa es que
 * quien los consume vea contratos pequeños. No lleva `providedIn: 'root'`: se registra en
 * `orders.providers.ts`.
 */
@Injectable()
export class PedidosHttpAdapter implements PedidosPort, CancelacionDePedidoPort {
  private readonly api = inject(ApiService);

  async pagina(
    criterio: CriterioDePedidos,
    pagina: number,
    tamano: number,
    zona: string,
  ): Promise<Result<PaginaDePedidos, AppError>> {
    // Con `page` el backend pagina y filtra; sin él devolvería la lista entera, que es lo que sigue usando
    // la app móvil. Los filtros vacíos no viajan: el ApiService descarta los valores en blanco.
    const respuesta = await this.api.get<PaginaDto>('/me/orders', {
      page: pagina,
      size: tamano,
      q: criterio.texto.trim(),
      status: criterio.estado,
      year: criterio.ano,
      month: criterio.mes,
      day: criterio.dia,
      from: criterio.desde,
      to: criterio.hasta,
      tz: zona,
    });
    return mapea(respuesta, (dto) => ({
      items: (dto?.items ?? []).map(aResumen),
      pagina: dto?.page ?? pagina,
      total: dto?.totalElements ?? 0,
      totalDePaginas: dto?.totalPages ?? 0,
      anos: (dto?.years ?? []).map(String),
    }));
  }

  async consulta(id: string, idioma: string): Promise<Result<Pedido, AppError>> {
    const respuesta = await this.api.get<PedidoDto>(`/me/orders/${id}`, { lang: idioma });
    return mapea(respuesta, aPedido);
  }

  async cancela(id: string, idioma: string): Promise<Result<void, AppError>> {
    // El idioma va en la consulta y no en el cuerpo porque así lo espera el backend: el cuerpo de esta
    // llamada es vacío a propósito. Adónde va el dinero no se manda: siempre al método original.
    const respuesta = await this.api.post<unknown>(
      `/me/orders/${id}/cancel?lang=${encodeURIComponent(idioma)}`,
    );
    return mapea(respuesta, () => undefined);
  }
}
