import { render, screen } from '@testing-library/angular';
import { BloquePrecio } from './bloque-precio';

const destacado = { importe: 12.1, divisa: 'EUR', formateado: '12,10 €' };

describe('BloquePrecio', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('donde el IVA se paga al recibir, lo dice con su porcentaje', async () => {
    await render(BloquePrecio, { inputs: { destacado, iva: { modo: 'al-recibir', tasa: 19 } } });

    expect(screen.getByTestId('ficha-iva-al-recibir')).toHaveTextContent('IVA (19 %) se paga al recibir');
  });

  it('con el IVA dentro del precio no añade ningún aviso', async () => {
    await render(BloquePrecio, { inputs: { destacado, iva: { modo: 'incluido' } } });

    expect(screen.queryByTestId('ficha-iva-al-recibir')).toBeNull();
  });
});
