import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CODIGOS_ISO_DE_PAISES, nombreDePaisEnIdioma } from './nombres-de-paises';
import { nombreDePais } from './paises';
import { SelectorDePaises } from './selector-de-paises';

async function monta(elegidos: string[] = []) {
  document.cookie = 'nx036-locale=es';
  const cambia = vi.fn();
  const vista = await render(SelectorDePaises, {
    inputs: { idCampo: 'paises', marcador: 'Buscar…', elegidos },
    on: { cambia },
  });
  // Por selector y no por rol: calcular el nombre accesible de 249 casillas tarda segundos en cada búsqueda.
  const casillas = () => Array.from(vista.container.querySelectorAll<HTMLInputElement>('input[type=checkbox]'));
  const casilla = (codigo: string) => casillas().find((c) => c.value === codigo)!;
  return { vista, cambia, casillas, casilla };
}

describe('nombres de países', () => {
  it('la lista ISO está completa y sin repetidos, e incluye CN, HK y JP', () => {
    expect(CODIGOS_ISO_DE_PAISES).toHaveLength(249);
    expect(new Set(CODIGOS_ISO_DE_PAISES).size).toBe(249);
    expect(CODIGOS_ISO_DE_PAISES).toEqual(expect.arrayContaining(['CN', 'HK', 'JP', 'ES']));
  });

  it('el nombre sale del idioma pedido', () => {
    expect(nombreDePaisEnIdioma('CN', 'es')).toBe('China');
    expect(nombreDePaisEnIdioma('ES', 'en')).toBe('Spain');
    expect(nombreDePaisEnIdioma('DE', 'de')).toBe('Deutschland');
  });

  it('un código desconocido o un idioma inválido caen al respaldo, nunca a vacío', () => {
    expect(nombreDePaisEnIdioma('ZZ', 'es')).toBe('ZZ');
    expect(nombreDePaisEnIdioma('ES', '???')).toContain('España');
  });

  it('nombreDePais cae a Intl cuando el país no está en la lista curada', () => {
    expect(nombreDePais('ES')).toContain('España');
    expect(nombreDePais('JP')).toBe('Japón');
    expect(nombreDePais('HK')).toContain('Hong Kong');
    expect(nombreDePais('XX')).toBe('XX');
  });
});

describe('SelectorDePaises', () => {
  it('ofrece todos los países con bandera y nombre, por orden alfabético', async () => {
    const { casillas, casilla } = await monta();
    expect(casillas()).toHaveLength(249);
    expect(casilla('CN').parentElement).toHaveTextContent('🇨🇳 China');
    expect(casillas()[0].parentElement!.textContent).toContain('Afganistán');
  });

  it('marca lo que ya estaba elegido y dice cuántos son', async () => {
    const { casillas } = await monta(['ES', 'CN']);
    expect(casillas().filter((c) => c.checked).map((c) => c.value).sort()).toEqual(['CN', 'ES']);
    expect(screen.getByTestId('paises-marcados')).toHaveTextContent('2 / 249');
  });

  it('el buscador no distingue tildes ni mayúsculas', async () => {
    const { casillas } = await monta();
    await userEvent.type(screen.getByRole('searchbox'), 'ESPANA');
    expect(casillas().map((c) => c.value)).toEqual(['ES']);
  });

  it('marcar uno con el buscador puesto conserva los que no se ven', async () => {
    const { cambia, casilla } = await monta(['CN']);
    await userEvent.type(screen.getByRole('searchbox'), 'espana');
    await userEvent.click(casilla('ES'));
    expect(cambia).toHaveBeenLastCalledWith(['CN', 'ES']);
  });

  it('desmarcar quita solo ese', async () => {
    const { cambia, casilla } = await monta(['CN', 'ES']);
    await userEvent.click(casilla('CN'));
    expect(cambia).toHaveBeenLastCalledWith(['ES']);
  });

  it('«Marcar todos» son los 249, aunque el buscador enseñe uno, y «Quitar todos» deja la lista vacía', async () => {
    const { cambia } = await monta(['CN']);
    await userEvent.type(screen.getByRole('searchbox'), 'espana');
    await userEvent.click(screen.getByRole('button', { name: 'Marcar todos' }));
    expect(cambia.mock.lastCall![0]).toHaveLength(249);
    await userEvent.click(screen.getByRole('button', { name: 'Quitar todos' }));
    expect(cambia).toHaveBeenLastCalledWith([]);
  });
});
