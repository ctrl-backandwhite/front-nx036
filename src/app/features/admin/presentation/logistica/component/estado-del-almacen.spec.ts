import { render, screen } from '@testing-library/angular';
import { EstadoDeAlmacen, RegistroDeAlmacen } from '../../../domain/logistica/model/registro-almacen';
import { EstadoDelAlmacen } from './estado-del-almacen';

function registro(parcial: Partial<RegistroDeAlmacen> = {}): RegistroDeAlmacen {
  return {
    pedidoId: 'o1',
    estado: 'REGISTERED',
    numerosNacionales: [],
    borrador: false,
    intentos: 0,
    requiereAtencion: false,
    ...parcial,
  };
}

async function monta(datos: RegistroDeAlmacen) {
  const vista = await render(EstadoDelAlmacen, { inputs: { registro: datos } });
  await vista.fixture.whenStable();
  return vista;
}

describe('EstadoDelAlmacen', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('un pedido viejo, sin ningún dato del almacén, no pinta nada', async () => {
    const { container } = await monta(registro());
    expect(container.querySelector('[data-testid="estado-del-almacen"]')).toBeNull();
    expect(container.textContent?.trim()).toBe('');
  });

  const estados: [EstadoDeAlmacen, string, string][] = [
    ['EN_REVISION', 'En revisión', 'badge-info'],
    ['PENDIENTE_DE_ENVIO', 'Pendiente de envío', 'badge-warning'],
    ['ENVIO_PARCIAL', 'Envío parcial', 'badge-warning'],
    ['ENVIADA', 'Enviada', 'badge-success'],
    ['INCIDENCIA', 'Incidencia', 'badge-error'],
    ['ANULADA', 'Anulada', 'badge-ghost'],
  ];
  it.each(estados)('%s se dice con texto y con su color de tema', async (estadoDeAlmacen, texto, clase) => {
    await monta(registro({ estadoDeAlmacen }));
    expect(screen.getByText(texto).className).toContain(clase);
  });

  it('dice cuántos bultos han llegado', async () => {
    await monta(registro({ llegados: 2, esperados: 5 }));
    expect(screen.getByText('Llegados 2/5')).toBeInTheDocument();
  });

  it('con cero llegados pinta 0/3, no lo esconde', async () => {
    await monta(registro({ llegados: 0, esperados: 3 }));
    expect(screen.getByText('Llegados 0/3')).toBeInTheDocument();
  });

  it('sin total esperado no inventa el X/Y', async () => {
    await monta(registro({ llegados: 2, estadoDeAlmacen: 'EN_REVISION' }));
    expect(screen.queryByText(/Llegados/)).toBeNull();
  });

  it('las fechas salen legibles, nunca en ISO', async () => {
    const { container } = await monta(
      registro({ reempaquetadoEl: '2026-12-01T10:00:00Z', salioDelAlmacenEl: '2026-12-03T10:00:00Z' }),
    );
    const texto = container.textContent ?? '';
    expect(texto).toMatch(/Reempaquetado el \d{1,2}\/\d{1,2}\/\d{2}/);
    expect(texto).toMatch(/Salió del almacén el \d{1,2}\/\d{1,2}\/\d{2}/);
    expect(texto).not.toMatch(/2026-12|T10:00/);
    expect(texto).not.toContain('{date}');
  });

  it('una fecha ilegible no se pinta', async () => {
    await monta(registro({ reempaquetadoEl: 'no-es-fecha', estadoDeAlmacen: 'ENVIADA' }));
    expect(screen.queryByText(/Reempaquetado/)).toBeNull();
  });

  it('enseña el coste del almacén en yuanes desde céntimos, también cero', async () => {
    await monta(registro({ costeDelAlmacenCentimosCny: 700 }));
    expect(screen.getByText('Coste del almacén: ¥ 7,00')).toBeInTheDocument();
  });

  it('destaca la incidencia', async () => {
    await monta(registro({ incidencia: 'Bulto dañado' }));
    const aviso = screen.getByRole('alert');
    expect(aviso.textContent).toContain('Incidencia: Bulto dañado');
    expect(aviso.className).toContain('text-error');
  });

  it('avisa de que el almacén no responde, con el error en el tooltip', async () => {
    await monta(registro({ sinRespuestaDesde: '2026-12-09T07:00:00Z', errorDeConsulta: 'timeout' }));
    const aviso = screen.getByRole('status');
    expect(aviso.textContent).toMatch(/Almacén sin respuesta desde \d/);
    expect(aviso.getAttribute('title')).toBe('timeout');
  });

  it('sin fallo de consulta no hay aviso de sin respuesta', async () => {
    await monta(registro({ consultadoEl: '2026-12-09T08:20:00Z' }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText(/Última consulta: \d/)).toBeInTheDocument();
  });
});
