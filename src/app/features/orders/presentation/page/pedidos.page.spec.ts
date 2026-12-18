import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exito, fallo } from '@shared/result/result';
import { creaError } from '@shared/error/app-error';
import { ResumenDePedido } from '../../domain/model/pedido';
import { CRITERIO_VACIO, PaginaDePedidos } from '../../domain/model/criterio-de-pedidos';
import { ListaPedidos } from '../../application/use-case/lista-pedidos.use-case';
import { CancelacionDePedido } from '../service/cancelacion-de-pedido';
import { PedidosPage } from './pedidos.page';

/**
 * Los botones de cancelar, con más margen del habitual.
 *
 * <p>El listado se pinta dos veces —la tabla del escritorio y las tarjetas del móvil, que en el
 * navegador se ocultan con clases— y estas pruebas comparten máquina con las de los demás contextos. Con
 * el plazo de un segundo que trae la biblioteca, la espera se agotaba por carga y no por un fallo real.
 */
function botonesDeCancelar(): Promise<HTMLElement[]> {
  return screen.findAllByRole('button', { name: 'Cancelar pedido' }, { timeout: 3000 });
}

/** Una página como la que devuelve el servidor, con los pedidos dados. */
const pagina = (
  items: readonly ResumenDePedido[],
  parcial: Partial<PaginaDePedidos> = {},
): PaginaDePedidos => ({
  items,
  pagina: 0,
  total: items.length,
  totalDePaginas: items.length ? 1 : 0,
  anos: ['2026'],
  ...parcial,
});

const pedido = (parcial: Partial<ResumenDePedido>): ResumenDePedido => ({
  id: '1',
  numero: 'NX-0001',
  estado: 'PAID',
  cancelable: false,
  totalFormateado: '12,00 €',
  articulos: 2,
  realizadoEl: '2026-05-10T12:00:00Z',
  ...parcial,
});

/**
 * Las pruebas se corren en español: el idioma sale de la cookie de preferencias y, sin ella, el
 * navegador de las pruebas pide inglés. Fijarla aquí deja las comprobaciones sobre el diccionario real
 * en vez de un doble que las volvería ciegas a una clave que falte.
 */
function enEspanol(): void {
  document.cookie = 'nx036-locale=es';
}

