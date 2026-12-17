import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { OpcionDeAmbito } from '../../../domain/gestion/port/precios.port';
import { SelectorDeCategorias } from './selector-de-categorias';

const ARBOL: OpcionDeAmbito[] = [
  { id: 'c1', nombre: 'Moda y Ropa' },
  { id: 'c2', nombre: 'Moda y Ropa › Calzado › Chanclas' },
  { id: 'c3', nombre: 'Hogar › Cocina' },
];

async function monta(elegidas: string[] = [], multiple = true) {
  const cambios: (readonly string[])[] = [];
  const vista = await render(SelectorDeCategorias, {
    inputs: { opciones: ARBOL, elegidas, multiple, idCampo: 'sel', marcador: 'Buscar…' },
    on: { cambia: (ids: readonly string[]) => cambios.push(ids) },
  });
  await vista.fixture.whenStable();
  vista.fixture.detectChanges();
  const asienta = async () => {
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
  };
  return { cambios, asienta };
}

const select = () => document.querySelector<HTMLSelectElement>('#sel')!;
const filtro = () => document.querySelector<HTMLInputElement>('#sel-filtro')!;
const textos = () => Array.from(select().querySelectorAll('option')).map((o) => o.textContent?.trim());

describe('SelectorDeCategorias', () => {
  it('ofrece todas las opciones con su ruta', async () => {
    await monta();
    expect(textos()).toContain('Moda y Ropa › Calzado › Chanclas');
  });

  it('el buscador filtra sin mayúsculas ni tildes', async () => {
    const { asienta } = await monta();
    await userEvent.type(filtro(), 'CHÁNCLAS');
    await asienta();
    expect(textos()).toEqual(['Moda y Ropa › Calzado › Chanclas']);
  });

  it('lo elegido sigue visible aunque no case', async () => {
    const { asienta } = await monta(['c3']);
    await userEvent.type(filtro(), 'chanclas');
    await asienta();
    expect(textos()).toEqual(['Moda y Ropa › Calzado › Chanclas', 'Hogar › Cocina']);
  });

  it('múltiple: emite todas las marcadas', async () => {
    const { cambios, asienta } = await monta();
    const opciones = select().querySelectorAll('option');
    opciones[0].selected = true;
    opciones[2].selected = true;
    select().dispatchEvent(new Event('change', { bubbles: true }));
    await asienta();
    expect(cambios.at(-1)).toEqual(['c1', 'c3']);
  });

  it('simple: emite una sola y deja la opción vacía para quitarla', async () => {
    const { cambios, asienta } = await monta([], false);
    expect(select().multiple).toBe(false);
    expect(textos()[0]).toBe('—');
    select().value = 'c2';
    select().dispatchEvent(new Event('change', { bubbles: true }));
    await asienta();
    expect(cambios.at(-1)).toEqual(['c2']);
    select().value = '';
    select().dispatchEvent(new Event('change', { bubbles: true }));
    await asienta();
    expect(cambios.at(-1)).toEqual([]);
  });
});
