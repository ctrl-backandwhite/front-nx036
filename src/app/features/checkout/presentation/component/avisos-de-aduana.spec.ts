import { render, screen } from '@testing-library/angular';
import { CotizacionDeEnvio } from '../../domain/model/cotizacion-de-envio';
import { AvisosDeAduana } from './avisos-de-aduana';

const monta = (parcial: Partial<CotizacionDeEnvio>) =>
  render(AvisosDeAduana, {
    inputs: {
      hayPais: true,
      cotizacion: { cubierto: true, aduanaBloqueada: true, limiteDeAduana: '150 EUR', ...parcial },
    },
  });

describe('AvisosDeAduana', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('si el que no cabe es un artículo, pide quitarlo en vez de reducir el pedido', async () => {
    await monta({ bloqueadoPorUnArticulo: true });

    expect(screen.getByRole('alert')).toHaveTextContent('Uno de tus artículos');
    expect(screen.getByRole('alert')).toHaveTextContent('150 EUR');
  });

  it('en los destinos que no dividen sigue pidiendo ajustar el pedido', async () => {
    await monta({ bloqueadoPorUnArticulo: false });

    expect(screen.getByRole('alert')).toHaveTextContent('Tu pedido supera el límite');
  });
});
