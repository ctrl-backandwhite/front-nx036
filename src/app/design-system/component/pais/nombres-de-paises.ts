/**
 * Los países ISO 3166-1 alfa-2 y sus nombres en cualquier idioma.
 *
 * <p>Los NOMBRES no están en los diccionarios de la interfaz: salen de `Intl.DisplayNames` en el idioma
 * activo, que es lo que evita sumar 249 textos a cada uno de los ocho diccionarios (el paquete inicial
 * está en el tope). La lista de CÓDIGOS sí es nuestra, porque el navegador no la expone.
 */
import { COUNTRIES } from '@shared/data/countries';

export const CODIGOS_ISO_DE_PAISES: readonly string[] = (
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
  'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT ' +
  'MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
  'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG ' +
  'UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
).split(' ');

/**
 * El nombre del país en el idioma dado. Cae a la lista interna y, en último caso, al propio código:
 * un nombre vacío en una opción sería peor que enseñar «ES».
 */
export function nombreDePaisEnIdioma(codigo: string, idioma: string): string {
  const mayusculas = codigo.toUpperCase();
  // Un código que no es ISO daría «Región desconocida»: peor que enseñar el propio código.
  if (!CODIGOS_ISO_DE_PAISES.includes(mayusculas)) {
    return COUNTRIES.find((c) => c.code === mayusculas)?.name ?? mayusculas;
  }
  try {
    const nombre = new Intl.DisplayNames([idioma], { type: 'region' }).of(mayusculas);
    if (nombre && nombre !== mayusculas) {
      return nombre;
    }
  } catch {
    // Idioma o código que el navegador no entiende: se cae al respaldo.
  }
  return COUNTRIES.find((c) => c.code === mayusculas)?.name ?? mayusculas;
}
