import { translateVariantCN } from '@shared/i18n/color-terms';
import { esEjeDeTalla } from '@shared/i18n/ejes-de-variante';
import {
  EjeDeVariante,
  FichaDeProducto,
  TramoDePrecio,
  ValorDeEje,
  VarianteDeProducto,
} from './producto';

/**
 * Las reglas de «qué se lleva el comprador»: qué eje es el color, qué eje es la talla, qué variante
 * corresponde a lo elegido, qué precio manda y cuántas unidades faltan para el lote mínimo.
 *
 * <p>Todo esto vivía dentro de la pantalla de 2.137 líneas del front anterior. Son decisiones de
 * NEGOCIO —cada una costó una incidencia— y se prueban aquí, sin montar un componente.
 */

/** Cómo se reconoce el eje de color. */
const ES_COLOR = /color|colour|颜色/i;

/**
 * Los DOS ejes que la ficha sabe ofrecer: el principal (tira de botones) y el secundario (tabla con
 * una fila por valor). Se deciden JUNTOS y de una sola vez.
 *
 * <p>Antes eran dos funciones independientes y `ejePrincipal` llamaba a `ejeDeTalla` para descartarlo.
 * Mientras el secundario se reconocía solo por el nombre eso bastaba; en cuanto el secundario pasó a
 * ser «el eje que no es el principal» —ver abajo— las dos se llamaban en círculo.
 *
 * <p>Un eje SIN valores no es un eje: es un encabezado vacío que llegó del proveedor. Contarlo dejaba
 * la ficha pidiendo «selecciona al menos una talla» sin ninguna talla que seleccionar, un callejón
 * del que no se puede salir por mucho que se pulse. Medido en «t-887600913911», que declara un eje
 * de talla con cero valores.
 */
function clasificaLosEjes(ejes: readonly EjeDeVariante[]): {
  readonly principal: EjeDeVariante | undefined;
  readonly secundario: EjeDeVariante | undefined;
} {
  const conValores = ejes.filter((eje) => eje.valores.length > 0);
  const talla = conValores.find((eje) => esEjeDeTalla(eje.nombre, eje.nombreZh));
  const principal =
    conValores.find((eje) => ES_COLOR.test(eje.nombre ?? eje.nombreZh ?? '')) ??
    conValores.find((eje) => eje !== talla);
  // El secundario es la talla si hay una; si no, CUALQUIER segundo eje. Lo segundo es lo que faltaba:
  // la ficha solo pinta dos selectores, así que un segundo eje no reconocido no se podía elegir y la
  // variante quedaba fijada en la primera combinación —quien cambiaba de capacidad o de pureza
  // añadía al carrito siempre la misma—. Si no se sabe qué es, se ofrece igual: con su nombre, que
  // ya viene traducido, se entiende; sin selector, no hay compra posible.
  return { principal, secundario: talla ?? conValores.find((eje) => eje !== principal) };
}

/** El eje secundario: la talla, u otro eje que también haya que elegir. */
export function ejeDeTalla(ejes: readonly EjeDeVariante[]): EjeDeVariante | undefined {
  return clasificaLosEjes(ejes).secundario;
}

/**
 * El eje principal.
 *
 * <p>Es el de color; si el producto no tiene uno reconocible —«Modelo», «Enchufe», «Especificaciones»…—
 * se toma el primero que no sea la talla, para que igualmente haya selector y se vea el stock de lo
 * elegido. Sin esto, esos productos se quedaban sin ningún selector.
 */
export function ejePrincipal(ejes: readonly EjeDeVariante[]): EjeDeVariante | undefined {
  return clasificaLosEjes(ejes).principal;
}

/**
 * La etiqueta visible de un valor, y a la vez la CLAVE con la que casa con `variante.opciones`.
 *
 * <p>Desde el 25-ago-2026 el backend traduce también las opciones de la variante, así que casar por el
 * valor crudo o por el chino dejaba de encontrar SIEMPRE la variante y todas las tallas salían «sin
 * stock» aunque el proveedor tuviera existencias de sobra. La clave y el rótulo tienen que ser el mismo
 * texto, y por eso hay una sola función.
 */
export function etiquetaDeValor(valor: ValorDeEje, idioma: string): string {
  if (valor.valorLocalizado && valor.valorLocalizado.trim() !== '') {
    return valor.valorLocalizado;
  }
  if (valor.valor && valor.valor.trim() !== '') {
    return valor.valor;
  }
  return translateVariantCN(valor.valorZh, idioma);
}

/** La variante activa que casa con el color y la talla elegidos. */
export function varianteQueCasa(
  variantes: readonly VarianteDeProducto[],
  color: string | null,
  talla?: string,
): VarianteDeProducto | undefined {
  return variantes.find((variante) => {
    const valores = Object.values(variante.opciones ?? {});
    const casaColor = !color || valores.includes(color);
    const casaTalla = !talla || valores.includes(talla);
    return variante.activa && casaColor && casaTalla;
  });
}

