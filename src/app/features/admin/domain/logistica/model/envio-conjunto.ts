/**
 * Los paquetes compartidos: pedidos del mismo comprador y dirección que caben en una sola guía.
 *
 * <p>YunExpress cobra por guía, así que juntar ahorra a la tienda. Lo confirma siempre el administrador.
 */

/** Propuesto, juntado y esperando la guía, o con la guía común ya emitida. */
export type EstadoDeConjunto = 'PROPOSED' | 'JOINED' | 'ISSUED';

/** Por qué un pedido saldrá en más de un paquete. */
export type MotivoDeParticion = 'BUYER_CHOICE' | 'WEIGHT' | 'VALUE' | 'UNITS';

export interface PedidoDelConjunto {
  readonly pedidoId: string;
  readonly numero: string;
}

/** Los importes vienen formateados del servidor: aquí no se calcula ninguno. */
export interface GrupoDeEnvio {
  readonly pedidos: readonly PedidoDelConjunto[];
  readonly estado: EstadoDeConjunto;
  readonly pesoEnGramos: number;
  readonly valorDeclarado?: string;
  readonly costePorSeparado?: string;
  readonly costeJuntos?: string;
  readonly ahorro?: string;
  /** Sin fecha, el plazo aún no corre: no ha salido mercancía hacia el almacén. */
  readonly limite?: string;
}

export interface PedidoPartido extends PedidoDelConjunto {
  readonly motivo: MotivoDeParticion;
}

export interface EnviosConjuntos {
  /** Con el interruptor apagado no se puede juntar ni separar. */
  readonly activo: boolean;
  readonly grupos: readonly GrupoDeEnvio[];
  readonly partidos: readonly PedidoPartido[];
}

export const SIN_ENVIOS_CONJUNTOS: EnviosConjuntos = { activo: false, grupos: [], partidos: [] };

/** Lo que toca a esos pedidos. Un grupo cuenta si lleva al menos uno: los demás pueden estar en otra página. */
export function enviosDe(envios: EnviosConjuntos, pedidos: readonly string[]): EnviosConjuntos {
  const buscados = new Set(pedidos);
  return {
    activo: envios.activo,
    grupos: envios.grupos.filter((g) => g.pedidos.some((p) => buscados.has(p.pedidoId))),
    partidos: envios.partidos.filter((p) => buscados.has(p.pedidoId)),
  };
}

const MS_POR_HORA = 3_600_000;

/** Horas que faltan, redondeadas hacia arriba y nunca negativas; `null` si el plazo no corre. */
export function horasQueQuedan(limite: string | undefined, ahora: number): number | null {
  if (!limite) {
    return null;
  }
  return Math.max(0, Math.ceil((new Date(limite).getTime() - ahora) / MS_POR_HORA));
}
