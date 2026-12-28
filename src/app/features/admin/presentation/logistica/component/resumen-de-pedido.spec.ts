import { render, screen } from '@testing-library/angular';
import { FichaDePedido } from '../../../domain/logistica/model/pedido';
import { ResumenDePedido } from './resumen-de-pedido';

/**
 * El desglose del cobro en el panel.
 *
 * <p>Conviven dos clases de pedido: los de antes, con el impuesto sumado aparte, y los de ahora, con el
 * IVA dentro de cada importe. Pintar el IVA de los segundos encima del total haría que las líneas no
 * sumaran, y quien lo revise creería que se cobró dos veces.
 */
async function monta(parcial: Partial<FichaDePedido>) {
  const pedido = {
    id: 'o1',
    subtotalFormateado: '12,10 €',
    envioFormateado: '6,05 €',
    impuestosFormateado: '3,15 €',
    totalFormateado: '18,15 €',
    bultos: [],
    lineas: [],
    ...parcial,
  } as unknown as FichaDePedido;
  const vista = await render(ResumenDePedido, { inputs: { pedido } });
  await vista.fixture.whenStable();
  vista.fixture.detectChanges();
}

describe('ResumenDePedido', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('con el IVA dentro lo informa debajo del total, no como un sumando', async () => {
    await monta({ ivaIncluido: true });

    const linea = screen.getByTestId('admin-iva-incluido');
    expect(linea).toHaveTextContent('3,15 €');
    expect(screen.queryByTestId('admin-impuestos-aparte')).toBeNull();
    const total = screen.getByText('18,15 €');
    expect(total.compareDocumentPosition(linea)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('un pedido antiguo conserva su línea de impuestos encima del total', async () => {
    await monta({ ivaIncluido: false });

    const linea = screen.getByTestId('admin-impuestos-aparte');
    expect(linea).toHaveTextContent('3,15 €');
    expect(screen.queryByTestId('admin-iva-incluido')).toBeNull();
    const total = screen.getByText('18,15 €');
    expect(total.compareDocumentPosition(linea)).toBe(Node.DOCUMENT_POSITION_PRECEDING);
  });
});
