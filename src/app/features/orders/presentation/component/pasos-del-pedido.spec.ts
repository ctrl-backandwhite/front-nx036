import { render, screen } from '@testing-library/angular';
import { beforeEach, describe, expect, it } from 'vitest';
import { Pedido } from '../../domain/model/pedido';
import { PasosDelPedido } from './pasos-del-pedido';

const pedido = (parcial: Partial<Pedido> = {}): Pedido => ({
  id: 'o1',
  numero: 'NX-1',
  estado: 'FORWARDED',
  cancelable: false,
  subtotalFormateado: '',
  envioFormateado: '',
  arancelFormateado: '',
  impuestosFormateado: '',
  descuentoFormateado: '',
  totalFormateado: '',
  lineas: [],
  ...parcial,
});

describe('PasosDelPedido', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('pinta los siete pasos con su texto traducido', async () => {
    await render(PasosDelPedido, { inputs: { pedido: pedido() } });

    expect(screen.getAllByRole('listitem')).toHaveLength(7);
    for (const texto of ['Pedido al proveedor', 'Camino del almacén', 'En el almacén']) {
      expect(screen.getByText(texto)).toBeTruthy();
    }
  });

  it('marca como actual «Camino del almacén» cuando la compra va hacia el almacén', async () => {
    const { container } = await render(PasosDelPedido, {
      inputs: { pedido: pedido({ etapaDeCompra: 'TO_WAREHOUSE' }) },
    });

    const actuales = container.querySelectorAll('li .ring-4');
    expect(actuales).toHaveLength(1);
    expect(actuales[0].closest('li')?.textContent).toContain('Camino del almacén');
    expect(container.querySelectorAll('li .bg-emerald-500')).toHaveLength(4);
  });

  it('un pedido cancelado no pinta pasos', async () => {
    await render(PasosDelPedido, { inputs: { pedido: pedido({ estado: 'CANCELLED' }) } });

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});