describe('PedidosPage', () => {
  const lista = { ejecuta: vi.fn() };
  const cancelacion = { pide: vi.fn() };

  const monta = () =>
    render(PedidosPage, {
      providers: [
        provideRouter([]),
        { provide: ListaPedidos, useValue: lista },
        { provide: CancelacionDePedido, useValue: cancelacion },
      ],
    });

  beforeEach(() => {
    enEspanol();
    vi.resetAllMocks();
  });

  it('enseña los pedidos con su número y su total ya formateado', async () => {
    lista.ejecuta.mockResolvedValue(exito(pagina([pedido({})])));

    await monta();

    // La tabla de escritorio y las tarjetas de móvil conviven en el árbol; en el navegador se ocultan
    // con clases, así que aquí las dos aparecen y se busca «todas».
    expect(await screen.findAllByText('NX-0001')).not.toHaveLength(0);
    expect(screen.getAllByText('12,00 €').length).toBeGreaterThan(0);
  });

  /**
   * El listado ocupa el ancho de la página, como «Mis favoritos» (18-dic-2026). Con `max-w-5xl` los filtros
   * partían en dos filas y a los lados sobraba media pantalla.
   */
  it('el listado no se limita a un ancho máximo', async () => {
    lista.ejecuta.mockResolvedValue(exito(pagina([pedido({})])));

    await monta();

    const listado = await screen.findByTestId('pedidos-listado');
    expect(listado.className).not.toMatch(/max-w-/);
  });

  /** «Sin pedidos» y «sin resultados» son dos vacíos distintos y se dicen distinto. */
  it('sin ningún pedido invita al catálogo', async () => {
    lista.ejecuta.mockResolvedValue(exito(pagina([])));

    await monta();

    expect(await screen.findByRole('link', { name: 'Ver catálogo' })).toBeInTheDocument();
  });

  it('un fallo al leer deja el mismo vacío, sin romper la pantalla', async () => {
    lista.ejecuta.mockResolvedValue(fallo(creaError('sin-conexion')));

    await monta();

    expect(await screen.findByRole('link', { name: 'Ver catálogo' })).toBeInTheDocument();
  });

  it('al filtrar por un número que no existe avisa de que no hay resultados', async () => {
    lista.ejecuta
      .mockResolvedValueOnce(exito(pagina([pedido({}), pedido({ id: '2', numero: 'NX-0002' })])))
      .mockResolvedValueOnce(exito(pagina([])));

    const vista = await monta();
    await screen.findAllByText('NX-0001');
    vista.fixture.componentInstance['cambiaCriterio']({ ...CRITERIO_VACIO, texto: 'ZZZ' });

    expect(
      await screen.findByText('Ningún pedido coincide con los filtros.', {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    // «Sin resultados» y no «no tienes pedidos»: hay filtros puestos.
    expect(screen.queryByRole('link', { name: 'Ver catálogo' })).toBeNull();
  });

  /* ---------------------------------------------------- paginado y filtros en el servidor */

  it('la primera carga pide la página 0 sin filtros', async () => {
    lista.ejecuta.mockResolvedValue(exito(pagina([pedido({})])));

    await monta();
    await screen.findAllByText('NX-0001');

    expect(lista.ejecuta).toHaveBeenCalledWith(CRITERIO_VACIO, 0);
  });

  it('un filtro nuevo vuelve a la primera página y pide UNA vez tras la pausa, no por tecla', async () => {
    lista.ejecuta.mockResolvedValue(exito(pagina([pedido({})], { total: 120, totalDePaginas: 3 })));
    const vista = await monta();
    await screen.findAllByText('NX-0001');
    const pantalla = vista.fixture.componentInstance;
    pantalla['cambiaPagina'](2);
    lista.ejecuta.mockClear();

    vi.useFakeTimers();
    try {
      pantalla['cambiaCriterio']({ ...CRITERIO_VACIO, texto: '9' });
      pantalla['cambiaCriterio']({ ...CRITERIO_VACIO, texto: '93' });
      pantalla['cambiaCriterio']({ ...CRITERIO_VACIO, texto: '932' });
      expect(lista.ejecuta).not.toHaveBeenCalled();
      vi.advanceTimersByTime(300);
    } finally {
      vi.useRealTimers();
    }

    expect(lista.ejecuta).toHaveBeenCalledTimes(1);
    expect(lista.ejecuta).toHaveBeenCalledWith({ ...CRITERIO_VACIO, texto: '932' }, 0);
  });

  it('el paginador pide la página siguiente y dice dónde se está', async () => {
    lista.ejecuta.mockResolvedValue(exito(pagina([pedido({})], { total: 120, totalDePaginas: 3 })));

    await monta();
    await screen.findAllByText('NX-0001');
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Siguiente|Next/ }));

    expect(lista.ejecuta).toHaveBeenLastCalledWith(CRITERIO_VACIO, 1);
  });

  it('con una sola página no se enseña el paginador', async () => {
    lista.ejecuta.mockResolvedValue(exito(pagina([pedido({})])));

    await monta();
    await screen.findAllByText('NX-0001');

    expect(screen.queryByRole('button', { name: /Siguiente|Next/ })).toBeNull();
  });

  it('el contador enseña los de la página sobre el total del servidor', async () => {
    lista.ejecuta.mockResolvedValue(exito(pagina([pedido({})], { total: 120, totalDePaginas: 3 })));

    await monta();
    await screen.findAllByText('NX-0001');

    expect(screen.getByText(/Mostrando/).textContent).toMatch(/1\s*\/\s*120/);
  });

  it('una respuesta vieja que llega tarde no pisa a la de la última petición', async () => {
    // Filtrar rápido lanza dos peticiones; si la primera tarda más, no puede quedarse en pantalla.
    let sueltaLaVieja: (valor: unknown) => void = () => undefined;
    lista.ejecuta
      .mockResolvedValueOnce(exito(pagina([pedido({})], { total: 120, totalDePaginas: 3 })))
      .mockReturnValueOnce(new Promise((resolver) => (sueltaLaVieja = resolver)))
      .mockResolvedValueOnce(exito(pagina([pedido({ id: '3', numero: 'NX-0003' })])));
    const vista = await monta();
    await screen.findAllByText('NX-0001');
    const pantalla = vista.fixture.componentInstance;

    pantalla['cambiaPagina'](1);
    pantalla['cambiaPagina'](2);
    expect(await screen.findAllByText('NX-0003')).not.toHaveLength(0);
    sueltaLaVieja(exito(pagina([pedido({ id: '9', numero: 'NX-VIEJO' })])));
    await vista.fixture.whenStable();

    expect(screen.queryByText('NX-VIEJO')).toBeNull();
  });

  /**
   * Cancelar es lo único de esta pantalla que cambia datos: si sale bien hay que releer, porque el
   * servidor decide además si el pedido pasa a REEMBOLSADO.
   */
  it('tras cancelar con éxito vuelve a leer el listado', async () => {
    lista.ejecuta.mockResolvedValue(exito(pagina([pedido({ cancelable: true })])));
    cancelacion.pide.mockResolvedValue(true);

    await monta();
    await userEvent.click((await botonesDeCancelar())[0]);

    expect(cancelacion.pide).toHaveBeenCalledWith('1', undefined);
    expect(lista.ejecuta).toHaveBeenCalledTimes(2);
  });

  it('si se arrepiente, no se relee nada', async () => {
    lista.ejecuta.mockResolvedValue(exito(pagina([pedido({ cancelable: true })])));
    cancelacion.pide.mockResolvedValue(false);

    await monta();
    await userEvent.click((await botonesDeCancelar())[0]);

    expect(lista.ejecuta).toHaveBeenCalledTimes(1);
  });
});
