import { DeferBlockBehavior } from '@angular/core/testing';
import { Component } from '@angular/core';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import { ACCOUNT_DELETION, PRIVACY } from '@shared/content/legal-pages';
import { rutas as rutasDePlataforma } from '../platform.routes';
import { rutasDeServidor } from '../platform.server-routes';
import { BorradoDeCuentaPage } from './borrado-de-cuenta.page';

@Component({ selector: 'nx-vacia', template: '' })
class Vacia {}

const IDIOMAS = ['es', 'en', 'pt', 'zh', 'fr', 'de', 'it', 'nl'];

async function monta() {
  return render(BorradoDeCuentaPage, {
    deferBlockBehavior: DeferBlockBehavior.Playthrough,
    providers: [provideRouter([{ path: '**', component: Vacia }])],
  });
}

describe('BorradoDeCuentaPage', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es; Path=/';
  });

  it('explica app, web y la vía sin acceso, con el correo de la política', async () => {
    const { container } = await monta();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('NX036');
    expect(await screen.findByText('Desde la app NX036')).toBeInTheDocument();
    expect(container.textContent).toContain('Cuenta → Seguridad → Eliminar mi cuenta');
    expect(container.textContent).toContain('support@nx036.com');
    // Enlace a la pantalla de perfil donde ya existe el borrado.
    expect(container.querySelector('a[href="/profile"]')).not.toBeNull();
  });

  it('dice qué se conserva y el plazo de la política, sin inventar cifras', async () => {
    const { container } = await monta();
    await screen.findByText('Saldo del monedero');
    expect(container.textContent).toContain('seis años');
  });

  it('existe en los ocho idiomas con las mismas secciones', () => {
    for (const idioma of IDIOMAS) {
      expect(ACCOUNT_DELETION[idioma], idioma).toBeDefined();
      expect(ACCOUNT_DELETION[idioma].sections.length, idioma).toBe(ACCOUNT_DELETION['es'].sections.length);
      expect(JSON.stringify(ACCOUNT_DELETION[idioma]), idioma).toContain('support@nx036.com');
      expect(JSON.stringify(ACCOUNT_DELETION[idioma]), idioma).toContain('NX036');
    }
  });

  it('la política de privacidad cuenta lo de la app y enlaza al borrado, en los ocho idiomas', () => {
    for (const idioma of IDIOMAS) {
      const texto = JSON.stringify(PRIVACY[idioma]);
      for (const palabra of ['Stripe', 'Firebase', 'X-Device-Id', 'User-Agent', 'Google']) {
        expect(texto, `${idioma} ${palabra}`).toContain(palabra);
      }
      expect(texto, idioma).toContain('/legal/account-deletion');
      expect(PRIVACY[idioma].updated, idioma).toBe('2026-12-18');
    }
  });

  /** 18-dic-2026: ya no hay descarga desde el perfil; la copia de los datos se pide por correo. */
  it('ni la privacidad ni el borrado prometen una descarga en JSON, en los ocho idiomas', () => {
    for (const idioma of IDIOMAS) {
      expect(JSON.stringify(PRIVACY[idioma]), idioma).not.toContain('JSON');
      expect(JSON.stringify(PRIVACY[idioma]), idioma).toContain('support@nx036.com');
    }
  });

  it('la ruta es pública (sin guardián ni marca de privada) y se prerenderiza', () => {
    const hijas = rutasDePlataforma[0].children ?? [];
    const ruta = hijas.find((r) => r.path === 'legal/account-deletion');
    expect(ruta).toBeDefined();
    expect(ruta?.canActivate).toBeUndefined();
    expect(ruta?.data?.['privada']).toBeUndefined();
    expect(ruta?.data?.['seo']).toEqual({
      titulo: 'seo.account_deletion.title',
      descripcion: 'seo.account_deletion.desc',
    });
    // Tiene que ir antes de «legal/:doc», o ese comodín la tragaría.
    const caminos = hijas.map((r) => r.path);
    expect(caminos.indexOf('legal/account-deletion')).toBeLessThan(caminos.indexOf('legal/:doc'));
    expect(rutasDeServidor.some((r) => r.path === 'legal/account-deletion')).toBe(true);
  });
});
