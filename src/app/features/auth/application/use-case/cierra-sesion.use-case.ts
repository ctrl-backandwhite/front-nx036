import { Service, inject } from '@angular/core';
import { AUTENTICACION_PORT } from '../../domain/port/autenticacion.port';
import { SesionDelNavegador } from '@core/auth/sesion-del-navegador';
import { SesionStore } from '../state/sesion.store';

/**
 * Salir.
 *
 * <p>No devuelve `Result` a propósito: si el backend no contesta, la sesión se cierra IGUAL en este
 * equipo. Dejar a alguien dentro porque la red falló al avisar sería lo contrario de lo que pidió, y en
 * un ordenador compartido es un problema de verdad.
 */
@Service()
export class CierraSesion {
  private readonly autenticacion = inject(AUTENTICACION_PORT);
  private readonly navegador = inject(SesionDelNavegador);
  private readonly sesion = inject(SesionStore);

  async ejecuta(): Promise<void> {
    const aviso = await this.autenticacion.sal();
    this.navegador.cerrada(aviso.ok);
    this.sesion.limpia();
  }
}
