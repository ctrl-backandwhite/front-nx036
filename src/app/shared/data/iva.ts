/**
 * Qué pasa con el IVA de un importe. Lo decide el servidor según el país.
 *
 * <p>`incluido`: va dentro del precio y no se suma en ningún sitio. `al-recibir`: no está en el total; lo paga quien
 * recibe el paquete, y el importe es una estimación. `ninguno`: no lo hay, o es un pedido antiguo que lo sumó aparte.
 */
export interface Iva {
  readonly modo: 'incluido' | 'al-recibir' | 'ninguno';
  /** El porcentaje («19»). Solo cuando se paga al recibir. */
  readonly tasa?: number;
  /** Al recibir, la estimación. Con el IVA incluido, cuánto del precio es IVA: solo llega a quien administra. */
  readonly importeFormateado?: string;
}

export interface IvaDto {
  mode?: string;
  rateBps?: number;
  amountFormatted?: string | null;
}

const MODOS: Readonly<Record<string, Iva['modo']>> = {
  INCLUDED: 'incluido',
  ON_DELIVERY: 'al-recibir',
};

/** El porcentaje como se escribe en ese idioma («19,5»). */
export function tasaLegible(iva: Iva | undefined, idioma: string): string {
  return iva?.tasa?.toLocaleString(idioma) ?? '';
}

export function aIva(dto: IvaDto | null | undefined): Iva {
  const puntosBasicos = dto?.rateBps ?? 0;
  return {
    modo: MODOS[dto?.mode ?? ''] ?? 'ninguno',
    tasa: puntosBasicos > 0 ? puntosBasicos / 100 : undefined,
    importeFormateado: dto?.amountFormatted || undefined,
  };
}
