import type { Locale } from './translations';

/**
 * El idioma de la interfaz que le toca a cada país. Tabla pura: quien tiene la región fija
 * (comprador con sesión o invitado) no elige idioma, lo marca su país.
 *
 * <p>Solo los países con idioma propio entre los ocho diccionarios; el resto del mundo, inglés.
 */
const IDIOMA_POR_PAIS: Readonly<Record<string, Locale>> = {
  ES: 'es', MX: 'es', CO: 'es', AR: 'es', CL: 'es', PE: 'es',
  FR: 'fr', LU: 'fr',
  DE: 'de', AT: 'de',
  IT: 'it',
  PT: 'pt', BR: 'pt',
  NL: 'nl', BE: 'nl',
  CN: 'zh', HK: 'zh',
};

export const IDIOMA_POR_DEFECTO_DEL_PAIS: Locale = 'en';

export function idiomaDelPais(codigo: string | null | undefined): Locale {
  const limpio = (codigo ?? '').trim().toUpperCase();
  return IDIOMA_POR_PAIS[limpio] ?? IDIOMA_POR_DEFECTO_DEL_PAIS;
}
