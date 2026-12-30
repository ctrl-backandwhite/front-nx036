import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/http/api.service';
import { IvaDto, aIva } from '@shared/data/iva';
import { Result, mapea } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import {
  CotizacionDeEnvio,
  MotivoDeBloqueoDeEnvio,
  OpcionDeEnvio,
  PaisDeEnvio,
  RegionDeEnvio,
  TipoDeLinea,
} from '../domain/model/cotizacion-de-envio';
import { CoberturaDeEnvioPort, EnvioPort, PeticionDeEnvio } from '../domain/port/envio.port';

interface OpcionDto {
  code: string;
  amountUsdCents: number;
  amountFormatted: string;
  /** Lo que se paga por la opción. Ausente en un servidor anterior al 19-nov-2026. */
  netAmountFormatted?: string;
  carrier?: string;
  lineType?: string;
  etaMinDays: number;
  etaMaxDays: number;
}

interface LineaCotizadaDto {
  productId: string;
  variantId?: string | null;
  quantity: number;
  unitFormatted?: string;
  lineTotalFormatted?: string;
}

interface CotizacionDto {
  supported: boolean;
  subtotalFormatted?: string;
  items?: LineaCotizadaDto[];
  shippingFormatted?: string;
  shippingNetFormatted?: string;
  customsHandlingFormatted?: string;
  customsHandlingUsdCents?: number;
  customsNetFormatted?: string;
  saleTax?: IvaDto;
  totalFormatted?: string;
  totalUsdCents?: number;
  discountCents?: number;
  discountFormatted?: string;
  purchaseDiscountUsdCents?: number;
  purchaseDiscountFormatted?: string;
  customsThresholdExceeded?: boolean;
  customsBlocked?: boolean;
  customsLimit?: string;
  customsBlockedByItem?: boolean;
  parcelCount?: number;
  taxMode?: string;
  etaMinDays?: number;
  etaMaxDays?: number;
  couponCode?: string;
  couponError?: string;
  options?: OpcionDto[];
  selectedShippingOptionCode?: string;
  selectedShippingCarrier?: string;
  shippingBlockedReason?: string;
}

const TIPOS_DE_LINEA: Readonly<Record<string, TipoDeLinea>> = {
  ROPA: 'ropa',
  GENERAL: 'general',
  CON_BATERIA: 'con-bateria',
  MIXTA: 'mixta',
  DESCONOCIDA: 'desconocida',
};

const MOTIVOS_DE_BLOQUEO: Readonly<Record<string, MotivoDeBloqueoDeEnvio>> = {
  PRODUCTO_SIN_PARTIDA: 'producto-sin-partida',
  SIN_CANAL_ADMISIBLE: 'sin-canal-admisible',
};

function aOpcion(dto: OpcionDto): OpcionDeEnvio {
  return {
    codigo: dto.code,
    idDeTransportista: dto.carrier || undefined,
    tipoDeLinea: dto.lineType ? TIPOS_DE_LINEA[dto.lineType] : undefined,
    importeParaComparar: dto.amountUsdCents,
    importeFormateado: dto.netAmountFormatted ?? dto.amountFormatted,
    diasMinimos: dto.etaMinDays,
    diasMaximos: dto.etaMaxDays,
  };
}

/**
 * La cotización de envío contra nuestro backend.
 *
 * <p>Se manda el destino, la cesta, el cupón y la forma de envío EN UNA sola petición, y vuelve el
 * desglose entero ya escrito. Es lo que hace que el total del pago sea el total que se cobra.
 */
@Injectable()
export class EnvioHttpAdapter implements EnvioPort {
  private readonly api = inject(ApiService);

  async cotiza(peticion: PeticionDeEnvio): Promise<Result<CotizacionDeEnvio, AppError>> {
    const respuesta = await this.api.post<CotizacionDto>('/shipping/quote', {
      country: peticion.pais,
      region: peticion.region || undefined,
      items: peticion.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId || undefined,
        quantity: item.cantidad,
      })),
      couponCode: peticion.codigoDeCupon || undefined,
      shippingOptionCode: peticion.opcionDeEnvio || undefined,
      shippingCarrier: peticion.transportistaDeEnvio || undefined,
    });
    return mapea(respuesta, (dto) => ({
      cubierto: dto.supported === true,
      envioFormateado: dto.shippingFormatted,
      envioNetoFormateado: dto.shippingNetFormatted,
      recargoDeAduanaFormateado: dto.customsHandlingFormatted,
      recargoDeAduanaCentimos: dto.customsHandlingUsdCents,
      aranceLNetoFormateado: dto.customsNetFormatted,
      subtotalFormateado: dto.subtotalFormatted || undefined,
      lineas: (dto.items ?? []).map((linea) => ({
        productId: linea.productId,
        variantId: linea.variantId ?? undefined,
        cantidad: linea.quantity,
        unitarioFormateado: linea.unitFormatted,
        totalDeLineaFormateado: linea.lineTotalFormatted,
      })),
      iva: aIva(dto.saleTax),
      totalFormateado: dto.totalFormatted,
      totalCentimosUsd: dto.totalUsdCents,
      descuentoCentimos: dto.discountCents,
      descuentoFormateado: dto.discountFormatted,
      descuentoPorLaCompraCentimos: dto.purchaseDiscountUsdCents,
      descuentoPorLaCompraFormateado: dto.purchaseDiscountFormatted || undefined,
      umbralDeAduanaSuperado: dto.customsThresholdExceeded,
      aduanaBloqueada: dto.customsBlocked,
      limiteDeAduana: dto.customsLimit,
      bloqueadoPorUnArticulo: dto.customsBlockedByItem,
      paquetes: dto.parcelCount,
      impuestosAlRecibir: dto.taxMode === 'DDU',
      diasMinimos: dto.etaMinDays,
      diasMaximos: dto.etaMaxDays,
      codigoDeCupon: dto.couponCode,
      errorDeCupon: dto.couponError,
      opciones: (dto.options ?? []).map(aOpcion),
      opcionCotizada: dto.selectedShippingOptionCode,
      transportistaCotizado: dto.selectedShippingCarrier || undefined,
      motivoDeBloqueo: dto.shippingBlockedReason
        ? MOTIVOS_DE_BLOQUEO[dto.shippingBlockedReason]
        : undefined,
    }));
  }
}

/** Adónde se puede enviar y qué provincias tiene cada país. */
@Injectable()
export class CoberturaDeEnvioHttpAdapter implements CoberturaDeEnvioPort {
  private readonly api = inject(ApiService);

  async paises(): Promise<Result<readonly PaisDeEnvio[], AppError>> {
    const respuesta = await this.api.get<{ countryCode: string; countryName: string }[]>(
      '/shipping/countries',
    );
    return mapea(respuesta, (lista) =>
      (lista ?? []).map((pais) => ({ codigo: pais.countryCode, nombre: pais.countryName })),
    );
  }

  async regiones(pais: string): Promise<Result<readonly RegionDeEnvio[], AppError>> {
    const respuesta = await this.api.get<{ code: string; name: string }[]>('/shipping/regions', {
      country: pais,
    });
    return mapea(respuesta, (lista) =>
      (lista ?? []).map((region) => ({ codigo: region.code, nombre: region.name })),
    );
  }
}
