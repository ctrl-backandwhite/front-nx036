import { render, screen } from '@testing-library/angular';
import { EstadoDeRegistro } from '../../../domain/logistica/model/registro-almacen';
import { InsigniaDeRegistro } from './insignia-de-registro';

describe('InsigniaDeRegistro', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  const casos: [EstadoDeRegistro, string, string][] = [
    ['PENDING', 'Pendiente de enviar', 'badge-warning'],
    ['REGISTERED', 'Registrado en el almacén', 'badge-success'],
    ['FAILED', 'Fallido', 'badge-error'],
    ['CANCELLED', 'Cancelado', 'badge-ghost'],
  ];

  it.each(casos)('%s se dice con texto y con su color de tema', async (estado, texto, clase) => {
    await render(InsigniaDeRegistro, { inputs: { estado } });
    expect(screen.getByText(texto).className).toContain(clase);
  });
});