/** Existencias de una talla dentro del color que se está mirando. El stock es por color Y talla. */
export function existenciasDe(
  variantes: readonly VarianteDeProducto[],
  color: string | null,
  talla: string,
): number {
  return varianteQueCasa(variantes, color, talla)?.existencias ?? 0;
}

/**
 * El tramo de precio aplicable a la cantidad total.
 *
 * <p>Se toma el mayor de los que la cantidad alcanza: los tramos son escalones «a partir de N».
 */
export function tramoAplicable(
  tramos: readonly TramoDePrecio[],
  cantidad: number,
): TramoDePrecio | null {
  const alcanzados = [...tramos]
    .sort((a, b) => a.cantidadMinima - b.cantidadMinima)
    .filter((tramo) => cantidad >= tramo.cantidadMinima);
  return alcanzados.at(-1) ?? null;
}

/** El precio destacado y su divisa, siempre emparejados. */
export interface PrecioDestacado {
  readonly importe: number | null;
  readonly divisa: string;
  readonly formateado?: string;
  readonly anteriorFormateado?: string;
  readonly descuentoPorcentaje?: number;
}

/**
 * Qué precio manda en la ficha.
 *
 * <p>El orden no es caprichoso: manda el de la VARIANTE elegida, porque es lo que el pedido va a
 * cobrar; los tramos son una pista por cantidad, no el cargo por unidad. Solo mientras no hay variante
 * elegida se cae al tramo y, después, al precio publicado. Si no hay ninguno de los tres se devuelve
 * `null` y se pinta un guión: componer un importe en el navegador sería inventárselo — el coste del
 * proveedor ya no viaja fuera del panel.
 *
 * <p>El importe y la CADENA siguen el mismo orden para que nunca se desparejen: cambiar de divisa deja
 * la ficha en pantalla con los importes de la anterior, y reconvertirlos aquí enseñaría un número que
 * el pedido no cobra.
 */
/**
 * Parte una talla como «28(S)» en el número y su equivalencia entre paréntesis.
 *
 * <p>1688 junta las dos notaciones sin separarlas —la numérica del mercado chino y la letra que
 * entiende el comprador europeo— y pegadas se leen mal: «28(S)» parece un código, no una talla. Al
 * separarlas, el número manda y la letra queda como apunte.
 *
 * <p>Solo parte cuando hay un paréntesis al final y algo delante. «40», «Único» o «XL» se devuelven
 * tal cual: inventar un sufijo donde no lo hay sería peor que dejarlo junto.
 */
export function partesDeLaTalla(etiqueta: string): { principal: string; equivalencia?: string } {
  const partido = /^(.+?)\s*\(([^()]+)\)$/.exec(etiqueta.trim());
  if (!partido) {
    return { principal: etiqueta };
  }
  const principal = partido[1].trim();
  const equivalencia = partido[2].trim();
  if (!principal || !equivalencia) {
    return { principal: etiqueta };
  }
  return { principal, equivalencia };
}

/**
 * Si este escalón de la tabla de cantidades es de mayoreo, es decir, cualquiera menos el primero.
 *
 * <p>El primero vale exactamente lo mismo que el precio de portada y es el precio por unidad de toda
 * la vida; los demás son venta al por mayor y no admiten rebaja.
 */
export function esTramoDeMayoreo(ficha: FichaDeProducto, tramo: TramoDePrecio): boolean {
  const primero = [...(ficha.tramosDePrecio ?? [])].sort(
    (a, b) => a.cantidadMinima - b.cantidadMinima,
  )[0];
  return !!primero && tramo.cantidadMinima !== primero.cantidadMinima;
}

export function precioDestacado(
  ficha: FichaDeProducto,
  variante: VarianteDeProducto | undefined,
  tramo: TramoDePrecio | null,
): PrecioDestacado {
  const divisaDelProducto = ficha.precio.divisa ?? 'CNY';
  if (variante?.precio != null) {
    return {
      importe: Number(variante.precio),
      divisa: divisaDelProducto,
      formateado: variante.precioFormateado,
      anteriorFormateado: variante.anteriorFormateado,
      descuentoPorcentaje: variante.descuentoPorcentaje,
    };
  }
  if (tramo) {
    // REGLA DEL TITULAR (25-sep-2026): los descuentos son del precio UNITARIO. Un escalón de mayoreo
    // —cualquiera que no sea el primero— se cobra sin rebaja, así que arrastrar aquí el tachado y el
    // porcentaje de la ficha anunciaría una promoción que el pedido no aplica. El primer escalón sí es
    // el precio de una unidad y conserva su etiqueta.
    const deMayoreo = esTramoDeMayoreo(ficha, tramo);
    return {
      importe: tramo.precioUnitario,
      divisa: tramo.divisa,
      formateado: tramo.precioUnitarioFormateado,
      anteriorFormateado: deMayoreo ? undefined : ficha.precio.anteriorFormateado,
      descuentoPorcentaje: deMayoreo ? undefined : ficha.precio.descuentoPorcentaje,
    };
  }
  return {
    importe: ficha.precio.importe ?? null,
    divisa: divisaDelProducto,
    formateado: ficha.precio.formateado,
    anteriorFormateado: ficha.precio.anteriorFormateado,
    descuentoPorcentaje: ficha.precio.descuentoPorcentaje,
  };
}

