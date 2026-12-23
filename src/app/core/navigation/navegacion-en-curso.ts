import { Service, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  NavigationStart,
  Router,
} from '@angular/router';
import { Plataforma } from '../platform/plataforma';

/** Por debajo de esto el cambio se percibe inmediato; enseñar el indicador solo haría parpadear la página. */
export const ESPERA_ANTES_DE_AVISAR_MS = 150;

const caminoDe = (url: string): string => url.split(/[?#]/, 1)[0];

/**
 * ¿Hay un cambio de pantalla que está TARDANDO? Lo leen los dos marcos para enseñar el indicador de carga.
 *
 * <p>No cuenta la primera carga —la página ya llega pintada— ni los cambios que solo tocan los parámetros de la
 * dirección: eso es filtrar, y cada pantalla enseña su propia espera.
 */
@Service()
export class NavegacionEnCurso {
  private readonly router = inject(Router);
  private readonly esNavegador = inject(Plataforma).esNavegador;
  private readonly _lenta = signal(false);
  private enCurso: number | null = null;
  private aviso: ReturnType<typeof setTimeout> | undefined;

  readonly lenta = this._lenta.asReadonly();

  constructor() {
    if (!this.esNavegador) {
      return;
    }
    this.router.events.pipe(takeUntilDestroyed()).subscribe((evento) => {
      if (evento instanceof NavigationStart) {
        this.empieza(evento);
      } else if (
        evento instanceof NavigationEnd ||
        evento instanceof NavigationCancel ||
        evento instanceof NavigationError ||
        evento instanceof NavigationSkipped
      ) {
        // Al pulsar otra opción a medio camino, el final de la navegación vieja no apaga el aviso de la nueva.
        if (evento.id === this.enCurso) {
          this.termina();
        }
      }
    });
  }

  private empieza(evento: NavigationStart): void {
    const yaAvisaba = this._lenta();
    clearTimeout(this.aviso);
    this.enCurso = evento.id;
    if (!this.router.navigated || caminoDe(evento.url) === caminoDe(this.router.url)) {
      this._lenta.set(false);
      return;
    }
    if (!yaAvisaba) {
      this.aviso = setTimeout(() => this._lenta.set(true), ESPERA_ANTES_DE_AVISAR_MS);
    }
  }

  private termina(): void {
    clearTimeout(this.aviso);
    this.enCurso = null;
    this._lenta.set(false);
  }
}
