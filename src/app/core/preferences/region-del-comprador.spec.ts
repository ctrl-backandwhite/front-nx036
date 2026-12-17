import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SesionActual } from '../auth/sesion-actual';
import { PreferenciasService } from './preferencias';
import { RegionDelComprador } from './region-del-comprador';

describe('RegionDelComprador', () => {
  function monta(plataforma: 'browser' | 'server' = 'browser') {
    document.cookie = 'nx036-locale=; Max-Age=0; Path=/';
    document.cookie = 'nx036-currency=; Max-Age=0; Path=/';
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PLATFORM_ID, useValue: plataforma },
      ],
    });
    return {
      region: TestBed.inject(RegionDelComprador),
      sesion: TestBed.inject(SesionActual),
      prefs: TestBed.inject(PreferenciasService),
      red: TestBed.inject(HttpTestingController),
    };
  }

  const datos = (rol: 'ADMIN' | 'USER', pais: string, moneda?: string) => ({
    id: '1', rol, nombreVisible: 'x', pais, ...(moneda ? { moneda } : {}),
  });

  it('con la sesión sin resolver no aplica nada ni pide el país', () => {
    const { region, prefs, red } = monta();
    TestBed.tick();

    expect(region.vista()).toEqual({ tipo: 'pendiente' });
    expect(prefs.moneda()).toBe('USD');
    red.expectNone('/api/geo');
  });

  it('un usuario de AT queda en AT / EUR / de y la cookie vieja no sobrevive', () => {
    const { sesion, prefs, red } = monta();
    prefs.cambiaMoneda('GBP');
    prefs.cambiaIdioma('en');

    sesion.publica(datos('USER', 'AT', 'EUR'));
    TestBed.tick();

    expect(prefs.moneda()).toBe('EUR');
    expect(prefs.idioma()).toBe('de');
    red.expectNone('/api/geo');
  });

  it('el ADMIN tiene lista y no se le cambia nada', () => {
    const { region, sesion, prefs } = monta();
    prefs.cambiaMoneda('GBP');
    prefs.cambiaIdioma('en');

    sesion.publica(datos('ADMIN', 'ES', 'EUR'));
    TestBed.tick();

    expect(region.vista()).toEqual({ tipo: 'lista' });
    expect(prefs.moneda()).toBe('GBP');
    expect(prefs.idioma()).toBe('en');
  });

  it('el invitado con geo CO queda en CO / COP / es', async () => {
    const { region, sesion, prefs, red } = monta();

    sesion.publica(null);
    TestBed.tick();
    red.expectOne('/api/geo').flush({ country: 'CO', currency: 'COP' });
    await Promise.resolve();
    await new Promise((r) => setTimeout(r));
    TestBed.tick();

    expect(region.vista()).toEqual({ tipo: 'fija', pais: 'CO', moneda: 'COP', idioma: 'es' });
    expect(prefs.moneda()).toBe('COP');
    expect(prefs.idioma()).toBe('es');
  });

  it('si /api/geo falla se queda la moneda por defecto y sin lista', async () => {
    const { region, sesion, prefs, red } = monta();

    sesion.publica(null);
    TestBed.tick();
    red.expectOne('/api/geo').flush('x', { status: 500, statusText: 'err' });
    await new Promise((r) => setTimeout(r));
    TestBed.tick();

    expect(region.vista()).toEqual({ tipo: 'sin-region' });
    expect(prefs.moneda()).toBe('USD');
  });

  it('durante el prerender (servidor) no se pide el país', () => {
    const { sesion, red } = monta('server');

    sesion.publica(null);
    TestBed.tick();

    red.expectNone('/api/geo');
  });
});
