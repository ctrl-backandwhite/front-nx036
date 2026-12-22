import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, catchError, map, of, share } from 'rxjs';
import { SesionDelNavegador } from '../auth/sesion-del-navegador';
import { APP_CONFIG } from '../config/app-config';

/**
 * Averigua si la sesión sigue abierta, UNA vez aunque lo pregunten a la vez varias peticiones.
 *
 * <p>Un 401 no basta para darla por cerrada: también lo devuelve una contraseña actual mal escrita. Quien
 * lo sabe es `/api/me`, que además retira las cookies de una sesión muerta. Un fallo de red o un servidor
 * que se está reiniciando no las toca, y por eso no echan a nadie.
 */
@Service()
export class ComprobacionDeSesion {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);
  private readonly navegador = inject(SesionDelNavegador);

  private enVuelo: Observable<void> | null = null;

  comprueba(): Observable<void> {
    this.enVuelo ??= this.http.get<unknown>(`${this.config.apiBase}/api/me`).pipe(
      catchError(() => of(null)),
      map(() => {
        this.enVuelo = null;
        this.navegador.relee();
      }),
      // Navegar cancela las peticiones de la pantalla que se va: la comprobación no se cancela con ellas.
      share({ resetOnRefCountZero: false }),
    );
    return this.enVuelo;
  }
}
