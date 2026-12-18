import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  EnvironmentProviders,
  ErrorHandler,
  Injectable,
  InjectionToken,
  PLATFORM_ID,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';

/**
 * Recupera sola una pestaña que se ha quedado con la versión anterior de la web.
 *
 * <p>QUÉ PASABA (PRO, 17-dic-2026). Cada compilación parte el código en fragmentos cuyo nombre lleva su
 * contenido (`chunk-XXXX.js`), y un despliegue retira los de la versión anterior. Una pestaña abierta antes
 * —o una página nueva que, en los segundos en que conviven pods de las dos versiones, pide un fragmento al
 * pod viejo— recibe un 404 al cargar una pantalla o un bloque diferido. No sale ningún aviso: la portada se
 * queda sin productos, un botón no hace nada, y quien mira cree que la web está caída.
 *
 * <p>Lo arregla recargar: el HTML nuevo apunta a los fragmentos que sí existen. Esto lo hace UNA vez.
 *
 * <p>Lo delicado no es detectarlo, es no entrar en bucle: si el fallo no viene de un despliegue —un corte de
 * red, un fragmento de verdad roto—, recargar no lo arregla y recargaría sin fin. Por eso se apunta la hora
 * en `sessionStorage` y no se repite antes de un minuto. Con el almacenamiento bloqueado no se recarga: sin
 * poder apuntarlo, no hay forma de no repetir.
 */

/** Los mensajes con que Chrome, Safari y Firefox dicen que no han podido cargar un módulo dinámico. */
const SENALES: readonly RegExp[] = [
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
  // Un bloque `@defer` cuyo fragmento no carga. En producción Angular NO pasa la causa: lanza un error
  // con el código NG0750 y el mensaje vacío (`_debug_node-chunk.mjs`, `RuntimeError(-750, '')` cuando no
  // hay bloque `@error`). Sin esta línea, la portada se quedaba sin sus secciones de productos —que van
  // diferidas— y no recargaba. NG0750 solo sale de ese fallo de carga.
  /\bNG0750\b/,
];

export const CLAVE_RECARGA = 'nx036.recarga-por-fragmento';
export const VENTANA_SIN_REPETIR_MS = 60_000;

/** La ventana del navegador, o nada al prerenderizar. Va por token para que las pruebas no toquen la real. */
export const VENTANA = new InjectionToken<Window | null>('ventana', {
  providedIn: 'root',
  factory: () => inject(DOCUMENT).defaultView,
});

/** ¿El fallo es un fragmento que ya no existe? Mira el error y su causa: el enrutador lo envuelve. */
export function esFragmentoCaducado(error: unknown): boolean {
  let actual: unknown = error;
  for (let nivel = 0; nivel < 3 && actual != null; nivel++) {
    const mensaje = actual instanceof Error ? actual.message : typeof actual === 'string' ? actual : '';
    if (SENALES.some((senal) => senal.test(mensaje))) {
      return true;
    }
    actual = actual instanceof Error ? actual.cause : null;
  }
  return false;
}

/** ¿Se puede recargar ahora, sabiendo cuándo fue la última recarga por este motivo? */
export function tocaRecargar(ultima: string | null, ahora: number): boolean {
  const previa = ultima === null ? Number.NaN : Number(ultima);
  return !(Number.isFinite(previa) && ahora - previa < VENTANA_SIN_REPETIR_MS);
}

/**
 * El manejador de errores de Angular, que escribe en la consola, más la recarga. Hereda para que todo lo
 * demás siga igual: solo se aparta del camino de siempre cuando el fallo es un fragmento caducado.
 */
@Injectable()
export class ManejadorConRecargaPorFragmento extends ErrorHandler {
  private readonly enNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly ventana = inject(VENTANA);

  override handleError(error: unknown): void {
    if (this.recargaSiToca(error)) {
      return;
    }
    super.handleError(error);
  }

  private recargaSiToca(error: unknown): boolean {
    if (!this.enNavegador || !this.ventana || !esFragmentoCaducado(error)) {
      return false;
    }
    try {
      const almacen = this.ventana.sessionStorage;
      const ahora = Date.now();
      if (!tocaRecargar(almacen.getItem(CLAVE_RECARGA), ahora)) {
        return false;
      }
      almacen.setItem(CLAVE_RECARGA, String(ahora));
    } catch {
      return false;
    }
    this.ventana.location.reload();
    return true;
  }
}

/** Sustituye el manejador de errores de Angular por el que además recarga. Va en la configuración de la app. */
export function proveeRecargaPorFragmentoCaducado(): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: ErrorHandler, useClass: ManejadorConRecargaPorFragmento }]);
}
