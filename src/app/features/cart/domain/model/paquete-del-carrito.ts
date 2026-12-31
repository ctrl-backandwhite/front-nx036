/** El paquete de la cesta tal y como va, según el servidor. */
export interface Paquete {
  /** Lo que factura el transportista por el pedido entero: el peso real o el volumétrico. */
  readonly pesoGramos: number;
  /** Lo que admite un paquete: donde la barra se llena. */
  readonly capacidadGramos: number;
  readonly envioGratis: boolean;
  /** Lo que se paga de envío, ya escrito por el backend. */
  readonly envio: string;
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

/** La barra, de 0 a 100: se llena con el peso de un paquete y de ahí en adelante se queda llena. */
export function porcentajeLleno(paquete: Paquete): number {
  if (paquete.capacidadGramos <= 0) {
    return 100;
  }
  return Math.min(100, Math.max(0, Math.round((paquete.pesoGramos / paquete.capacidadGramos) * 100)));
}

/**
 * «2.117 g», siempre en gramos: el redondeo a kilos de `formateaPeso` diría «2 kg» tanto de 1.960 como de 2.040.
 */
export function escribeGramos(gramos: number, idioma: string): string {
  return `${gramos.toLocaleString(idioma, { useGrouping: true })} g`;
}
