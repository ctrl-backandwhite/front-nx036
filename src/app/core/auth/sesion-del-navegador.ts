import { DestroyRef, Service, computed, inject, signal } from '@angular/core';
import { VENTANA } from '../error/fragmentos-caducados';
import { Plataforma } from '../platform/plataforma';
import { parseaCookies } from '../preferences/preferencias';
import { ALMACEN_LOCAL } from '../storage/almacen.port';

/** La única cookie de la sesión que la web puede leer. No es una credencial: sola no abre nada. */
export const COOKIE_CSRF = '__Host-nx_csrf';
export const CABECERA_CSRF = 'X-XSRF-TOKEN';

/** Donde la web guardaba los testigos hasta el 22-dic-2026. Se borran al arrancar. */
const CLAVES_RETIRADAS = ['nx-access-token', 'nx-refresh-token'] as const;
const CLAVE_SALIDA_PENDIENTE = 'nx-salida-pendiente';

/**
 * Si este navegador tiene una sesión abierta. Nada más: **los testigos no llegan nunca a la web**.
 *
 * <p>Viven cifrados en la base de datos y el servidor los pone en cada petición a partir de la cookie
 * `__Host-nx_sesion`, que es `HttpOnly`: ningún script puede leerla. Hasta el 22-dic-2026 estaban en
 * `localStorage`, y cualquier código colado en la página podía llevárselos y usarlos desde otro equipo.
 *
 * <p>Lo que sí se lee es la cookie que acompaña a la anterior, la del testigo contra peticiones de otras
 * webs. Nace y muere con ella, así que su presencia dice si hay sesión sin preguntárselo al servidor.
 */
@Service()
export class SesionDelNavegador {
  /** `null` al prerenderizar: allí ni siquiera existe `document.cookie`, y nadie ha entrado. */
  private readonly documento = inject(Plataforma).documentoSiLoHay;
  private readonly ventana = inject(VENTANA);
  private readonly almacen = inject(ALMACEN_LOCAL);

  private readonly _marca = signal<string | null>(null);

  /** Que siga siendo válida lo dice el servidor. */
  readonly haySesion = computed(() => this._marca() !== null);

  constructor() {
    for (const clave of CLAVES_RETIRADAS) {
      this.almacen.borra(clave);
    }
    if (!this.salidaPendiente()) {
      this._marca.set(this.lee());
    }
    const alVolver = () => this.alVolver();
    this.documento?.addEventListener('visibilitychange', alVolver);
    inject(DestroyRef).onDestroy(() =>
      this.documento?.removeEventListener('visibilitychange', alVolver),
    );
  }

  /** Vuelve a mirar la cookie: después de entrar, o cuando el servidor puede haberla retirado. */
  relee(): void {
    this._marca.set(this.lee());
  }

  /** Se acaba de entrar: la sesión nueva sustituye a cualquier salida que quedara a medias. */
  abierta(): void {
    this.almacen.borra(CLAVE_SALIDA_PENDIENTE);
    this.relee();
  }

  /**
   * Se ha pedido salir.
   *
   * <p>La cookie `HttpOnly` solo puede retirarla el servidor. Si no contestó, se queda anotado y se
   * reintenta en el siguiente arranque: aquí se da por cerrada desde ya, porque dejar a alguien dentro
   * por un fallo de red es lo contrario de lo que pidió.
   */
  cerrada(loSabeElServidor: boolean): void {
    if (loSabeElServidor) {
      this.almacen.borra(CLAVE_SALIDA_PENDIENTE);
    } else {
      this.almacen.guarda(CLAVE_SALIDA_PENDIENTE, '1');
    }
    this._marca.set(null);
  }

  salidaPendiente(): boolean {
    return this.almacen.lee(CLAVE_SALIDA_PENDIENTE) !== null;
  }

  /**
   * La cookie es de TODO el navegador, no de la pestaña: si en otra se ha salido o se ha entrado con otra
   * cuenta, esta seguiría enseñando a una persona y actuando como otra.
   */
  private alVolver(): void {
    if (this.documento?.visibilityState !== 'visible' || !this.haySesion()) {
      return;
    }
    const ahora = this.lee();
    if (ahora !== null && ahora !== this._marca()) {
      this.ventana?.location.reload();
      return;
    }
    this._marca.set(ahora);
  }

  private lee(): string | null {
    return parseaCookies(this.documento?.cookie)[COOKIE_CSRF] || null;
  }
}
