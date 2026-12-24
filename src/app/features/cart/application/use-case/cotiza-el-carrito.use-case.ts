import { Injectable, Injector, Signal, computed, inject, resource, untracked } from '@angular/core';
import { PreferenciasService } from '@core/preferences/preferencias';
import { LineaDeCarrito } from '../../domain/model/linea-de-carrito';
import {
  CotizacionDeCarrito,
  aItemsACotizar,
  cotizacionDeLinea,
  firmaDeLaCesta,
  formateaPeso,
} from '../../domain/model/cotizacion-de-carrito';
import { COTIZACION_DE_CARRITO_PORT } from '../../domain/port/cotizacion-de-carrito.port';

/**
 * Lo que una pantalla necesita para pintar precios y pesos de una lista de líneas. Todo son cadenas ya
 * escritas por el servidor; aquí no se multiplica, no se convierte y no se redondea nada.
 */
export interface VistaDeCotizacion {
  readonly cargando: Signal<boolean>;
  readonly subtotal: Signal<string>;
  /** El peso total ya escrito, o nada cuando no se conoce ni uno: entonces no hay nada que decir. */
  readonly pesoTotal: Signal<string | null>;
  /** Los gramos que hay detrás de `pesoTotal`. Nulo si alguna línea no declara su peso. */
  readonly gramosTotales: Signal<number | null>;
  /** Alguna línea no declara peso: el total se enseña como «desde X». */
  readonly pesoIncompleto: Signal<boolean>;
  unitario(linea: LineaDeCarrito): string;
  totalDeLinea(linea: LineaDeCarrito): string;
  pesoDeLinea(linea: LineaDeCarrito): string | null;
  /**
   * Vuelve a pedir la cotización aunque el contenido y la divisa sean los mismos. Es lo que permite
   * enseñar el precio de AHORA cuando el catálogo lo cambió con la cesta intacta.
   */
  recarga(): void;
}

/**
 * Lo que se pinta mientras la cotización viaja.
 *
 * <p>NO se enseña el precio congelado convertido en el navegador, que es lo que hacía el front anterior:
 * convertir divisas en el cliente es exactamente lo que la norma del proyecto prohíbe, y era la causa de
 * que la cesta dijera un importe y el cobro fuera otro. Un punto suspensivo dura décimas; un precio
 * equivocado dura hasta que alguien reclama.
 */
const MIENTRAS_LLEGA = '…';

/**
 * Re-cotiza la cesta con el precio ACTUAL del servidor.
 *
 * <p>La cesta congela el precio al añadir para poder pintar algo de inmediato; el que se factura es el
 * que sale del backend con el margen y el cambio del día. Centralizarlo aquí es lo que hace que el cajón,
 * la página de la cesta y el pago enseñen SIEMPRE el mismo importe.
 *
 * <p>Se vuelve a pedir cuando cambia el contenido de la cesta o la divisa activa, y cuando la pantalla
 * lo ordena con `recarga()` (al abrirse el cajón, al volver a la pestaña): la clave es la firma del
 * contenido, así que con lo mismo dentro el precio nuevo del catálogo no llegaría nunca sin esa orden.
 * Repintar, por sí solo, no dispara nada.
 */
@Injectable()
export class CotizaElCarrito {
  private readonly puerto = inject(COTIZACION_DE_CARRITO_PORT);
  private readonly preferencias = inject(PreferenciasService);

  /**
   * Prepara la cotización de una lista de líneas.
   *
   * <p>Recibe una SEÑAL y no un valor: la cesta cambia mientras la pantalla está abierta y quien la pinta
   * no tiene que acordarse de volver a pedir nada.
   *
   * <p>`inyector` es el de QUIEN pinta (su componente), no el raíz de este caso de uso: los recursos
   * cuelgan de él y mueren con la pantalla. Con el raíz, cada visita a la cesta dejaba dos recursos
   * vivos para siempre.
   */
  para(lineas: Signal<readonly LineaDeCarrito[]>, inyector: Injector): VistaDeCotizacion {
    const idioma = this.preferencias.idioma;

    const fuente = resource<CotizacionDeCarrito | undefined, string | undefined>({
      injector: inyector,
      // La divisa entra en la clave porque el backend formatea en la divisa activa: al cambiarla hay que
      // volver a pedir, o los importes seguirían escritos en la anterior.
      params: () => {
        const actuales = lineas();
        return actuales.length === 0
          ? undefined
          : `${this.preferencias.moneda()}|${firmaDeLaCesta(actuales)}`;
      },
      loader: async () => {
        const items = aItemsACotizar(untracked(lineas));
        const resultado = await this.puerto.cotiza(items);
        // Un fallo deja la vista sin importes en vez de con importes inventados. La pantalla sigue
        // usable: se puede quitar líneas y reintentar, y el total real lo dirá el pago.
        return resultado.ok ? resultado.valor : undefined;
      },
    });

    const cotizacion = computed(() => fuente.value());

    const pesoTotal = computed(() => {
      const gramos = cotizacion()?.pesoTotalGramos ?? 0;
      return gramos > 0 ? formateaPeso(gramos, idioma()) : null;
    });

    return {
      recarga: () => void fuente.reload(),
      cargando: fuente.isLoading,
      subtotal: computed(() => cotizacion()?.subtotalFormateado ?? MIENTRAS_LLEGA),
      pesoTotal,
      gramosTotales: computed(() => {
        const actual = cotizacion();
        return actual && !actual.pesoIncompleto ? (actual.pesoTotalGramos ?? null) : null;
      }),
      pesoIncompleto: computed(() => cotizacion()?.pesoIncompleto === true),
      unitario: (linea) => cotizacionDeLinea(cotizacion(), linea)?.unitarioFormateado ?? MIENTRAS_LLEGA,
      totalDeLinea: (linea) =>
        cotizacionDeLinea(cotizacion(), linea)?.totalDeLineaFormateado ?? MIENTRAS_LLEGA,
      pesoDeLinea: (linea) => {
        const gramos = cotizacionDeLinea(cotizacion(), linea)?.pesoGramos;
        return gramos == null ? null : formateaPeso(gramos, idioma());
      },
    };
  }
}
