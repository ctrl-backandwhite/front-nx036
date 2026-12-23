import { CanMatchFn } from '@angular/router';

/**
 * «Esta sección solo atiende direcciones que empiecen por…». Decide sin descargar nada.
 *
 * <p>Varias secciones en diferido cuelgan del mismo camino vacío, y para saber si una dirección es suya el
 * enrutador tenía que DESCARGAR sus rutas, una detrás de otra: abrir «Mi cuenta» bajaba antes las de cesta,
 * pago, pedidos y saldo. Medido en PRO el 23-dic-2026: 15 peticiones en fila y 3,6 s con la pantalla quieta.
 *
 * <p>Cada comienzo es el camino completo o sus primeros tramos (`admin/support`); la cadena vacía es la raíz de
 * la sección. Una ruta nueva que falte aquí sería inalcanzable, y por eso `app.routes.spec.ts` comprueba que
 * cada sección admite TODAS las que declara.
 */
export function coincideSiEmpiezaPor(...comienzos: readonly string[]): CanMatchFn {
  const admitidos = comienzos.map((comienzo) => comienzo.split('/').filter(Boolean));
  return (_ruta, segmentos) =>
    admitidos.some((tramos) =>
      tramos.length === 0
        ? segmentos.length === 0
        : tramos.every((tramo, i) => segmentos[i]?.path === tramo),
    );
}
