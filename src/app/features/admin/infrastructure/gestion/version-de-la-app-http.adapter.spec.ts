import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, expect, it } from 'vitest';
import { ApiService } from '@core/http/api.service';
import { APP_CONFIG } from '@core/config/app-config';
import { VersionDeLaAppHttpAdapter } from './version-de-la-app-http.adapter';

describe('VersionDeLaAppHttpAdapter', () => {
  function monta() {
    TestBed.configureTestingModule({
      providers: [
        VersionDeLaAppHttpAdapter,
        ApiService,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: APP_CONFIG,
          useValue: { apiBase: '', produccion: false, urlPublica: '', entorno: 'prueba' },
        },
      ],
    });
    return {
      adaptador: TestBed.inject(VersionDeLaAppHttpAdapter),
      red: TestBed.inject(HttpTestingController),
    };
  }

  it('lee la versión del endpoint público y la traduce', async () => {
    const { adaptador, red } = monta();
    const promesa = adaptador.consulta('android');
    const peticion = red.expectOne((r) => r.url.endsWith('/app/version?platform=android'));
    expect(peticion.request.method).toBe('GET');
    peticion.flush({ platform: 'android', latestVersionCode: 8, minVersionCode: 0, storeUrl: 'https://p' });
    expect(await promesa).toEqual({
      ok: true,
      valor: { plataforma: 'android', ultima: 8, minima: 0, enlace: 'https://p' },
    });
  });

  it('guarda con PUT y el cuerpo del backend', async () => {
    const { adaptador, red } = monta();
    const promesa = adaptador.guarda({ plataforma: 'android', ultima: 9, minima: 3, enlace: 'https://p' });
    const peticion = red.expectOne((r) => r.url.endsWith('/admin/app/version'));
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({
      platform: 'android', latestVersionCode: 9, minVersionCode: 3, storeUrl: 'https://p',
    });
    peticion.flush({});
    expect((await promesa).ok).toBe(true);
  });

  it('anuncia con POST y devuelve el número de avisados', async () => {
    const { adaptador, red } = monta();
    const promesa = adaptador.anuncia('android');
    const peticion = red.expectOne((r) => r.url.endsWith('/admin/app/version/announce?platform=android'));
    expect(peticion.request.method).toBe('POST');
    peticion.flush({ notified: 7 });
    expect(await promesa).toEqual({ ok: true, valor: 7 });
  });

  it('devuelve el fallo si el backend rechaza', async () => {
    const { adaptador, red } = monta();
    const promesa = adaptador.anuncia('android');
    red.expectOne((r) => r.url.includes('/announce')).flush({}, { status: 403, statusText: 'No' });
    expect((await promesa).ok).toBe(false);
  });
});
