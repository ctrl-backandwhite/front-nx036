import { Service, inject } from '@angular/core';
import { SesionDelNavegador } from '@core/auth/sesion-del-navegador';
import { USUARIO_ACTUAL_PORT } from '../../domain/port/autenticacion.port';
import { destinoPorDefecto, destinoSeguro } from '../../domain/model/acceso-social';
import { DESTINO_TRAS_ACCESO_PORT } from '../../domain/port/destino-tras-acceso.port';
import { SesionStore } from '../state/sesion.store';

/**
 * Cerrar el acceso con Google o GitHub cuando el proveedor devuelve a la aplicación.
 *
 * <p>El backend ya ha dejado la sesión en una cookie; en el FRAGMENTO de la dirección solo dice que ha
 * ido bien (`#sesion=1&nonce=…`). Los testigos no pasan por la dirección ni por la web.
 *
 * <p>Devuelve ADÓNDE hay que ir; no navega. Navegar es cosa de la pantalla, y así este caso de uso se
 * prueba sin enrutador.
 */
@Service()
export class CompletaAccesoSocial {
  private readonly usuarioActual = inject(USUARIO_ACTUAL_PORT);
  private readonly navegador = inject(SesionDelNavegador);
  private readonly sesion = inject(SesionStore);
  private readonly destino = inject(DESTINO_TRAS_ACCESO_PORT);

  /**
   * @param fragmento lo que venía tras la almohadilla, ya sin ella.
   * @returns la ruta a la que llevar a quien acaba de entrar, o `null` si el retorno no era válido.
   */
  async ejecuta(fragmento: string): Promise<string | null> {
    const parametros = new URLSearchParams(fragmento);
    if (parametros.get('sesion') !== '1') {
      return null;
    }
    // Tiene que venir de un flujo que arrancó ESTA pestaña: el testigo de un solo uso se generó aquí antes
    // de saltar al proveedor. Sin él, un enlace ajeno al retorno se tomaría por un acceso recién hecho.
    const esperado = this.destino.consumeTestigo();
    if (!esperado || parametros.get('nonce') !== esperado) {
      return null;
    }
    this.navegador.abierta();

    // Si el perfil no responde —red caída, un 500— se sigue adelante igual: la sesión ya está abierta
    // y dejar a alguien mirando un giro para siempre es peor que llevarle al destino por defecto.
    const resultado = await this.usuarioActual.consulta();
    const usuario = resultado.ok ? resultado.valor : null;
    this.sesion.fija(usuario);

    // El destino se apuntó ANTES de saltar al proveedor: el salto sale del navegador y vuelve, así que
    // nada que estuviera solo en memoria sobrevive. Se consume de una vez para que no reaparezca en el
    // siguiente acceso.
    const guardado = this.destino.recoge();
    return destinoSeguro(guardado) ?? destinoPorDefecto(usuario?.rol);
  }
}
