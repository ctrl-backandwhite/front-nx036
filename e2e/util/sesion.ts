import { BrowserContext, Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Las sesiones de certificación, abiertas UNA vez y repuestas después.
 *
 * <p>El backend LIMITA los accesos: a partir del undécimo en poco rato responde 429 y la pantalla se
 * queda donde está, sin decir por qué. Una batería que entra por el formulario en cada prueba deja de
 * medir la aplicación y pasa a medir el limitador — ya ocurrió, y se atribuyó a «carga de la máquina».
 *
 * <p>Por eso se guarda en DISCO y no solo en memoria: Playwright recicla el proceso de trabajo en
 * cuanto una prueba falla y vuelve a intentarla, y con él se perdía el mapa en memoria. Justo en la
 * tanda con fallos —la que más veces entra— es cuando hace falta que la sesión sobreviva.
 */

/**
 * Las credenciales se pueden SUSTITUIR por entorno, y hacía falta.
 *
 * <p>Estaban cableadas a `cert-*@local.test`, cuentas que se crearon a mano en la base LOCAL porque
 * el alta por la API exige CAPTCHA. Contra cualquier otro entorno eso no entra: comprobado el
 * 21-oct-2026, en preproducción no existe ninguna de las tres, así que las 244 pruebas de
 * `acciones/` y `flujo/` —que son casi todo el panel— no podían correr allí. Y no había forma de
 * notarlo leyendo el código: `CERT_EMAIL`/`CERT_PASS` existen, pero solo los usa `certificacion/`.
 *
 * <p>Los valores por defecto son los de siempre, así que en local no cambia nada.
 */
const deEntorno = (correo: string, clave: string, cuenta: string) => ({
  correo: process.env[`CERT_${cuenta}_EMAIL`] ?? correo,
  clave: process.env[`CERT_${cuenta}_PASS`] ?? clave,
});

export const CLIENTE = deEntorno('cert-cliente@local.test', 'CertLocal2026!', 'CLIENTE');
export const ADMIN = deEntorno('cert-admin@local.test', 'CertLocal2026!', 'ADMIN');

/**
 * La cuenta con papel OPERATOR: quien da soporte y procesa pedidos.
 *
 * <p>No existía y por eso NADA comprobaba en el navegador lo que ve ese papel. El panel dejaba entrar a
 * un operador en dieciocho pantallas que el backend reserva a administración —catálogo, proveedores,
 * precios, facturación, usuarios—, y se descubrió leyendo las rutas, no corriendo la certificación.
 * Misma contraseña que las otras dos; se creó a mano en la base local, como ellas, porque el alta por la
 * API exige CAPTCHA.
 */
export const OPERADOR = deEntorno('cert-operador@local.test', 'CertLocal2026!', 'OPERADOR');

/** Las dos cookies de la sesión: la credencial, que la página no puede leer, y su testigo contra otras webs. */
const COOKIE_CSRF = '__Host-nx_csrf';
const COOKIES_DE_SESION = new Set(['__Host-nx_sesion', COOKIE_CSRF]);

/**
 * Lo que necesita una llamada directa a la API para hacerse como quien ha entrado en esta pestaña, o `null`
 * si no hay nadie. Las cookies las pone solas `page.request`; lo que cambia algo exige además estas dos
 * cabeceras, que son las que un navegador manda desde nuestra web.
 */
export async function cabecerasDeSesion(page: Page): Promise<Record<string, string> | null> {
  const csrf = (await page.context().cookies()).find((cookie) => cookie.name === COOKIE_CSRF);
  return csrf ? { Origin: new URL(page.url()).origin, 'X-XSRF-TOKEN': csrf.value } : null;
}

type Cookies = Awaited<ReturnType<BrowserContext['storageState']>>['cookies'];

interface SesionGuardada {
  readonly cookies: Cookies;
  readonly cuando: number;
}

/**
 * Cuánto se da por buena una sesión guardada.
 *
 * <p>Se guardan solo SUS cookies. Copiarlo todo arrastraba el país, el idioma y la cesta de una prueba a
 * las siguientes, que se ejecutaban en inglés y se saltaban en vez de fallar.
 */
const VIGENCIA_MS = 12 * 60 * 1000;

const CARPETA = join(__dirname, '..', 'resultados', 'sesiones');

function fichero(base: string, correo: string): string {
  return join(CARPETA, `${base.replace(/[^a-z0-9]/gi, '-')}-${correo.replace(/[^a-z0-9]/gi, '-')}.json`);
}

function lee(base: string, correo: string): SesionGuardada | null {
  const ruta = fichero(base, correo);
  if (!existsSync(ruta)) {
    return null;
  }
  try {
    const guardada = JSON.parse(readFileSync(ruta, 'utf8')) as SesionGuardada;
    return Date.now() - guardada.cuando < VIGENCIA_MS ? guardada : null;
  } catch {
    return null;
  }
}

function escribe(base: string, correo: string, sesion: SesionGuardada): void {
  mkdirSync(CARPETA, { recursive: true });
  writeFileSync(fichero(base, correo), JSON.stringify(sesion), 'utf8');
}


/**
 * Entra con la cuenta indicada y deja la pestaña en la portada, con sesión.
 *
 * <p>La primera vez se entra POR EL FORMULARIO de verdad —es lo que certifica que recoge las
 * credenciales, las manda y guarda la sesión—; las siguientes se repone lo guardado.
 */
export async function entra(
  page: Page,
  base: string,
  cuenta: { correo: string; clave: string },
): Promise<void> {
  const guardada = lee(base, cuenta.correo);
  if (guardada && (await sigueViva(page, base, guardada))) {
    await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
    return;
  }

  /*
   * Se VACÍA la pestaña antes de ir al formulario.
   *
   * <p>Sin esto, una prueba que entra dos veces sobre la misma pestaña —y las hay: la de la barra de
   * pestañas recorre dos pantallas— se encontraba con que la segunda vez la sesión guardada ya no
   * valía, tomaba el camino del formulario, y la sesión anterior SEGUÍA en el navegador.
   * `soloSinSesion` hace entonces lo que debe —no dejar entrar encima de una sesión abierta— y rebota
   * `/login` al catálogo, así que el campo de correo no aparecía nunca.
   *
   * <p>El fallo se leía como «el acceso no se puede usar en móvil», que es un defecto de la
   * aplicación, cuando lo que fallaba era el arnés.
   */
  await page.context().clearCookies();
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      /* una ventana privada puede negarse; entonces no había nada que limpiar */
    }
  });

  await rellenaYEnvia(page, base, cuenta);

  const estado = await page.context().storageState();
  const cookies = estado.cookies.filter((cookie) => COOKIES_DE_SESION.has(cookie.name));
  escribe(base, cuenta.correo, { cookies, cuando: Date.now() });
}

