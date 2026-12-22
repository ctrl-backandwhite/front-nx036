import { COOKIE_CSRF } from './sesion-del-navegador';

const DE_VERDAD = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;

/**
 * SOLO PARA PRUEBAS: deja el navegador con sesión, o sin ella.
 *
 * <p>No se escribe la cookie: el navegador simulado cumple la norma y rechaza una `__Host-` fuera de HTTPS.
 * Se añade a lo que devuelve `document.cookie`, y las demás cookies siguen funcionando igual.
 */
export function conSesionDePrueba(hay: boolean, marca = 'marca'): void {
  Object.defineProperty(document, 'cookie', {
    configurable: true,
    get: () => {
      const resto = DE_VERDAD.get!.call(document) as string;
      return hay ? [`${COOKIE_CSRF}=${marca}`, resto].filter(Boolean).join('; ') : resto;
    },
    set: (valor: string) => DE_VERDAD.set!.call(document, valor),
  });
}
