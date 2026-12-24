import { render, screen } from '@testing-library/angular';
import { afterEach, describe, expect, it } from 'vitest';
import { LineaDePedido } from '../../domain/model/pedido';
import { ProductosDelPedido } from './productos-del-pedido';

const LINEA: LineaDePedido = {
  id: 'l1',
  titulo: 'Reloj',
  cantidad: 2,
  precioUnitarioFormateado: '2,17 €',
  totalDeLineaFormateado: '4,34 €',
};

/** «/ud» estaba escrito a mano: un comprador alemán lo veía en español. */
describe('ProductosDelPedido', () => {
  afterEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it.each([
    ['es', '/ud'],
    ['de', '/Stk.'],
    ['zh', '/件'],
  ])('en «%s» el precio por unidad dice «%s»', async (idioma, unidad) => {
    document.cookie = `nx036-locale=${idioma}`;
    await render(ProductosDelPedido, { inputs: { lineas: [LINEA] } });

    // El alemán y el chino se descargan aparte: con la batería entera en marcha, cinco segundos no siempre bastan.
    const texto = await screen.findByText(
      (_, e) => !e?.children.length && !!e?.textContent?.includes(unidad),
      undefined,
      { timeout: 20_000 },
    );
    expect(texto.textContent?.replace(/\s+/g, ' ').trim()).toBe(`2,17 € ${unidad} · 2`);
  }, 30_000);
});
