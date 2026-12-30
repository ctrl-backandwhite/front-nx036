import { Injectable, Injector, Signal, computed, inject, linkedSignal, resource, untracked } from '@angular/core';
import { SesionActual } from '@core/auth/sesion-actual';
import { PreferenciasService } from '@core/preferences/preferencias';
import { LineaDeCarrito } from '../../domain/model/linea-de-carrito';
import { aItemsACotizar, firmaDeLaCesta } from '../../domain/model/cotizacion-de-carrito';
import { PaqueteDelCarrito } from '../../domain/model/paquete-del-carrito';
import { PAQUETE_DEL_CARRITO_PORT } from '../../domain/port/paquete-del-carrito.port';

/** Pulsar «+» cinco veces seguidas es una consulta, no cinco: el servidor admite veinte por minuto. */
const ESPERA_MS = 400;

export interface Pesada {
  readonly datos: Signal<PaqueteDelCarrito | null>;
  /** Se está pidiendo y aún no hay nada que enseñar: quien pinta reserva el sitio. */
  readonly pesando: Signal<boolean>;
}

interface Lectura {
  readonly pedida: boolean;
  readonly cargando: boolean;
  readonly valor: PaqueteDelCarrito | null;
}

/**
 * Cuánto pesa el paquete de la cesta y qué cabe en él.
 *
 * <p>Se vuelve a pedir al cambiar el contenido, la moneda o el idioma. Una respuesta atrasada no pisa a la nueva: el
 * recurso descarta la de una clave que ya no es la suya. Mientras llega la siguiente se conserva la anterior, porque
 * vaciar el bloque en cada «+» movería la página bajo el dedo.
 *
 * <p>Solo con sesión: el servidor responde 401 sin ella. Y si falla, `null`: la cesta se pinta igual.
 */
@Injectable()
export class PesaElPaquete {
  private readonly puerto = inject(PAQUETE_DEL_CARRITO_PORT);
  private readonly preferencias = inject(PreferenciasService);
  private readonly sesion = inject(SesionActual);

  /** `inyector` es el de quien pinta: el recurso muere con su pantalla. */
  para(lineas: Signal<readonly LineaDeCarrito[]>, inyector: Injector): Pesada {
    let yaSePidio = false;
    const fuente = resource<PaqueteDelCarrito | null, string | undefined>({
      injector: inyector,
      params: () => {
        const actuales = lineas();
        if (!this.sesion.haySesion() || actuales.length === 0) {
          // Lo próximo que se pida es otra primera vez —el cajón que se vuelve a abrir— y no espera.
          yaSePidio = false;
          return undefined;
        }
        return [this.preferencias.moneda(), this.preferencias.idioma(), firmaDeLaCesta(actuales)].join('|');
      },
      loader: async ({ abortSignal }) => {
        if (yaSePidio) {
          await new Promise((sigue) => setTimeout(sigue, ESPERA_MS));
          if (abortSignal.aborted) {
            return null;
          }
        }
        yaSePidio = true;
        const resultado = await this.puerto.consulta(
          aItemsACotizar(untracked(lineas)),
          String(untracked(this.preferencias.idioma)),
        );
        return resultado.ok ? resultado.valor : null;
      },
    });

    const datos = linkedSignal<Lectura, PaqueteDelCarrito | null>({
      source: () => ({
        pedida: fuente.status() !== 'idle',
        cargando: fuente.isLoading(),
        valor: fuente.hasValue() ? fuente.value() : null,
      }),
      computation: (lectura, antes) => {
        if (!lectura.pedida) {
          return null;
        }
        return lectura.cargando ? (antes?.value ?? null) : lectura.valor;
      },
    }).asReadonly();
    return { datos, pesando: computed(() => fuente.isLoading() && datos() === null) };
  }
}
