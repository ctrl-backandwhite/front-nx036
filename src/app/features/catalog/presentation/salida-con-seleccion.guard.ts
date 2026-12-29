import { CanDeactivateFn } from '@angular/router';

/** Una pantalla que puede tener algo a medias y quiere preguntar antes de que la dejen. */
export interface PantallaConSalida {
  puedeSalir(): boolean | Promise<boolean>;
}

/**
 * No deja salir de la ficha con una selección a medias. Quien decide —y quien pregunta— es la pantalla;
 * esto solo la escucha, y por eso cabe en el paquete inicial sin arrastrar nada de la ficha.
 */
export const preguntaAntesDeSalir: CanDeactivateFn<PantallaConSalida | null> = (pantalla) =>
  pantalla?.puedeSalir?.() ?? true;
