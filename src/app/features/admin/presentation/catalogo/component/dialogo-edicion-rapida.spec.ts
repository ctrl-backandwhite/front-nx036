import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { CambiosDeFicha, FichaDeProducto } from '../../../domain/catalogo/model/ficha-de-producto';
import es from '@shared/i18n/dictionary/es';
import { DialogoEdicionRapida } from './dialogo-edicion-rapida';

const t = (clave: string): string => es[clave] ?? clave;

function ficha(paises: string[] | undefined): FichaDeProducto {
  return {
    id: 'p1',
    slug: 'gorro',
    titulo: 'Gorro',
    tituloZh: '帽子',
    origen: '1688',
    idExterno: 'E1',
    estado: 'ACTIVE',
    moq: 1,
    divisa: 'CNY',
    ventasMensuales: 0,
    yuanes: {},
    yuanesFormateados: {},
    imagenes: [],
    variantes: [],
    ejes: [],
    tramos: [],
    titulosPorIdioma: {},
    paisesConStock: paises,
  };
}

async function monta(paises: string[] | undefined) {
  const guardados: CambiosDeFicha[] = [];
  await render(DialogoEdicionRapida, {
    inputs: { ficha: ficha(paises) },
    on: { guarda: (c: CambiosDeFicha) => guardados.push(c) },
  });
  const casilla = (codigo: string) =>
    document.querySelector<HTMLInputElement>(`#edicion-paises input[value=${codigo}]`)!;
  const marcadas = () =>
    Array.from(document.querySelectorAll<HTMLInputElement>('#edicion-paises input:checked')).map((c) => c.value);
  return { guardados, casilla, marcadas };
}

describe('DialogoEdicionRapida: países del producto', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('enseña el selector con los países que ya tiene', async () => {
    const { marcadas } = await monta(['ES', 'CN']);
    expect(screen.getByText(t('admin.catalog.col.stock_countries'))).toBeInTheDocument();
    expect(marcadas().sort()).toEqual(['CN', 'ES']);
  });

  it('si no se tocan los países, no se envían', async () => {
    const { guardados } = await monta(['ES']);
    await userEvent.click(screen.getByRole('button', { name: t('actions.save') }));
    expect(guardados).toHaveLength(1);
    expect(guardados[0].paisesConStock).toBeUndefined();
  });

  it('marcar otros países los envía', async () => {
    const { guardados, casilla } = await monta([]);
    await userEvent.click(casilla('ES'));
    await userEvent.click(casilla('CN'));
    await userEvent.click(screen.getByRole('button', { name: t('actions.save') }));
    expect([...(guardados[0].paisesConStock ?? [])].sort()).toEqual(['CN', 'ES']);
  });

  it('quitar todos envía la lista vacía, que es como se borran', async () => {
    const { guardados, casilla } = await monta(['ES']);
    await userEvent.click(casilla('ES'));
    await userEvent.click(screen.getByRole('button', { name: t('actions.save') }));
    expect(guardados[0].paisesConStock).toEqual([]);
  });

  it('una ficha sin países (ausente) se trata como vacía', async () => {
    const { guardados, marcadas } = await monta(undefined);
    expect(marcadas()).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: t('actions.save') }));
    expect(guardados[0].paisesConStock).toBeUndefined();
  });
});
