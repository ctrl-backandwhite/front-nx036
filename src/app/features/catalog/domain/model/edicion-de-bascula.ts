import { VarianteDeProducto } from './producto';

/**
 * Las reglas del editor de la báscula: el borrador, las operaciones en lote y qué se manda al guardar.
 *
 * <p>Se trabaja en las unidades que se VEN —gramos y centímetros— y solo al guardar se pasa a milímetros.
 */

export const PESO_MAXIMO_G = 100_000;
export const MEDIDA_MAXIMA_CM = 1_000;

export type CampoDeBascula = 'peso' | 'largo' | 'ancho' | 'alto';
export type OperacionDeBascula = 'sumar' | 'restar' | 'poner' | 'cambiar';

export interface FilaDeBascula {
  readonly id: string;
  /** Gramos. */
  readonly peso: number | null;
  /** Centímetros, con un decimal como mucho: un milímetro es lo más fino que se guarda. */
  readonly largo: number | null;
  readonly ancho: number | null;
  readonly alto: number | null;
}

export type MedidasEnCm = Pick<FilaDeBascula, 'largo' | 'ancho' | 'alto'>;

export interface MedidasEnMm {
  readonly largoMm: number | null;
  readonly anchoMm: number | null;
  readonly altoMm: number | null;
}

export interface CambioDeVariante extends MedidasEnMm {
  readonly id: string;
  readonly pesoGramos: number | null;
}

/** Lo que viaja al guardar: solo lo cambiado, con sus valores FINALES. */
export interface CambioDeMedidas {
  readonly paquete?: MedidasEnMm;
  readonly variantes: readonly CambioDeVariante[];
}

export interface PeticionEnLote {
  readonly campo: CampoDeBascula;
  readonly operacion: OperacionDeBascula;
  readonly valor: number;
  /** Solo en «cambiar»: el valor que se busca. */
  readonly buscado?: number | null;
}

export interface ResultadoEnLote {
  readonly filas: readonly FilaDeBascula[];
  readonly cambiadas: number;
  /** Las que quedarían fuera de límites. Si hay alguna, no se cambia NINGUNA. */
  readonly imposibles: number;
}

const enCm = (mm?: number | null): number | null => (mm != null && mm > 0 ? mm / 10 : null);
const enMm = (cm: number | null): number | null => (cm === null ? null : Math.round(cm * 10));

export function medidasEnCm(medidas: Partial<MedidasEnMm>): MedidasEnCm {
  return { largo: enCm(medidas.largoMm), ancho: enCm(medidas.anchoMm), alto: enCm(medidas.altoMm) };
}

export function medidasEnMm(medidas: MedidasEnCm): MedidasEnMm {
  return { largoMm: enMm(medidas.largo), anchoMm: enMm(medidas.ancho), altoMm: enMm(medidas.alto) };
}

export function filaDe(variante: VarianteDeProducto): FilaDeBascula {
  const peso = variante.pesoGramos;
  return {
    id: variante.id,
    peso: peso != null && peso > 0 ? peso : null,
    ...medidasEnCm(variante),
  };
}

/** ¿Vale este número en esta columna? El peso es obligatorio; una medida puede quedar vacía. */
export function valorValido(campo: CampoDeBascula, valor: number | null): boolean {
  if (campo === 'peso') {
    return valor !== null && Number.isInteger(valor) && valor >= 1 && valor <= PESO_MAXIMO_G;
  }
  return valor === null || medidaValida(valor);
}

export function medidaValida(valor: number | null): boolean {
  return valor !== null && Number.isFinite(valor) && Math.round(valor * 10) >= 1 && valor <= MEDIDA_MAXIMA_CM;
}

/**
 * Aplica una operación a las filas elegidas.
 *
 * <p>Sumar o restar salta las celdas vacías: no hay de dónde partir. Y es todo o nada, porque dejar unas filas
 * cambiadas y otras no obligaría a averiguar cuáles antes de repetirla.
 */
export function aplicaEnLote(
  filas: readonly FilaDeBascula[],
  elegidas: ReadonlySet<string>,
  peticion: PeticionEnLote,
): ResultadoEnLote {
  let cambiadas = 0;
  let imposibles = 0;
  const resultado = filas.map((fila) => {
    const antes = fila[peticion.campo];
    const despues = elegidas.has(fila.id) ? calcula(antes, peticion) : antes;
    if (despues === antes) {
      return fila;
    }
    if (!valorValido(peticion.campo, despues)) {
      imposibles++;
      return fila;
    }
    cambiadas++;
    return { ...fila, [peticion.campo]: despues };
  });
  return imposibles > 0
    ? { filas, cambiadas: 0, imposibles }
    : { filas: resultado, cambiadas, imposibles };
}

function calcula(antes: number | null, { operacion, valor, buscado }: PeticionEnLote): number | null {
  switch (operacion) {
    case 'poner':
      return redondea(valor);
    case 'cambiar':
      return antes !== null && antes === buscado ? redondea(valor) : antes;
    case 'sumar':
      return antes === null ? null : redondea(antes + valor);
    case 'restar':
      return antes === null ? null : redondea(antes - valor);
  }
}

/** A un decimal: 0,1 + 0,2 no puede acabar escrito en la celda como 0,30000000000000004. */
function redondea(valor: number): number {
  return Math.round(valor * 10) / 10;
}

const CAMPOS: readonly CampoDeBascula[] = ['peso', 'largo', 'ancho', 'alto'];

export function filasCambiadas(
  originales: readonly FilaDeBascula[],
  actuales: readonly FilaDeBascula[],
): readonly FilaDeBascula[] {
  const porId = new Map(originales.map((fila) => [fila.id, fila]));
  return actuales.filter((fila) => CAMPOS.some((campo) => fila[campo] !== porId.get(fila.id)?.[campo]));
}

export function filaValida(fila: FilaDeBascula): boolean {
  return CAMPOS.every((campo) => valorValido(campo, fila[campo]));
}

export function cambioDe(fila: FilaDeBascula): CambioDeVariante {
  return { id: fila.id, pesoGramos: fila.peso, ...medidasEnMm(fila) };
}
