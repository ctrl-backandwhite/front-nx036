import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { COUNTRIES } from '@shared/data/countries';
import { SelectorPais } from './selector-pais';
import { banderaDePais, nombreDePais } from './paises';

describe('Ayudas de país', () => {
  it('convierte el código de dos letras en su bandera', () => {
    expect(banderaDePais('ES')).toBe('🇪🇸');
    expect(banderaDePais('es')).toBe('🇪🇸');
  });

  it('sin código válido no inventa bandera', () => {
    expect(banderaDePais('')).toBe('');
    expect(banderaDePais('ESP')).toBe('');
    expect(banderaDePais(undefined)).toBe('');
  });

  it('devuelve el propio código cuando el país no está en el catálogo', () => {
    expect(nombreDePais('ES')).toContain('España');
    expect(nombreDePais('XX')).toBe('XX');
    expect(nombreDePais(undefined)).toBe('');
  });
});

describe('SelectorPais', () => {
  /** Sin rótulo es un desplegable anónimo: quien usa lector de pantalla no sabe de qué es. */
  it('se anuncia con su rótulo', async () => {
    await render(SelectorPais, { inputs: { etiqueta: 'País de envío' } });

    expect(screen.getByRole('combobox', { name: 'País de envío' })).toBeInTheDocument();
  });

  it('publica el código elegido', async () => {
    const usuario = userEvent.setup({ delay: null });
    const { fixture } = await render(SelectorPais);

    await usuario.selectOptions(screen.getByRole('combobox'), 'ES');

    expect(fixture.componentInstance.valor()).toBe('ES');
  });

  /**
   * En una DIRECCIÓN solo se ofrecen los países a los que se envía (19-dic-2026, petición del
   * titular): elegir uno sin envío llevaba a un checkout que no podía cotizar.
   */
  describe('con la lista de países permitidos', () => {
    const codigos = () =>
      [...(screen.getByRole('combobox') as HTMLSelectElement).options].map((o) => o.value).filter(Boolean);

    it('solo ofrece esos países', async () => {
      await render(SelectorPais, {
        inputs: { permitidos: [{ codigo: 'MX' }, { codigo: 'ES' }, { codigo: 'de' }] },
      });

      expect(codigos().sort()).toEqual(['DE', 'ES', 'MX']);
      expect(screen.getByRole('option', { name: /España/ })).toBeInTheDocument();
    });

    it('un país habilitado que no está en el catálogo sale con el nombre del servidor', async () => {
      await render(SelectorPais, { inputs: { permitidos: [{ codigo: 'XK', nombre: 'Kosovo' }] } });

      expect(codigos()).toEqual(['XK']);
      expect(screen.getByRole('option', { name: /Kosovo/ })).toBeInTheDocument();
    });

    it('sin lista todavía ofrece todos, para no bloquear la compra', async () => {
      await render(SelectorPais, { inputs: { permitidos: null } });

      expect(codigos().length).toBe(COUNTRIES.length);
    });

    it('un valor fuera de la lista no se pinta como si fuera otro país: queda el marcador', async () => {
      await render(SelectorPais, {
        inputs: { permitidos: [{ codigo: 'ES' }, { codigo: 'MX' }], valor: 'US', marcador: '—' },
      });

      const select = screen.getByRole('combobox') as HTMLSelectElement;
      expect(select.value).toBe('');
      expect(select.selectedOptions[0].textContent?.trim()).toBe('—');
    });
  });

  /** El país lo detecta la dirección de red y solo un administrador lo cambia. */
  it('en solo lectura enseña bandera y nombre sin desplegable', async () => {
    await render(SelectorPais, { inputs: { soloLectura: true, valor: 'ES' } });

    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.getByText(/España/)).toBeInTheDocument();
  });
});
