import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/http/api.service';
import { Result, mapea } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { ItemACotizar } from '../domain/model/cotizacion-de-carrito';
import { EfectoEnElEnvio, PaqueteDelCarrito } from '../domain/model/paquete-del-carrito';
import { PaqueteDelCarritoPort } from '../domain/port/paquete-del-carrito.port';

interface PaqueteDto {
  weightGrams: number;
  parcels: number;
  freeGrams: number;
  capacityGrams: number;
  freeShipping: boolean;
  shippingFormatted: string;
  sameCostGrams?: number | null;
}

interface SugerenciaDto {
  id: string;
  slug: string;
  title: string;
  image?: string | null;
  weightGrams?: number | null;
  hasVariants?: boolean;
  shippingEffect?: EfectoEnElEnvio;
  shippingDeltaFormatted?: string | null;
  dutyDeltaFormatted?: string | null;
  motivo?: string;
}

interface RespuestaDto {
  parcel?: PaqueteDto | null;
  items?: SugerenciaDto[];
}

/** El paquete de la cesta contra el backend. Los importes llegan escritos; aquí solo cambian de nombre. */
@Injectable()
export class PaqueteDelCarritoHttpAdapter implements PaqueteDelCarritoPort {
  private readonly api = inject(ApiService);

  async consulta(
    items: readonly ItemACotizar[],
    idioma: string,
  ): Promise<Result<PaqueteDelCarrito | null, AppError>> {
    const respuesta = await this.api.post<RespuestaDto>('/catalog/cart-suggestions', {
      items: items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId || undefined,
        quantity: item.cantidad,
      })),
      lang: idioma,
    });
    return mapea(respuesta, (dto) => {
      const p = dto?.parcel;
      if (!p) {
        return null;
      }
      return {
        paquete: {
          pesoGramos: p.weightGrams,
          paquetes: p.parcels,
          gramosLibres: p.freeGrams,
          capacidadGramos: p.capacityGrams,
          envioGratis: p.freeShipping,
          envio: p.shippingFormatted,
          gramosSinPagarMas: p.sameCostGrams ?? null,
        },
        caben: (dto.items ?? []).flatMap((s) =>
          // Sin efecto no hay nada comprobado que prometer.
          s.shippingEffect
            ? [
                {
                  id: s.id,
                  slug: s.slug,
                  titulo: s.title,
                  imagen: s.image ?? undefined,
                  pesoGramos: s.weightGrams ?? 0,
                  conVariantes: s.hasVariants === true,
                  efecto: s.shippingEffect,
                  diferencia: s.shippingDeltaFormatted ?? undefined,
                  sinArancelExtra: s.motivo === 'DUTY',
                  arancelExtra: s.dutyDeltaFormatted ?? undefined,
                },
              ]
            : [],
        ),
      };
    });
  }
}
