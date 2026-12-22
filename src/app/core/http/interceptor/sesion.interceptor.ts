import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { SesionDelNavegador } from '../../auth/sesion-del-navegador';
import { APP_CONFIG } from '../../config/app-config';
import { ComprobacionDeSesion } from '../comprobacion-de-sesion';

/** Donde un 401 no dice nada de la sesión abierta, y la propia pregunta, que se llamaría a sí misma. */
function noDiceNadaDeLaSesion(url: string): boolean {
  return url.includes('/api/auth/') || url.endsWith('/api/me');
}

/**
 * Se entera de que la sesión se ha acabado.
 *
 * <p>La credencial ya no se pone aquí: viaja en una cookie que la web no puede leer, y la renovación la
 * hace el servidor. Si nuestro backend responde 401 y creíamos tener sesión, se comprueba; el error sube
 * igual, y a la pantalla de entrada manda el guardián de ruta.
 */
export const sesionInterceptor: HttpInterceptorFn = (req, next) => {
  const navegador = inject(SesionDelNavegador);
  const config = inject(APP_CONFIG);
  const comprobacion = inject(ComprobacionDeSesion);

  const esAbsoluta = /^https?:\/\//i.test(req.url);
  const esNuestroBackend = !esAbsoluta || (!!config.apiBase && req.url.startsWith(config.apiBase));

  return next(req).pipe(
    catchError((error: unknown) => {
      const sinPermiso = error instanceof HttpErrorResponse && error.status === 401;
      if (!sinPermiso || !esNuestroBackend || noDiceNadaDeLaSesion(req.url) || !navegador.haySesion()) {
        return throwError(() => error);
      }
      return comprobacion.comprueba().pipe(switchMap(() => throwError(() => error)));
    }),
  );
};
