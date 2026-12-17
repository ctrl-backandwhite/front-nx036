import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { DOCUMENT, signal } from '@angular/core';
import { SesionActual } from '@core/auth/sesion-actual';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { PreferenciasService } from '@core/preferences/preferencias';
import { RegionDelComprador } from '@core/preferences/region-del-comprador';
import type { VistaDeRegion } from '@shared/i18n/vista-de-region';
import { SelectorPaisMoneda } from './selector-pais-moneda';

/**
 * Estas pruebas montan el marco entero —con el selector de todas las regiones dentro— y con la
 * instrumentación de cobertura encima cinco segundos se quedan cortos. El plazo largo evita que
 * caduquen por lentitud y se confunda con un fallo.
 */
const ESPERA_LARGA = 20000;

describe('SelectorPaisMoneda', () => {
  // Elegir un país cambia las cookies de idioma, moneda y país, y el documento lo comparten los demás
  // ficheros de prueba (vitest corre sin aislar): sin borrarlas, lo que viene después corría en alemán y
  // en euros y fallaban en la CI pruebas que no tenían nada que ver.
  afterEach(() => {
    for (const nombre of ['nx036-locale', 'nx036-currency', 'nx036-country-view']) {
      document.cookie = `${nombre}=; Max-Age=0; Path=/`;
    }
  });

  async function monta(vista: VistaDeRegion) {
    document.cookie = 'nx036-country-view=; Max-Age=0; Path=/';
    return render(SelectorPaisMoneda, {
      deferBlockBehavior: DeferBlockBehavior.Playthrough,
      providers: [{ provide: RegionDelComprador, useValue: { vista: signal(vista) } }],
    });
  }

  describe('ADMIN (lista completa)', () => {
    it('no enseña la lista hasta que se abre', async () => {
      await monta({ tipo: 'lista' });

      expect(screen.queryByRole('listbox')).toBeNull();
      expect(screen.getAllByRole('button')[0]).toHaveAttribute('aria-expanded', 'false');
    });

    /**
     * Estaban separados y era una fuente constante de incoherencias: la página en un idioma y los
     * precios en la moneda de otro, porque nadie cambia dos desplegables seguidos.
     */
    it('elegir una región fija a la vez idioma, moneda y país', async () => {
      const usuario = userEvent.setup({ delay: null });
      const { fixture } = await monta({ tipo: 'lista' });
      const preferencias = TestBed.inject(PreferenciasService);
      preferencias.cambiaIdioma('es');
      preferencias.cambiaMoneda('EUR');
      fixture.detectChanges();

      await usuario.click(screen.getAllByRole('button')[0]);
      await usuario.click(await screen.findByRole('option', { name: /United Kingdom|Reino Unido/ }));

      expect(preferencias.idioma()).toBe('en');
      expect(preferencias.moneda()).toBe('GBP');
      expect(preferencias.paisVista()).toBe('GB');
    }, ESPERA_LARGA);

    it('sin país elegido, el botón enseña el país de registro de la sesión con la moneda e idioma activos', async () => {
      const { fixture } = await monta({ tipo: 'lista' });
      TestBed.inject(SesionActual).publica({ rol: 'ADMIN', pais: 'FR' } as never);
      const preferencias = TestBed.inject(PreferenciasService);
      preferencias.cambiaIdioma('fr');
      preferencias.cambiaMoneda('EUR');
      fixture.detectChanges();

      const boton = screen.getAllByRole('button')[0];
      expect(boton).toHaveTextContent('🇫🇷');
      expect(boton.getAttribute('title')).toMatch(/France.*EUR.*FR/);
    }, ESPERA_LARGA);

    it('elegir un país con el mismo idioma y moneda recarga la página para repedir los precios', async () => {
      const usuario = userEvent.setup({ delay: null });
      const recarga = vi.fn();
      const { fixture } = await monta({ tipo: 'lista' });
      const preferencias = TestBed.inject(PreferenciasService);
      preferencias.cambiaIdioma('de');
      preferencias.cambiaMoneda('EUR');
      fixture.detectChanges();
      await usuario.click(screen.getAllByRole('button')[0]);
      const alemania = await screen.findByRole('option', { name: /Deutschland|Alemania|Germany/ });
      const documento = TestBed.inject(DOCUMENT);
      // Se guarda la descripción PROPIA y se repone tal cual. Borrarla sin más dejaba el documento compartido
      // sin `window` cuando jsdom la tiene como propiedad del propio documento: en la CI, las directivas que
      // corrían después (desplazamiento, matchMedia) fallaban sin que su código tuviera nada que ver.
      const original = Object.getOwnPropertyDescriptor(documento, 'defaultView');
      Object.defineProperty(documento, 'defaultView', {
        value: { location: { reload: recarga } },
        configurable: true,
      });

      try {
        alemania.click();
        expect(recarga).toHaveBeenCalled();
      } finally {
        if (original) {
          Object.defineProperty(documento, 'defaultView', original);
        } else {
          delete (documento as { defaultView?: unknown }).defaultView;
        }
      }
      expect(documento.defaultView).toBe(window);
    }, ESPERA_LARGA);

    it('la región activa se marca por el país elegido, no solo por moneda e idioma', async () => {
      const usuario = userEvent.setup({ delay: null });
      const { fixture } = await monta({ tipo: 'lista' });
      const preferencias = TestBed.inject(PreferenciasService);
      preferencias.cambiaIdioma('es');
      preferencias.cambiaMoneda('EUR');
      preferencias.cambiaPaisVista('PT');
      fixture.detectChanges();

      await usuario.click(screen.getAllByRole('button')[0]);

      expect(await screen.findByRole('option', { name: /Portugal/ })).toHaveClass('bg-brand-50');
      expect(screen.getByRole('option', { name: /Francia|France/ })).not.toHaveClass('bg-brand-50');
    }, ESPERA_LARGA);

    it('ofrece también los países de envío que no estaban en la tabla vieja (Austria)', async () => {
      const usuario = userEvent.setup({ delay: null });
      await monta({ tipo: 'lista' });

      await usuario.click(screen.getAllByRole('button')[0]);

      expect(await screen.findByRole('option', { name: /Austria/ })).toBeInTheDocument();
    }, ESPERA_LARGA);

    it('el buscador acota la lista', async () => {
      const usuario = userEvent.setup({ delay: null });
      await monta({ tipo: 'lista' });

      await usuario.click(screen.getAllByRole('button')[0]);
      await usuario.type(await screen.findByRole('textbox'), 'BR');

      expect(screen.getByRole('option', { name: /Brasil|Brazil/ })).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: /Francia|France/ })).toBeNull();
    }, ESPERA_LARGA);
  });

  describe('región fija (cualquiera que no sea ADMIN)', () => {
    const fija: VistaDeRegion = { tipo: 'fija', pais: 'AT', moneda: 'EUR', idioma: 'de' };

    it('no es un desplegable: sin botón, sin aria-expanded, sin lista y sin buscador', async () => {
      const usuario = userEvent.setup({ delay: null });
      const { container } = await monta(fija);

      await usuario.click(container.querySelector('[role="img"]')!);

      expect(screen.queryByRole('button')).toBeNull();
      expect(container.querySelector('[aria-expanded]')).toBeNull();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(screen.queryByRole('textbox')).toBeNull();
    }, ESPERA_LARGA);

    it('tiene un rótulo accesible con país, moneda e idioma', async () => {
      await monta(fija);

      const rotulo = screen.getByRole('img');
      expect(rotulo.getAttribute('aria-label')).toMatch(/Austria.*EUR.*DE/);
      expect(rotulo).toHaveTextContent('🇦🇹');
    }, ESPERA_LARGA);

    it('sin región todavía (pendiente o sin dato) tampoco hay lista', async () => {
      await monta({ tipo: 'pendiente' });
      expect(screen.queryByRole('button')).toBeNull();
      expect(screen.queryByRole('listbox')).toBeNull();
    }, ESPERA_LARGA);
  });
});
