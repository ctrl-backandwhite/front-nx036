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

  it('pinta cinco pasos y ninguno es cosa nuestra: ni el proveedor ni el almacén', async () => {
    const { container } = await render(PasosDelPedido, { inputs: { pedido: pedido() } });

    const pasos = screen.getAllByRole('listitem').map((paso) => paso.textContent?.trim());
    expect(pasos).toEqual(['Realizado', 'Pagado', 'En preparación', 'En camino', 'Entregado']);
    expect(container.querySelector('li .ring-4')?.closest('li')?.textContent).toContain(
      'En preparación',
    );
    expect(container.querySelectorAll('li .bg-emerald-500')).toHaveLength(3);
  });

  it('un pedido cancelado no pinta pasos', async () => {
    await render(PasosDelPedido, { inputs: { pedido: pedido({ estado: 'CANCELLED' }) } });

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});
