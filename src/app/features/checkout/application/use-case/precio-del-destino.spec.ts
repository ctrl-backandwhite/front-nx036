import { signal } from '@angular/core';
import { CotizacionDeEnvio } from '../../domain/model/cotizacion-de-envio';
import { ItemDelPedido } from '../../domain/model/pedido';
import { conElPrecioDelDestino } from './precio-del-destino';
import { VistaDeValoracion } from './valora-la-compra.use-case';

const ITEM = { productId: 'p1', variantId: 'v1', cantidad: 2 } as ItemDelPedido;

const A_HUNGRIA = {
  cubierto: true,
  subtotalFormateado: '13,22 €',
  lineas: [
    {
      productId: 'p1',
      variantId: 'v1',
      cantidad: 2,
      unitarioFormateado: '6,61 €',
      totalDeLineaFormateado: '13,22 €',
    },
  ],
} as CotizacionDeEnvio;

function monta(inicial?: CotizacionDeEnvio) {
  const cotizacion = signal<CotizacionDeEnvio | undefined>(inicial);
  const cargando = signal(false);
  const recargas = { n: 0 };
  const cesta: VistaDeValoracion = {
    subtotal: signal('12,60 €'),
    unitario: () => '6,30 €',
    totalDeLinea: () => '12,60 €',
    recarga: () => void recargas.n++,
  };
  return { vista: conElPrecioDelDestino(cesta, { cotizacion, cargando }), cotizacion, cargando, recargas };
}

describe('conElPrecioDelDestino', () => {
  it('con destino cotizado, líneas y subtotal llevan el IVA del país de entrega', () => {
    const { vista } = monta(A_HUNGRIA);

    expect(vista.subtotal()).toBe('13,22 €');
    expect(vista.unitario(ITEM)).toBe('6,61 €');
    expect(vista.totalDeLinea(ITEM)).toBe('13,22 €');
  });

  it('sin destino, o con uno que no se cubre, valen los importes de la cesta', () => {
    const { vista, cotizacion } = monta();
    expect(vista.subtotal()).toBe('12,60 €');

    cotizacion.set({ ...A_HUNGRIA, cubierto: false });
    expect(vista.subtotal()).toBe('12,60 €');
    expect(vista.totalDeLinea(ITEM)).toBe('12,60 €');
  });

  it('al cambiar la cantidad no enseña el total de las unidades de antes', () => {
    const { vista, cargando } = monta(A_HUNGRIA);
    const tres = { ...ITEM, cantidad: 3 };

    cargando.set(true);
    expect(vista.totalDeLinea(tres)).toBe('…');

    // Si la cotización falló no se queda esperando para siempre.
    cargando.set(false);
    expect(vista.totalDeLinea(tres)).toBe('12,60 €');
  });

  it('recargar vuelve a pedir los de la cesta', () => {
    const { vista, recargas } = monta(A_HUNGRIA);
    vista.recarga();
    expect(recargas.n).toBe(1);
  });
});
