import { Iva } from '@shared/data/iva';

/**
 * El desglose del pedido para un destino concreto: envío, aranceles, impuesto y total.
 *
 * <p>REGLA DURA DEL PROYECTO: todo esto lo calcula el SERVIDOR y llega ya escrito. Aquí no hay una sola
 * operación aritmética con dinero, ni siquiera «para enseñar un aproximado». El envío lleva su IVA y su
 * redondeo, así que el total de una opción más cara no se puede obtener sumando la diferencia en el
 * navegador; y un aproximado que después sube es la forma más rápida de perder la venta.
 *
 * <p>Los pocos campos numéricos que llegan existen para DECIDIR, no para pintar: si hay línea que
 * enseñar, y si el saldo del monedero alcanza.
 */

/**
 * Una forma de envío entre las que se puede elegir.
 *
 * <p>`codigo` es el canal del transportista: viaja de vuelta al pagar para emitir la guía por el mismo
 * canal que se cotizó, pero NO se le enseña a quien compra —«FZZXR» no le dice nada a nadie—.
 */
/**
 * Qué clase de mercancía lleva el canal. `desconocida` no debería llegar a pantalla: significa que el
 * servidor no pudo clasificar la regla del canal, y entonces no se nombra.
 */
export type TipoDeLinea = 'ropa' | 'general' | 'con-bateria' | 'mixta' | 'desconocida';

export interface OpcionDeEnvio {
  readonly codigo: string;
  /**
   * El transportista como IDENTIFICADOR («YUNEXPRESS», «FOURPX»), no como nombre. Viaja de vuelta junto
   * al código porque dos transportistas pueden usar el mismo código de canal, y casar solo por código
   * puede dar la opción del otro. En pantalla se pinta como un icono, nunca con su nombre. Ausente en cotizaciones de un servidor que aún no lo manda.
   */
  readonly idDeTransportista?: string;
  /** La clase de línea del canal. Es lo que le dice a quien compra qué admite su paquete. */
  readonly tipoDeLinea?: TipoDeLinea;
  /**
   * Solo para comparar entre opciones y nombrarlas: la tarifa ÍNTEGRA. Con la bolsa de envío dos opciones
   * pueden quedar las dos a cero, y aun así una sigue siendo «la más barata».
   */
  readonly importeParaComparar: number;
  /** Lo que se PAGA por esta opción, con la bolsa de envío ya descontada: el mismo importe del resumen. */
  readonly importeFormateado: string;
  readonly diasMinimos: number;
  readonly diasMaximos: number;
}

/** Una línea de la cesta con el precio de ESE destino. La cantidad dice para cuántas unidades vale. */
export interface LineaCotizada {
  readonly productId: string;
  readonly variantId?: string;
  readonly cantidad: number;
  readonly unitarioFormateado?: string;
  readonly totalDeLineaFormateado?: string;
}

export interface CotizacionDeEnvio {
  /** Falso cuando el transportista no cubre ese destino: entonces no hay pedido posible. */
  readonly cubierto: boolean;
  readonly envioFormateado?: string;
  /** Lo que se paga de porte con la subvención ya descontada. Llega siempre, aunque sea cero. */
  readonly envioNetoFormateado?: string;
  readonly recargoDeAduanaFormateado?: string;
  /** Céntimos del recargo de aduana. Solo para saber si hay línea que enseñar. */
  readonly recargoDeAduanaCentimos?: number;
  /** Lo que se paga de arancel con su subvención ya descontada. */
  readonly aranceLNetoFormateado?: string;
  /** Los productos con el IVA del país de ENTREGA, que puede no ser el del catálogo. */
  readonly subtotalFormateado?: string;
  readonly lineas?: readonly LineaCotizada[];
  /** Dentro de los importes, o al recibir con su estimación, que NO está en `totalFormateado`. */
  readonly iva?: Iva;
  readonly totalFormateado?: string;
  /**
   * Total del pedido en céntimos de DÓLAR.
   *
   * <p>Va además del formateado porque es lo único con lo que se puede comparar el saldo del monedero,
   * que llega en la misma unidad. Sin él, decidir si el saldo alcanza obligaría al navegador a convertir
   * —o a interpretar el texto «129,72 €»—, que es justo lo que la norma de precios impide.
   */
  readonly totalCentimosUsd?: number;
  readonly descuentoCentimos?: number;
  readonly descuentoFormateado?: string;
  /**
   * «Descuento por tu compra»: lo que sobró de la subvención del arancel, que el comprador pagó dentro del
   * precio de cada unidad y la aduana no cobra (va por partida y bulto). El servidor lo resta antes del IVA
   * y el total ya lo descuenta; aquí solo se pinta.
   */
  readonly descuentoPorLaCompraCentimos?: number;
  readonly descuentoPorLaCompraFormateado?: string;
  /** El valor de los bienes supera el umbral de importación: el envío pasa por despacho formal. */
  readonly umbralDeAduanaSuperado?: boolean;
  /** Ese destino no admite pedidos por encima de su umbral: no se puede pagar. */
  readonly aduanaBloqueada?: boolean;
  /** El umbral en la divisa legal del país («150 EUR»); vacío si no aplica. */
  readonly limiteDeAduana?: string;
  /** Se bloquea por UN artículo que él solo llega al límite de un paquete: reducir el resto no lo arregla. */
  readonly bloqueadoPorUnArticulo?: boolean;
  /** En cuántos paquetes viaja. Con más de uno se dice: cada uno lleva su envío y su arancel. */
  readonly paquetes?: number;
  /**
   * Los impuestos del destino NO van en este total: los paga quien recibe, si su aduana se los reclama.
   *
   * <p>Depende del transportista de la opción cotizada, no solo del país: uno puede llevar un destino
   * con el impuesto incluido y otro no recaudarlo. Lo decide el servidor; aquí solo se avisa.
   */
  readonly impuestosAlRecibir?: boolean;
  readonly diasMinimos?: number;
  readonly diasMaximos?: number;
  /** Eco del cupón aceptado y, si se rechazó, el motivo para enseñarlo bajo el campo. */
  readonly codigoDeCupon?: string;
  readonly errorDeCupon?: string;
  /** De más barata a más cara, y ya sin las que no pueden cumplir el régimen del destino. */
  readonly opciones?: readonly OpcionDeEnvio[];
  /**
   * El canal con el que está calculado ESTE desglose. No tiene por qué ser el que se pidió: si deja de
   * cotizar, el servidor cobra el más barato, y el selector debe marcar el que de verdad se paga.
   */
  readonly opcionCotizada?: string;
  /** El transportista (identificador) de la opción con la que está calculado este desglose. */
  readonly transportistaCotizado?: string;
  /**
   * Por qué no hay envío cuando la culpa es de la MERCANCÍA y no del destino: un producto sin partida
   * arancelaria, o ningún canal que admita el pedido. Ausente cuando el destino es el problema.
   */
  readonly motivoDeBloqueo?: MotivoDeBloqueoDeEnvio;
}

