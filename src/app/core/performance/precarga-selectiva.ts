import { DOCUMENT, Service, inject } from '@angular/core';
import { PreloadingStrategy, Route, Router } from '@angular/router';
import { Observable, defer, from, of } from 'rxjs';
import { catchError, mergeMap } from 'rxjs/operators';
import { SesionActual } from '../auth/sesion-actual';

/** Para quién se adelanta el código de una ruta: `true`, cualquiera; `sesion`, quien ha entrado; `panel`, quien está en él. */
export type Precarga = true | 'sesion' | 'panel';

/** Lo que el navegador cuenta de la conexión. No todos lo ofrecen. */
interface Conexion {
  readonly saveData?: boolean;
  readonly effectiveType?: string;
}

/**
 * Decide qué partes de la aplicación se descargan de fondo antes de que nadie las pida.
 *
 * <p>Las dos opciones que trae Angular no sirven aquí. Sin precarga, la primera navegación a cualquier
 * sección espera a descargar su código —se nota como un parón al pulsar—. Con `PreloadAllModules` se
 * descargan los doce contextos, panel de administración incluido, y en una conexión móvil eso compite
 * con lo que la persona está mirando AHORA: se acelera una navegación futura estropeando la actual.
 *
 * <p>Así que se precarga solo lo que se marque (`data: { precarga: … }`), cuando la pantalla ya está servida, las
 * pantallas DE UNA EN UNA y nunca con el ahorro de datos puesto. Los grupos de rutas (`loadChildren`) no entran en
 * la fila: su carga termina cuando terminan las de sus hijas, y esperarlas desde la misma fila la bloquearía.
 *
 * <p>Lo que no toca ahora se vuelve a preguntar en la siguiente navegación; entrar en la cuenta es una.
 */
@Service()
export class PrecargaSelectiva implements PreloadingStrategy {
  /** Tiempo de gracia tras cada navegación. Bastante para que la pantalla esté servida. */
  private static readonly ESPERA_MS = 2_000;

  private readonly sesion = inject(SesionActual);
  private readonly router = inject(Router);
  private readonly ventana = inject(DOCUMENT).defaultView;
  private fila: Promise<unknown> = Promise.resolve();

  preload(ruta: Route, carga: () => Observable<unknown>): Observable<unknown> {
    const paraQuien = ruta.data?.['precarga'] as Precarga | undefined;
    if (!paraQuien) {
      return of(null);
    }
    return defer(() => from(this.espera())).pipe(
      mergeMap(() => (this.toca(paraQuien) ? this.descarga(ruta, carga) : of(null))),
      // Adelantar trabajo es opcional: si falla, ya se pedirá al pulsar. Sin esto, un tropiezo de red de fondo
      // corta la precarga del resto de la visita.
      catchError(() => of(null)),
    );
  }

  private descarga(ruta: Route, carga: () => Observable<unknown>): Observable<unknown> {
    if (!ruta.loadComponent) {
      return carga();
    }
    const turno = this.fila.then(
      () => new Promise<void>((listo) => carga().subscribe({ error: () => listo(), complete: () => listo() })),
    );
    this.fila = turno;
    return from(turno);
  }

  private espera(): Promise<void> {
    return new Promise((listo) => setTimeout(listo, PrecargaSelectiva.ESPERA_MS));
  }

  private toca(paraQuien: Precarga): boolean {
    const conexion = (this.ventana?.navigator as (Navigator & { connection?: Conexion }) | undefined)?.connection;
    if (conexion?.saveData || conexion?.effectiveType?.includes('2g')) {
      return false;
    }
    if (paraQuien === 'panel') {
      return this.router.url.startsWith('/admin');
    }
    return paraQuien === true || this.sesion.haySesion();
  }
}