/** Cuántas veces se intenta entrar por el formulario antes de rendirse. */
const INTENTOS_DE_ACCESO = 3;

/**
 * Rellena el formulario y espera a salir de `/login`, reintentando si el limitador nos frena.
 *
 * <p>El backend limita los accesos —a partir del undécimo en poco rato responde 429— y la pantalla se
 * queda donde está. Eso se manifestaba como un `waitForURL` agotando treinta segundos con un mensaje
 * que no menciona el motivo («waiting for navigation until load»), y la prueba pasaba al reintento
 * porque para entonces la ventana del limitador ya había corrido.
 *
 * <p>Un fallo así es peor que uno rojo: se etiqueta como «inestable», se normaliza, y a partir de ahí
 * cualquier avería de verdad en el acceso se lee igual y no se investiga. Aquí se reintenta a
 * propósito, se ESPERA a que pase la ventana en vez de repetir en vano, y si aun así no se entra se
 * dice por qué.
 */
async function rellenaYEnvia(
  page: Page,
  base: string,
  cuenta: { correo: string; clave: string },
): Promise<void> {
  for (let intento = 1; intento <= INTENTOS_DE_ACCESO; intento++) {
    await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
    await page.locator('input[type="email"]').first().fill(cuenta.correo);
    await page.locator('input[type="password"]').first().fill(cuenta.clave);
    await page.locator('button[type="submit"]').first().click();

    try {
      await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15_000 });
      return;
    } catch {
      if (intento === INTENTOS_DE_ACCESO) {
        throw new Error(
          `no se pudo entrar con ${cuenta.correo} tras ${INTENTOS_DE_ACCESO} intentos. La causa ` +
            'habitual es el limitador de accesos del backend (429): la batería entra muchas veces en ' +
            'poco rato. Si se repite, sube la vigencia de la sesión guardada en vez de reintentar más.',
        );
      }
      // Se espera a que corra la ventana del limitador. Repetir al instante solo gasta otro intento.
      await page.waitForTimeout(20_000);
    }
  }
}

/**
 * ¿La sesión guardada sigue valiendo? Deja sus cookies puestas para preguntarlo.
 *
 * <p>Se pregunta al backend en vez de fiarse del reloj: otra prueba puede haberla cerrado, y entonces la
 * tanda entera acusa a la aplicación de cosas que no ha hecho —«no aparece el menú de la cuenta»—.
 */
async function sigueViva(page: Page, base: string, guardada: SesionGuardada): Promise<boolean> {
  if (guardada.cookies.length === 0) {
    return false;
  }
  await page.context().addCookies(guardada.cookies);
  const respuesta = await page.request.get(`${base}/api/me/profile`).catch(() => null);
  return !!respuesta && respuesta.ok();
}

/** Olvida la sesión guardada: hace falta después de certificar el cierre de sesión. */
export function olvida(base: string, correo: string): void {
  try {
    const ruta = fichero(base, correo);
    if (existsSync(ruta)) {
      writeFileSync(ruta, JSON.stringify({ cookies: [], cuando: 0 }), 'utf8');
    }
  } catch {
    /* si no se puede borrar, la siguiente prueba entrará por el formulario: es correcto igualmente */
  }
}
