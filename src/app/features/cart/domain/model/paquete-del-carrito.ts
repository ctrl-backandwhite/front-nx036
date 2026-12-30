/** El paquete de la cesta tal y como va, según el servidor. */
export interface Paquete {
  /** Lo que factura el transportista por el pedido entero: el peso real o el volumétrico. */
  readonly pesoGramos: number;
  /** Lo que aún cabe. Si por dentro sale en varias cajas, en la que tiene más sitio; al comprador no se le dice. */
  readonly gramosLibres: number;
  readonly capacidadGramos: number;
  readonly envioGratis: boolean;
  /** Lo que se paga de envío, ya escrito por el backend. */
  readonly envio: string;
  /** Lo que se puede añadir por el MISMO precio. Nulo donde cada gramo cuenta. */
  readonly gramosSinPagarMas: number | null;
}

/** Qué pasa con lo que se paga de envío al añadir el producto. */
export type EfectoEnElEnvio = 'SIGUE_GRATIS' | 'QUEDA_GRATIS' | 'IGUAL' | 'SUBE' | 'BAJA';

/** Un producto que cabe, con su efecto ya comprobado por el servidor contra el cálculo del pago. */
export interface ProductoQueCabe {
  readonly id: string;
  readonly slug: string;
  readonly titulo: string;
  readonly imagen?: string;
  readonly pesoGramos: number;
  /** Hay que elegir talla o color: no se puede añadir de un toque. */
  readonly conVariantes: boolean;
  readonly efecto: EfectoEnElEnvio;
  /** Cuánto sube o baja el envío, ya escrito y sin signo. */
  readonly diferencia?: string;
  /** Comparte línea de aduana con la cesta. */
  readonly sinArancelExtra: boolean;
  /** Cuánto sube el arancel que se paga, ya escrito. */
  readonly arancelExtra?: string;
}

export interface PaqueteDelCarrito {
  readonly paquete: Paquete;
  readonly caben: readonly ProductoQueCabe[];
}

/** Cuánto va ocupado, de 0 a 100, el paquete con más sitio: es donde entraría lo que se añada. */
export function porcentajeOcupado(paquete: Paquete): number {
  if (paquete.capacidadGramos <= 0) {
    return 100;
  }
  const ocupado = paquete.capacidadGramos - paquete.gramosLibres;
  return Math.min(100, Math.max(0, Math.round((ocupado / paquete.capacidadGramos) * 100)));
}

/**
 * «1.930 g», siempre en gramos.
 *
 * <p>Aquí no vale el redondeo a kilos de `formateaPeso`: 1.960 g libres se leerían «2 kg», y quien añada algo de
 * dos kilos abriría otro paquete.
 */
export function escribeGramos(gramos: number, idioma: string): string {
  return `${gramos.toLocaleString(idioma, { useGrouping: true })} g`;
}
