import { idiomaDelPais } from './idioma-del-pais';

/**
 * Qué enseña el selector de país y moneda, según quién mira. Regla PURA, sin Angular:
 *
 * <ul>
 *   <li>Sesión sin resolver: nada que aplicar todavía.
 *   <li>ADMIN: la lista completa y puede elegir.
 *   <li>Con sesión y cualquier otro rol: UNA región fija, la de su registro.
 *   <li>Sin sesión: UNA región fija, la del país detectado por la red (`/api/geo`).
 *   <li>Sin dato de país: sin región (se queda lo que hubiera) y sin lista.
 * </ul>
 */
export interface SesionParaRegion {
  readonly rol: string;
  readonly pais: string;
  readonly moneda: string | null;
}

export interface GeoVisitante {
  readonly pais: string | null;
  readonly moneda: string | null;
}

export interface EntradaDeVista {
  readonly resuelta: boolean;
  readonly sesion: SesionParaRegion | null;
  readonly geo: GeoVisitante;
}

export type VistaDeRegion =
  | { readonly tipo: 'pendiente' }
  | { readonly tipo: 'lista' }
  | { readonly tipo: 'sin-region' }
  | {
      readonly tipo: 'fija';
      readonly pais: string;
      /** `null` = el servidor no la dio: no se toca la moneda activa. */
      readonly moneda: string | null;
      readonly idioma: string;
    };

export function decideVista(entrada: EntradaDeVista): VistaDeRegion {
  if (!entrada.resuelta) {
    return { tipo: 'pendiente' };
  }
  const sesion = entrada.sesion;
  if (sesion?.rol === 'ADMIN') {
    return { tipo: 'lista' };
  }
  const origen = sesion
    ? { pais: sesion.pais, moneda: sesion.moneda }
    : { pais: entrada.geo.pais, moneda: entrada.geo.moneda };
  const pais = (origen.pais ?? '').trim().toUpperCase();
  if (pais.length !== 2) {
    return { tipo: 'sin-region' };
  }
  return { tipo: 'fija', pais, moneda: origen.moneda || null, idioma: idiomaDelPais(pais) };
}

/** La bandera sale del código ISO-2: dos «indicadores regionales» Unicode. Cualquier otra cosa, vacío. */
export function banderaDe(codigo: string): string {
  const limpio = codigo.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(limpio)) {
    return '';
  }
  return String.fromCodePoint(...[...limpio].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** El nombre del país en el idioma activo; si el navegador no lo sabe, el propio código. */
export function nombreDelPais(codigo: string, idioma: string): string {
  const limpio = codigo.trim().toUpperCase();
  try {
    return new Intl.DisplayNames([idioma], { type: 'region' }).of(limpio) ?? limpio;
  } catch {
    return limpio;
  }
}
