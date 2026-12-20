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
  const lista = screen.getByRole('listbox') as HTMLSelectElement;
  return { vista, cambia, lista };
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
  it('ofrece todos los países con bandera y nombre', async () => {
    const { lista } = await monta();
    expect(lista.options.length).toBe(249);
    const china = Array.from(lista.options).find((o) => o.value === 'CN')!;
    expect(china.textContent).toContain('🇨🇳');
    expect(china.textContent).toContain('China');
  });

  it('marca lo que ya estaba elegido', async () => {
    const { lista } = await monta(['ES', 'CN']);
    expect(Array.from(lista.selectedOptions).map((o) => o.value).sort()).toEqual(['CN', 'ES']);
  });

  it('el buscador no distingue tildes ni mayúsculas', async () => {
    const usuario = userEvent.setup({ delay: null });
    const { lista } = await monta();
    await usuario.type(screen.getByRole('searchbox'), 'ESPANA');
    const valores = Array.from(lista.options).map((o) => o.value);
    expect(valores).toContain('ES');
    expect(valores.length).toBeLessThan(10);
  });

  it('lo elegido se queda visible aunque el buscador no lo case', async () => {
    const usuario = userEvent.setup({ delay: null });
    const { lista } = await monta(['CN']);
    await usuario.type(screen.getByRole('searchbox'), 'espana');
    expect(Array.from(lista.options).map((o) => o.value)).toEqual(expect.arrayContaining(['ES', 'CN']));
  });

  it('emite los códigos marcados, y [] si se desmarca todo', async () => {
    const usuario = userEvent.setup({ delay: null });
    const { lista, cambia } = await monta();
    await usuario.selectOptions(lista, ['ES', 'CN']);
    expect(cambia).toHaveBeenLastCalledWith(expect.arrayContaining(['ES', 'CN']));
    await usuario.deselectOptions(lista, ['ES', 'CN']);
    expect(cambia).toHaveBeenLastCalledWith([]);
  });
});
