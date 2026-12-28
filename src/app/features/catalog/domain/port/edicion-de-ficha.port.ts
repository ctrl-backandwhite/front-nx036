import { InjectionToken } from '@angular/core';
import { Result } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { FichaDeProducto } from '../model/producto';
import { CambioDeMedidas, MedidasEnMm } from '../model/edicion-de-bascula';

/**
 * El editor en línea de la ficha, para el administrador.
 *
 * <p>Va en un puerto APARTE del catálogo y no mezclado con él: quien pinta la ficha pública no tiene
 * por qué conocer diez métodos de escritura que nunca va a llamar, y el bloque de administración se
 * carga en diferido —solo se descarga si quien mira es administrador—. Que sea otro puerto es lo que
 * permite que ese código ni siquiera viaje al navegador de quien compra.
 *
 * <p>Los importes se guardan POR NOMBRE DE CAMPO: se manda solo el que se toca y el que no
 * viaja se queda como estaba, que es justo lo que permite cambiar una bolsa de subsidio sin pisar la
 * otra.
 */
/**
 * Lo que el administrador retoca a mano desde la ficha.
 *
 * <p>Casi todos son importes en YUANES. Hay dos excepciones. `dutyUserEur` va en EUROS fijos
 * (13-dic-2026), porque cubre el cargo de 5 € por partida de la UE. `margenInternoPct` es un PORCENTAJE:
 * ocupa el hueco donde hasta el 25-sep-2026 había un importe llamado «IVA» que nunca fue el IVA de
 * China —ese es el 13 %— sino el 50 % exacto de la base, o sea margen nuestro con otro nombre.
 * Guardado en porcentaje sigue al coste del proveedor sin que nadie lo recalcule.
 */
export type CampoDeImporte =
  | 'surchargePct'
  | 'shippingUserCny'
  | 'dutyUserEur'
  | 'margenInternoPct'
  | 'etiquetadoCny'
  | 'reempaquetadoCny';

/** Los servicios de almacén que pueden volver a heredar el valor global. */
export type ServicioDeAlmacen = 'etiquetado' | 'reempaquetado';

export interface EdicionDeFichaPort {
  /**
   * Marca o desmarca la revisión manual, y devuelve la ficha ya recalculada.
   *
   * <p>Devolverla es lo que permite pintar el cambio sin volver a pedir la ficha entera: el backend
   * responde con el producto completo y aquí se descartaba.
   */
  marcaVerificado(idDelProducto: string, verificado: boolean): Promise<Result<FichaDeProducto, AppError>>;

  /** Igual que la anterior: el enlace de origen se guarda y vuelve la ficha, no un simple «vale». */
  guardaUrlDeOrigen(idDelProducto: string, url: string): Promise<Result<FichaDeProducto, AppError>>;

  /** Sustituye los países donde está el producto (ISO-3166 alfa-2). Vacía los quita todos. */
  guardaPaises(idDelProducto: string, paises: readonly string[]): Promise<Result<FichaDeProducto, AppError>>;

  /** Unidades que hay que comprar como poco, sumando las variantes del producto. Uno es «sin mínimo». */
  guardaPedidoMinimo(idDelProducto: string, unidades: number): Promise<Result<FichaDeProducto, AppError>>;

  /** Las medidas del PAQUETE, que son las que cotizan el envío y no viajan en la ficha pública. */
  leeMedidasDelPaquete(idDelProducto: string): Promise<Result<MedidasEnMm, AppError>>;

  /** Peso y medidas de las variantes cambiadas, y las del paquete si se tocaron: entra todo o no entra nada. */
  guardaMedidas(idDelProducto: string, cambio: CambioDeMedidas): Promise<Result<FichaDeProducto, AppError>>;

  /**
   * Guarda uno o VARIOS importes (en la unidad de cada campo) y devuelve la ficha ya recalculada.
   *
   * <p>Devolverla es lo que permite pintar el cambio sin volver a pedir la ficha entera. El backend ya
   * la contestaba —su retoque rápido responde con el producto completo— y aquí se descartaba.
   */
  guardaImporte(
    idDelProducto: string,
    campo: CampoDeImporte,
    valor: number,
  ): Promise<Result<FichaDeProducto, AppError>>;


  /**
   * Los tres importes de una vez, para quien los edita juntos.
   *
   * <p>Se manda SOLO lo que se pasa: las bolsas de subvención son estancas por diseño —una cubre el
   * envío y la otra el arancel— y enviar las tres siempre pisaría las que nadie estaba tocando.
   */
  guardaImportesEnYuanes(
    idDelProducto: string,
    importes: Partial<Record<CampoDeImporte, number>>,
  ): Promise<Result<FichaDeProducto, AppError>>;
  /**
   * Borra el valor PROPIO de un servicio de almacén: el producto vuelve a heredar el global.
   * Devuelve la ficha recalculada.
   */
  heredaServicioDeAlmacen(
    idDelProducto: string,
    servicio: ServicioDeAlmacen,
  ): Promise<Result<FichaDeProducto, AppError>>;
  /**
   * El recargo propio de UN tramo de cantidad, en yuanes, y devuelve la ficha ya recalculada.
   *
   * <p>Va aquí y no solo en el panel porque el recargo se decide MIRANDO la tabla de cantidades, que
   * es donde se ve lo que cobra cada escalón. Tenerlo únicamente en otra pantalla obligaba a salir de
   * la ficha, buscar el producto y volver, y en ese viaje se pierde lo que se estaba comparando.
   *
   * <p>Nulo devuelve el tramo a heredar el recargo del producto; cero es un recargo de cero, que es
   * otra cosa y tiene que poder escribirse.
   */
  guardaRecargoDeTramo(
    idDelProducto: string,
    cantidadMinima: number,
    recargoPct: number | null,
  ): Promise<Result<FichaDeProducto, AppError>>;

  borraImagen(idDeLaImagen: string): Promise<Result<void, AppError>>;

  /**
   * Quita VARIAS imágenes de una pasada y devuelve las que se borraron de verdad.
   *
   * <p>No es azúcar sobre {@link #borraImagen}: el borrado de una reindexa el producto ENTERO, así
   * que vaciar una tira de doce fotos eran doce peticiones HTTP en serie y doce reindexados del
   * mismo producto. Por eso «eliminar todas» tardaba.
   */
  borraImagenes(
    idDelProducto: string,
    idsDeLasImagenes: readonly string[],
  ): Promise<Result<readonly string[], AppError>>;
  anadeImagen(idDelProducto: string, direccion: string): Promise<Result<void, AppError>>;
  reordenaImagenes(idDelProducto: string, idsEnOrden: readonly string[]): Promise<Result<void, AppError>>;
  borraValorDeVariante(idDelValor: string): Promise<Result<void, AppError>>;
  borraVideo(idDelProducto: string): Promise<Result<void, AppError>>;
  borraProducto(idDelProducto: string): Promise<Result<void, AppError>>;
}

export const EDICION_DE_FICHA_PORT = new InjectionToken<EdicionDeFichaPort>('EdicionDeFichaPort');
