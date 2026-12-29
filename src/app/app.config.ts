import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withPreloading,
  withRouterConfig,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { proveeNucleo } from './composition/nucleo.providers';
import { proveeAuth } from '@features/auth/auth.providers';
import { proveeCarrito } from '@features/cart/cart.providers';
import { proveeAtribucionDeReferido } from '@features/affiliate/affiliate.providers';
import { proveeNotifications } from '@features/notifications/notifications.providers';
import { proveeSupport } from '@features/support/support.providers';
import { PrecargaSelectiva } from '@core/performance/precarga-selectiva';
import { proveeHidratacion } from '@core/preferences/hidratacion-por-idioma';
import { sesionInterceptor } from '@core/http/interceptor/sesion.interceptor';
import { CABECERA_CSRF, COOKIE_CSRF } from '@core/auth/sesion-del-navegador';
import { captchaInterceptor } from '@core/http/interceptor/captcha.interceptor';
import { preferenciasInterceptor } from '@core/http/interceptor/preferencias.interceptor';
import { reintentoAlConstruirInterceptor } from '@core/http/interceptor/reintento-al-construir.interceptor';
import { testigoDeCompilacionInterceptor } from '@core/http/interceptor/testigo-de-compilacion.interceptor';
import { respuestaHtmlInterceptor } from '@core/http/interceptor/respuesta-html.interceptor';
import { proveeRecargaPorFragmentoCaducado } from '@core/error/fragmentos-caducados';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Tras un despliegue, una pestaña abierta pide fragmentos que ya no existen y se queda a medias sin
    // decir nada (la portada sin productos, botones que no responden). Esto recarga UNA vez.
    proveeRecargaPorFragmentoCaducado(),

    provideRouter(
      routes,
      // Los parámetros de la dirección llegan al componente como entradas, sin tener que inyectar el
      // enrutador y suscribirse: una pantalla de ficha declara `id = input.required<string>()` y ya.
      withComponentInputBinding(),
      // Transición suave entre pantallas, la del navegador. Es lo que en el front de React hacía una
      // biblioteca de animación entera.
      withViewTransitions(),
      // Al navegar se sube arriba; al volver atrás se recupera dónde estaba. Sin esto, entrar en una
      // ficha desde el listado deja la página a media altura.
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      // Adelanta de fondo el código de las secciones marcadas, pero solo cuando la primera pantalla ya
      // está servida: precargarlo todo desde el principio compite con lo que la persona está mirando.
      withPreloading(PrecargaSelectiva),
      // La ficha puede negarse a salir con una selección a medias. Al pulsar «atrás» el navegador YA ha
      // cambiado la dirección: con el valor de fábrica se reescribe esa entrada y se pierde el listado del
      // historial; así se vuelve a la entrada de la ficha y el historial queda intacto.
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
    ),

    provideHttpClient(
      // `fetch` en vez de XHR: es lo que permite que las peticiones hechas al prerenderizar se guarden
      // y el navegador las reaproveche al hidratar, en vez de repetirlas nada más arrancar.
      withFetch(),
      // El ORDEN es el de ejecución. El reintento del 429 va EL PRIMERO porque su reintento tiene que
      // rehacer la petición entera —con sus preferencias, su testigo y su captcha—, no
      // repetir una petición a medio montar; en el navegador se aparta solo y no cuesta nada. Justo
      // después el testigo de compilación, para que cada reintento vuelva a llevarlo. Luego las
      // preferencias, porque las necesitan todas; el captcha; la sesión, que solo mira la respuesta;
      // y la guardia de HTML la última, para ver la respuesta ya definitiva.
      withInterceptors([
        reintentoAlConstruirInterceptor,
        testigoDeCompilacionInterceptor,
        preferenciasInterceptor,
        captchaInterceptor,
        sesionInterceptor,
        respuestaHtmlInterceptor,
      ]),
      // La sesión viaja en una cookie, que el navegador manda solo. En lo que cambia algo se añade este
      // testigo, que otra web no puede leer: es lo que distingue una petición nuestra de una ajena.
      withXsrfConfiguration({ cookieName: COOKIE_CSRF, headerName: CABECERA_CSRF }),
    ),

    /**
     * Hidratación INCREMENTAL, solo si el cliente arranca en el idioma del prerender (español).
     *
     * <p>El HTML de las páginas públicas se genera al construir y lo sirve nginx como fichero estático.
     * Hidratarlo evita el parpadeo y no repite las peticiones; cada `@defer (hydrate on …)` no descarga su
     * código hasta que hace falta. Con otro idioma NO se hidrata (el HTML está en español y se quedaría a
     * medias): se pinta en el cliente. Detalle y motivo en `hidratacion-por-idioma.ts` y CLAUDE.md §6.
     */
    ...proveeHidratacion(),

    proveeNucleo(),

    // La sesión es transversal: la consultan los guardianes de todas las zonas privadas.
    proveeAuth(),

    // La cesta también: la pintan el cajón lateral y la insignia de la cabecera, que están en el marco
    // de página, y la usa la pantalla de pago, que es OTRO contexto. Colgada de la ruta de la cesta,
    // entrar directamente a pagar dejaba el puerto sin proveedor.
    proveeCarrito(),

    // Los avisos y la asistencia también viven en el marco de página —la campana, el desplegable y el
    // acompañante flotante se ven en cualquier pantalla—, así que no pueden colgar de sus rutas: nadie
    // pasa por ellas para ver la campana.
    proveeNotifications(),
    proveeSupport(),

    // La atribución de referidos va en la raíz porque un enlace de afiliado puede caer en CUALQUIER
    // página: quien lo comparte manda la ficha de un producto o la portada, no la pantalla de
    // afiliados. Colgada de esa ruta no se enteraría de casi ninguna visita, que es justo lo que
    // pasaba: ni sus proveedores ni el componente estaban montados en ninguna parte, así que el
    // programa de referidos no atribuía nada.
    proveeAtribucionDeReferido(),
  ],
};
