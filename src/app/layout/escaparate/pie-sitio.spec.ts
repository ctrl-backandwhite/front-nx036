import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { version as versionDelPaquete } from '../../../../package.json';
import { PieSitio } from './pie-sitio';
import { CONTENEDOR_DE_PAGINA } from './contenedor-de-pagina';

describe('PieSitio', () => {
  /**
   * Los avisos legales tienen que ser alcanzables desde CUALQUIER página, también desde el teléfono,
   * donde el pie grande no se pinta. Por eso se repiten en la franja compacta.
   */
  it('los avisos legales están al alcance en las dos anchuras', async () => {
    const { container } = await render(PieSitio, { providers: [provideRouter([])] });

    const privacidad = Array.from(container.querySelectorAll('a[href="/legal/privacy"]'));
    expect(privacidad.length).toBe(2);
    // La copia del móvil se esconde en escritorio, y la del escritorio vive en el pie grande.
    expect(container.querySelector('nav.md\\:hidden a[href="/legal/privacy"]')).not.toBeNull();
  });

  /**
   * Retirar el consentimiento tiene que ser tan fácil como darlo: sin este enlace la decisión quedaba
   * congelada para siempre, y la propia política de cookies promete lo contrario.
   */
  it('siempre ofrece volver a abrir las preferencias de cookies', async () => {
    const usuario = userEvent.setup({ delay: null });
    let aperturas = 0;
    await render(PieSitio, {
      providers: [provideRouter([])],
      on: { abreCookies: () => aperturas++ },
    });
    const t = TestBed.inject(TraduccionService).t;

    await usuario.click(screen.getByRole('button', { name: t('footer.link.cookie_prefs') }));

    expect(aperturas).toBe(1);
  });

  /** La versión sale del package.json y va con la insignia «Alfa», también en el teléfono. */
  it('pinta la versión del paquete con la insignia Alfa, sin esconderla en móvil', async () => {
    const { container } = await render(PieSitio, { providers: [provideRouter([])] });
    const t = TestBed.inject(TraduccionService).t;

    const version = container.querySelector('[data-testid="version-del-sitio"]') as HTMLElement;
    expect(version.textContent?.trim()).toBe(`v${versionDelPaquete}`);
    expect(versionDelPaquete).toMatch(/^0\.1\.0-alpha\.\d+$/);
    const insignia = container.querySelector('[data-testid="insignia-alfa"]') as HTMLElement;
    expect(insignia.textContent?.trim()).toBe(t('footer.alpha'));
    expect(insignia.className).toContain('badge');
    expect(version.className).not.toContain('hidden');
  });

  /** La cuenta oficial de Instagram la dio el titular el 17-dic-2026; se abre aparte, sin ceder el origen. */
  it('enlaza la cuenta oficial de Instagram en una pestaña nueva', async () => {
    await render(PieSitio, { providers: [provideRouter([])] });

    const instagram = screen.getByRole('link', { name: 'Instagram' });
    expect(instagram.getAttribute('href')).toBe('https://www.instagram.com/nx036_oficial');
    expect(instagram.getAttribute('target')).toBe('_blank');
    expect(instagram.getAttribute('rel')).toBe('noreferrer');
  });

  /**
   * Instagram es la ÚNICA red que tiene NX036. El pie heredó GitHub, X, LinkedIn y Discord con cuentas
   * que no eran nuestras (la invitación de Discord ni existía); el titular las mandó quitar el 17-dic-2026.
   */
  it('no enlaza ninguna red social que no sea la de Instagram', async () => {
    const { container } = await render(PieSitio, { providers: [provideRouter([])] });

    const externos = Array.from(container.querySelectorAll('a[href^="http"]')).map((a) => a.getAttribute('href'));
    expect(externos).toEqual(['https://www.instagram.com/nx036_oficial']);
  });

  it('el alta en el boletín se entrega a quien monta el pie, ya limpia', async () => {
    const usuario = userEvent.setup({ delay: null });
    const correos: string[] = [];
    await render(PieSitio, {
      providers: [provideRouter([])],
      on: { suscribeAlBoletin: (c: string) => correos.push(c) },
    });
    const t = TestBed.inject(TraduccionService).t;

    await usuario.type(screen.getByRole('textbox'), '  alguien@nx036.test  ');
    await usuario.click(screen.getByRole('button', { name: t('newsletter.footer.subscribe') }));

    expect(correos).toEqual(['alguien@nx036.test']);
  });

  /**
   * El campo pasó a Signal Forms justo por esto: antes solo lo miraba el `required` del navegador, así
   * que «pepe» salía hacia el backend y el rechazo llegaba de vuelta sin explicación.
   */
  it('un correo mal escrito no se manda y dice por qué', async () => {
    const usuario = userEvent.setup({ delay: null });
    const correos: string[] = [];
    await render(PieSitio, {
      providers: [provideRouter([])],
      on: { suscribeAlBoletin: (c: string) => correos.push(c) },
    });
    const t = TestBed.inject(TraduccionService).t;

    await usuario.type(screen.getByRole('textbox'), 'pepe');
    await usuario.click(screen.getByRole('button', { name: t('newsletter.footer.subscribe') }));

    expect(correos).toEqual([]);
    expect(await screen.findByRole('alert')).toHaveTextContent(t('dialog.field.email'));
  });

  /** Sin correo no se manda nada, y el aviso dice que falta en vez de dejar el botón mudo. */
  it('el correo en blanco se reclama con su mensaje', async () => {
    const usuario = userEvent.setup({ delay: null });
    const correos: string[] = [];
    await render(PieSitio, {
      providers: [provideRouter([])],
      on: { suscribeAlBoletin: (c: string) => correos.push(c) },
    });
    const t = TestBed.inject(TraduccionService).t;

    await usuario.click(screen.getByRole('button', { name: t('newsletter.footer.subscribe') }));

    expect(correos).toEqual([]);
    expect(await screen.findByRole('alert')).toHaveTextContent(t('dialog.field.required'));
  });

  it('una vez enviada, la confirmación sustituye al formulario', async () => {
    await render(PieSitio, {
      providers: [provideRouter([])],
      inputs: { boletinEnviado: true },
    });

    expect(screen.queryByRole('textbox')).toBeNull();
  });
});

describe('PieSitio, ancho del contenedor', () => {
  /**
   * Lo que se rompería en producción si esta prueba fallara: el recuadro gris del pie volvería a no
   * coincidir con las tarjetas que tiene justo encima. Ya pasó —tope de 1.440 contra 1.680— y no lo
   * señaló nada: son dos cadenas de utilidades que nadie compara salvo mirando la pantalla.
   *
   * <p>Se comprueba sobre el elemento RENDERIZADO, no sobre la constante: lo que importa es que la
   * clase llegue al `<footer>`, y con `[class]` junto a clases estáticas eso no es evidente.
   */
  it('el pie se pinta con el mismo contenedor que el cuerpo de la página', async () => {
    const { container } = await render(PieSitio);

    const pie = container.querySelector('footer');
    for (const utilidad of CONTENEDOR_DE_PAGINA.split(' ')) {
      expect(pie?.classList.contains(utilidad)).toBe(true);
    }
  });

  /** Y las clases estáticas del propio pie NO se pierden al añadir la asociación. */
  it('la asociación de clase no borra las que ya tenía', async () => {
    const { container } = await render(PieSitio);

    const pie = container.querySelector('footer');
    expect(pie?.classList.contains('bg-neutral')).toBe(true);
    expect(pie?.classList.contains('footer')).toBe(true);
  });
});
