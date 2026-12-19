import { render, screen } from '@testing-library/angular';
import { beforeEach, describe, expect, it } from 'vitest';
import { Pedido } from '../../domain/model/pedido';
import { ResumenDePago } from './resumen-de-pago';

const pedido = (parcial: Partial<Pedido> = {}): Pedido => ({
  id: 'o1',
  numero: 'NX-0001',
  estado: 'PAID',
  cancelable: false,
  subtotalFormateado: '45,00 €',
  envioFormateado: '4,00 €',
  arancelFormateado: '',
  impuestosFormateado: '8,19 €',
  descuentoFormateado: '',
  totalFormateado: '47,19 €',
  lineas: [],
  ...parcial,
});

describe('ResumenDePago', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  /**
   * Lo que sobró de la subvención del arancel se devolvió antes del IVA (19-dic-2026). El pedido lo enseña
   * en su propia línea, con el importe que escribe el servidor, para que lo visto sume el total cobrado.
   */
  it('enseña el descuento por la compra en su propia línea', async () => {
    await render(ResumenDePago, {
      inputs: { pedido: pedido({ descuentoPorLaCompraFormateado: '10,00 €' }) },
    });

    const fila = screen.getByTestId('pedido-descuento-compra');
    expect(fila).toHaveTextContent('Descuento por tu compra');
    expect(fila).toHaveTextContent('−10,00 €');
  });

  it('sin descuento por la compra no pinta la fila', async () => {
    await render(ResumenDePago, { inputs: { pedido: pedido() } });

    expect(screen.queryByTestId('pedido-descuento-compra')).toBeNull();
  });
});
