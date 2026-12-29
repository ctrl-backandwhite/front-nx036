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

  it('un pedido anterior conserva su línea de IVA y no dice que vaya incluido', async () => {
    await render(ResumenDePago, { inputs: { pedido: pedido() } });

    expect(screen.getByTestId('pedido-iva')).toHaveTextContent('8,19 €');
    expect(screen.queryByTestId('iva-incluido')).toBeNull();
  });

  it('con el IVA dentro no hay línea: se dice junto al total', async () => {
    await render(ResumenDePago, {
      inputs: { pedido: pedido({ impuestosFormateado: '', iva: { modo: 'incluido' } }) },
    });

    expect(screen.queryByTestId('pedido-iva')).toBeNull();
    expect(screen.getByTestId('iva-incluido')).toHaveTextContent('IVA incluido');
  });

  it('si se paga al recibir, enseña la estimación', async () => {
    await render(ResumenDePago, {
      inputs: {
        pedido: pedido({
          impuestosFormateado: '',
          iva: { modo: 'al-recibir', tasa: 19, importeFormateado: '19.000 COP' },
        }),
      },
    });

    expect(screen.getByTestId('iva-al-recibir')).toHaveTextContent('19.000 COP');
    expect(screen.queryByTestId('iva-incluido')).toBeNull();
  });
});