export type MotivoDeBloqueoDeEnvio = 'producto-sin-partida' | 'sin-canal-admisible';

/** La elección del comprador: el código y el transportista que lo ofrece. */
export interface EleccionDeEnvio {
  readonly codigo: string;
  readonly idDeTransportista?: string;
}

/**
 * ¿Es esta la opción elegida?
 *
 * <p>Casa por código Y por transportista cuando los dos lados lo traen. Si uno no lo trae —servidor
 * antiguo, estado sin elegir— se cae a solo el código, que es lo que se hacía antes.
 */
export function esLaElegida(opcion: OpcionDeEnvio, codigo?: string, transportista?: string): boolean {
  if (opcion.codigo !== codigo) {
    return false;
  }
  return !opcion.idDeTransportista || !transportista || opcion.idDeTransportista === transportista;
}

/** Identificador estable de una opción dentro de la lista, para `track` y para comparar. */
export function claveDeOpcion(opcion: OpcionDeEnvio): string {
  return `${opcion.idDeTransportista ?? ''}:${opcion.codigo}`;
}

/** Cómo se llama cada opción DENTRO de esta cotización. */
export type CategoriaDeEnvio = 'express' | 'standard' | 'economy';

/** La opción con la que se compara el resto: la más barata, y ante empate la primera que cotizó. */
export function laMasBarata(opciones: readonly OpcionDeEnvio[]): OpcionDeEnvio {
  return opciones.reduce((a, b) => (b.importeParaComparar < a.importeParaComparar ? b : a));
}

/** La más rápida por plazo máximo; a igual plazo máximo, la que empieza antes, y luego la más barata. */
export function laMasRapida(opciones: readonly OpcionDeEnvio[]): OpcionDeEnvio {
  return opciones.reduce((a, b) => {
    if (b.diasMaximos !== a.diasMaximos) {
      return b.diasMaximos < a.diasMaximos ? b : a;
    }
    if (b.diasMinimos !== a.diasMinimos) {
      return b.diasMinimos < a.diasMinimos ? b : a;
    }
    return b.importeParaComparar < a.importeParaComparar ? b : a;
  });
}

/**
 * Cómo se llama una opción dentro de su lista.
 *
 * <p>El nombre sale del PRECIO relativo y no de un tramo fijo de plazo, porque «económico» es una palabra
 * sobre dinero: llamar así a la opción más cara —pasó en producción, 8,32 € frente a 7,05 €— destruye la
 * confianza en el resto de la pantalla. El plazo va escrito debajo, así que hay las dos cosas para
 * decidir.
 *
 * <p>Con una sola opción no hay comparación posible y se queda en «estándar»: nombrar la más barata de
 * una lista de una es un truco de venta.
 */
export function categoriaDeOpcion(
  opcion: OpcionDeEnvio,
  todas: readonly OpcionDeEnvio[],
): CategoriaDeEnvio {
  if (todas.length < 2) {
    return 'standard';
  }
  // La más barata manda sobre cualquier otra consideración: quien busca «económico» busca eso. Si además
  // resulta ser la más rápida, la insignia se encarga de decirlo.
  if (claveDeOpcion(opcion) === claveDeOpcion(laMasBarata(todas))) {
    return 'economy';
  }
  return claveDeOpcion(opcion) === claveDeOpcion(laMasRapida(todas)) ? 'express' : 'standard';
}

/** Un país al que se puede enviar. */
export interface PaisDeEnvio {
  readonly codigo: string;
  readonly nombre: string;
}

/** Una subdivisión de primer nivel; el código es lo que el backend usa para el impuesto por estado. */
export interface RegionDeEnvio {
  readonly codigo: string;
  readonly nombre: string;
}
