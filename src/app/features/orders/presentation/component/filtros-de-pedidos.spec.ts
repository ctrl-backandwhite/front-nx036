import { render, screen } from '@testing-library/angular';
import { CRITERIO_VACIO, CriterioDePedidos } from '../../domain/model/criterio-de-pedidos';
import { FiltrosDePedidos } from './filtros-de-pedidos';

/**
 * La barra de filtros de «Mis pedidos».
 *
 * <p>Lo que se fija aquí es que cada fecha viaje DENTRO de su etiqueta. Iban como hermanas sueltas en la
 * fila de filtros y, como la regla global de styles.css estira cualquier .input a todo el ancho, la fecha
 * bajaba a una línea propia y «Desde» quedaba suelto entre los desplegables, sin nada al lado (PRE,
 * 5-dic-2026).
 */
async function monta(criterio: CriterioDePedidos = CRITERIO_VACIO) {
  document.cookie = 'nx036-locale=es';
  const vista = await render(FiltrosDePedidos, { inputs: { criterio, anos: ['2026'] } });
  await vista.fixture.whenStable();
  return vista;
}

describe('FiltrosDePedidos', () => {
  it('cada fecha va dentro de su etiqueta, para que nunca se separen al partir la fila', async () => {
    await monta();

    const desde = screen.getByLabelText(/Desde|From/);
    const hasta = screen.getByLabelText(/Hasta|To/);

    expect(desde.closest('label')).not.toBeNull();
    expect(desde.closest('label')?.textContent).toMatch(/Desde|From/);
    expect(hasta.closest('label')?.textContent).toMatch(/Hasta|To/);
  });

  it('la fecha fuerza su ancho por encima de la regla global de los .input', async () => {
    await monta();

    // Sin el importante, la regla de styles.css (fuera de capa) gana a la utilidad y la fecha ocupa la fila.
    expect(screen.getByLabelText(/Desde|From/).className).toContain('w-35!');
  });
});
