/**
 * Las denuncias de reseñas: lo que los compradores marcan como inadecuado y la moderación resuelve.
 *
 * <p>La denuncia la crea quien compra (en la app, y opcionalmente en la web); aquí solo se revisa. Una
 * reseña denunciada varias veces es UNA fila con `numeroDeDenuncias` > 1: lo que importa a quien
 * modera es la reseña, no cada aviso suelto.
 */
export type EstadoDeDenuncia = 'OPEN' | 'DISMISSED' | 'ACTIONED';

export const ESTADOS_DE_DENUNCIA: readonly EstadoDeDenuncia[] = ['OPEN', 'DISMISSED', 'ACTIONED'];

export type MotivoDeDenuncia = 'SPAM' | 'OFFENSIVE' | 'NOT_RELATED' | 'PERSONAL_DATA' | 'OTHER';

export const MOTIVOS_DE_DENUNCIA: readonly MotivoDeDenuncia[] = [
  'SPAM',
  'OFFENSIVE',
  'NOT_RELATED',
  'PERSONAL_DATA',
  'OTHER',
];

/** Qué hace quien modera: ocultar la reseña (da la razón al denunciante) o descartar la denuncia. */
export type AccionSobreDenuncia = 'HIDE_REVIEW' | 'DISMISS';

export interface DenunciaDeResena {
  readonly id: string;
  readonly idDeResena: string;
  readonly idDeProducto: string;
  readonly producto: string;
  readonly textoDeLaResena: string;
  readonly autorDeLaResena: string;
  readonly motivo: string;
  readonly comentario: string;
  readonly numeroDeDenuncias: number;
  readonly estado: string;
  readonly creadaEl: string;
}

/** Solo una denuncia abierta admite resolución: las demás ya tienen decisión. */
export function admiteResolucion(denuncia: DenunciaDeResena): boolean {
  return denuncia.estado === 'OPEN';
}
