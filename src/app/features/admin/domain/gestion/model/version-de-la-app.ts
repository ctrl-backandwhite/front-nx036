/**
 * La versión de la app móvil que el panel publica: cuál es la última y cuál la mínima.
 *
 * <p>Los dos números NO hacen lo mismo. La ÚLTIMA solo AVISA: quien tenga una anterior ve «hay una
 * versión nueva» y puede seguir usando la app. La MÍNIMA OBLIGA: por debajo de ella la app deja de
 * funcionar hasta que se actualice. Por eso la mínima nunca puede pasar de la última —obligaría a
 * actualizar a una versión que todavía no existe— y por eso se cambia con cuidado.
 */
export interface VersionDeLaApp {
  readonly plataforma: string;
  readonly ultima: number;
  readonly minima: number;
  /** Ficha de la app en la tienda a la que lleva el aviso. */
  readonly enlace: string;
}

/** Los fallos de campo que el dominio sabe nombrar; la pantalla los traduce a texto. */
export type FalloDeVersion = 'ultima-invalida' | 'minima-invalida' | 'minima-mayor' | 'enlace-invalido';

export const PLATAFORMA_ANDROID = 'android';

const esEnteroNoNegativo = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0;

/** Un enlace de tienda tiene que ser https: el aviso lo abre el usuario y no se envía por canal inseguro. */
export function esEnlaceHttps(texto: string): boolean {
  try {
    return new URL(texto.trim()).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Misma validación que el backend: enteros ≥ 0, mínima ≤ última y enlace https. */
export function fallosDeVersion(
  ultima: number | null,
  minima: number | null,
  enlace: string,
): readonly FalloDeVersion[] {
  const fallos: FalloDeVersion[] = [];
  if (!esEnteroNoNegativo(ultima)) {
    fallos.push('ultima-invalida');
  }
  if (!esEnteroNoNegativo(minima)) {
    fallos.push('minima-invalida');
  } else if (esEnteroNoNegativo(ultima) && minima > ultima) {
    fallos.push('minima-mayor');
  }
  if (!esEnlaceHttps(enlace)) {
    fallos.push('enlace-invalido');
  }
  return fallos;
}
