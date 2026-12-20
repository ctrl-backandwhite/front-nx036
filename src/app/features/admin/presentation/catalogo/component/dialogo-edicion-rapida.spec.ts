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
  const lista = document.getElementById('edicion-paises') as HTMLSelectElement;
  return { guardados, lista };
}

describe('DialogoEdicionRapida: países del producto', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('enseña el selector con los países que ya tiene', async () => {
    const { lista } = await monta(['ES', 'CN']);
    expect(screen.getByText(t('admin.catalog.col.stock_countries'))).toBeInTheDocument();
    expect(Array.from(lista.selectedOptions).map((o) => o.value).sort()).toEqual(['CN', 'ES']);
  });

  it('si no se tocan los países, no se envían', async () => {
    const { guardados } = await monta(['ES']);
    await userEvent.click(screen.getByRole('button', { name: t('actions.save') }));
    expect(guardados).toHaveLength(1);
    expect(guardados[0].paisesConStock).toBeUndefined();
  });

  it('marcar otros países los envía', async () => {
    const { guardados, lista } = await monta([]);
    await userEvent.selectOptions(lista, ['ES', 'CN']);
    await userEvent.click(screen.getByRole('button', { name: t('actions.save') }));
    expect([...(guardados[0].paisesConStock ?? [])].sort()).toEqual(['CN', 'ES']);
  });

  it('quitar todos envía la lista vacía, que es como se borran', async () => {
    const { guardados, lista } = await monta(['ES']);
    await userEvent.deselectOptions(lista, ['ES']);
    await userEvent.click(screen.getByRole('button', { name: t('actions.save') }));
    expect(guardados[0].paisesConStock).toEqual([]);
  });

  it('una ficha sin países (ausente) se trata como vacía', async () => {
    const { guardados, lista } = await monta(undefined);
    expect(lista.selectedOptions.length).toBe(0);
    await userEvent.click(screen.getByRole('button', { name: t('actions.save') }));
    expect(guardados[0].paisesConStock).toBeUndefined();
  });
});
