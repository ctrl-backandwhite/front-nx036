import { Signal, afterNextRender, signal } from '@angular/core';

/**
 * Cierto cuando Angular ya atiende la página; falso en el HTML que llega del servidor.
 *
 * <p>QUÉ SE ROMPÍA. Ese HTML ya enseña los formularios, pero nadie escucha su envío todavía. Pulsar «Entrar» en ese
 * hueco lo enviaba el NAVEGADOR, por su cuenta: `/login?…contrasena=…`, con la contraseña en el historial y en el
 * registro del servidor (24-dic-2026).
 *
 * <p>Con el botón de envío desactivado mientras tanto no se puede enviar de ninguna forma: Intro tampoco funciona si el
 * botón del formulario está desactivado. Se llama desde un campo del componente.
 */
export function paginaLista(): Signal<boolean> {
  const lista = signal(false);
  afterNextRender(() => lista.set(true));
  return lista.asReadonly();
}
