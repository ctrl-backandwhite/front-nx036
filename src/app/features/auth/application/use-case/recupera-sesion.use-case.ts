import { Service, inject } from '@angular/core';
import { AUTENTICACION_PORT, USUARIO_ACTUAL_PORT } from '../../domain/port/autenticacion.port';
import { SesionDelNavegador } from '@core/auth/sesion-del-navegador';
import { RecuperadorDeSesionPort } from '@core/auth/recuperador-de-sesion.port';
import { SesionStore } from '../state/sesion.store';

/**
 * Averigua quién está dentro al arrancar la aplicación.
 *
 * <p>Sin sesión NO se pregunta al backend: sería una llamada inútil en cada arranque en frío de
 * cualquier visitante anónimo, que son la mayoría.
 *
 * <p>Cumple `RecuperadorDeSesionPort`, el contrato que declara el NÚCLEO para su guardián de rutas. El
 * guardián protege zonas de ocho contextos y por eso no puede vivir aquí dentro; lo que sí vive aquí es
 * la única implementación que sabe pedirle la cuenta al backend. El núcleo declara y «auth» cumple.
 */
@Service()
export class RecuperaSesion implements RecuperadorDeSesionPort {
  private readonly usuarioActual = inject(USUARIO_ACTUAL_PORT);
  private readonly autenticacion = inject(AUTENTICACION_PORT);
  private readonly navegador = inject(SesionDelNavegador);
  private readonly sesion = inject(SesionStore);

  /**
   * Lo que pide el puerto del núcleo: deja la sesión RESUELTA y no lanza.
   *
   * <p>Si ya se sabe quién mira, no vuelve a preguntar. Sin esa comprobación, navegar entre dos rutas
   * protegidas dispararía una consulta del perfil por cada salto.
   */
  async asegura(): Promise<void> {
    if (this.sesion.resuelta()) {
      return;
    }
    await this.ejecuta();
  }

  async ejecuta(): Promise<void> {
    if (this.navegador.salidaPendiente()) {
      // La última vez se pulsó «salir» y el servidor no contestó: se le vuelve a pedir antes de nada.
      this.navegador.cerrada((await this.autenticacion.sal()).ok);
    }
    if (!this.navegador.haySesion()) {
      this.sesion.fija(null);
      return;
    }
    this.sesion.marcaCargando(true);
    try {
      const resultado = await this.usuarioActual.consulta();
      // Si la sesión había caducado, esa respuesta ha retirado las cookies.
      this.navegador.relee();
      this.sesion.fija(resultado.ok ? resultado.valor : null);
    } finally {
      this.sesion.marcaCargando(false);
    }
  }
}