/**
 * Cuántas unidades faltan para llegar al pedido mínimo.
 *
 * <p>El mínimo es del PRODUCTO, no de cada variante: en 1688 el lote se compone mezclando —dos colores,
 * o dos tallas— y el mínimo se cumple sumando. Exigirlo por tanda obligaba a llevarse el lote entero de
 * un mismo color, que es más de lo que pide el proveedor.
 */
export function unidadesQueFaltan(
  moq: number,
  yaEnLaCesta: number,
  seleccionadas: number,
): number {
  if (moq <= 1) {
    return 0;
  }
  return Math.max(0, moq - yaEnLaCesta - seleccionadas);
}

/** El mínimo del selector: lo que falta para el lote, no el lote entero si ya hay unidades dentro. */
export function minimoDelSelector(moq: number, yaEnLaCesta: number): number {
  return moq > 1 ? Math.max(1, moq - yaEnLaCesta) : 1;
}

/** Por qué no se puede añadir todavía. `null` = se puede. */
export type ImpedimentoParaAnadir =
  | 'falta-elegir-variante'
  | 'variante-sin-existencias'
  | 'falta-elegir-talla'
  | null;

export interface EstadoDeSeleccion {
  readonly exigeColor: boolean;
  readonly colorElegido: string | null;
  readonly tieneEjeDeTalla: boolean;
  readonly unidadesPorTalla: number;
  readonly varianteElegida?: VarianteDeProducto;
  readonly unidadesQueFaltan: number;
}

/**
 * La única puerta por la que se decide si el producto entra en la cesta.
 *
 * <p>Está aquí y no en el botón porque las tres pantallas que añaden —tarjeta, vista rápida y ficha—
 * tienen que decidirlo igual. Cuando cada una lo resolvía a su manera, una añadía variantes agotadas.
 */
export function impedimentoParaAnadir(estado: EstadoDeSeleccion): ImpedimentoParaAnadir {
  if (estado.exigeColor && !estado.colorElegido) {
    return 'falta-elegir-variante';
  }
  if (
    !estado.tieneEjeDeTalla &&
    estado.varianteElegida &&
    estado.varianteElegida.existencias <= 0
  ) {
    return 'variante-sin-existencias';
  }
  if (estado.tieneEjeDeTalla && estado.unidadesPorTalla === 0) {
    return 'falta-elegir-talla';
  }
  // El pedido mínimo NO impide añadir (19-dic-2026, decisión del titular): se cumple sumando variantes —1 reloj
  // dorado y 1 negro cumplen un mínimo de 2— y hay que poder meterlas de una en una. Lo que falta se avisa en la
  // ficha, en la cesta y en el pago, y el pago queda bloqueado hasta completarlo.
  return null;
}

/**
 * Reajusta las unidades pedidas por talla al cambiar de color.
 *
 * <p>El stock es por color Y talla: una talla que el color nuevo no sirve se queda a cero. Sin esto, la
 * casilla de una talla agotada seguía enseñando el número del color anterior —bloqueada, pero con él
 * dentro— y «añadir» metía unidades de una talla marcada «sin stock».
 */
export function reajustaAlCambiarDeColor(
  unidades: Readonly<Record<string, number>>,
  variantes: readonly VarianteDeProducto[],
  colorNuevo: string,
): Record<string, number> {
  const ajustado: Record<string, number> = {};
  for (const [talla, cantidad] of Object.entries(unidades)) {
    const permitido = Math.max(0, Math.min(existenciasDe(variantes, colorNuevo, talla), cantidad));
    if (permitido > 0) {
      ajustado[talla] = permitido;
    }
  }
  return ajustado;
}

/** La etiqueta que identifica la variante en la cesta: «Rojo / XL». */
export function etiquetaDeVariante(variante: VarianteDeProducto | undefined): string | undefined {
  if (!variante) {
    return undefined;
  }
  return Object.values(variante.opciones ?? {}).filter(Boolean).join(' / ') || undefined;
}
