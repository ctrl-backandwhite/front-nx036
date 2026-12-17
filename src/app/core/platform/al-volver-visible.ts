import { DestroyRef, inject } from '@angular/core';
import { Plataforma } from './plataforma';

/**
 * Ejecuta `accion` cada vez que la pestaña vuelve a ser visible.
 *
 * <p>Existe porque una pantalla que ya pidió sus datos no vuelve a pedirlos mientras su clave no cambie:
 * quien deja la pestaña abierta una hora y regresa vería el precio de hace una hora. El navegador avisa
 * con `visibilitychange` justo cuando esa persona vuelve a mirar.
 *
 * <p>Solo vale en contexto de inyección (constructor o campo): el oyente se retira solo cuando el
 * componente muere, así que no filtra nada. Al prerenderizar no hay documento y no hace nada.
 */
export function alVolverVisible(accion: () => void): void {
  const documento = inject(Plataforma).documentoSiLoHay;
  if (!documento) {
    return;
  }
  const oyente = () => {
    if (documento.visibilityState === 'visible') {
      accion();
    }
  };
  documento.addEventListener('visibilitychange', oyente);
  inject(DestroyRef).onDestroy(() => documento.removeEventListener('visibilitychange', oyente));
}
