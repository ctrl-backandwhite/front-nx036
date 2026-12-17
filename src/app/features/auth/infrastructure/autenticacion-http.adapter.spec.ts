import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AutenticacionHttpAdapter } from './autenticacion-http.adapter';

describe('AutenticacionHttpAdapter · activación', () => {
  let adaptador: AutenticacionHttpAdapter;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), AutenticacionHttpAdapter],
    });
    adaptador = TestBed.inject(AutenticacionHttpAdapter);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('activa con el correo y el código de 6 cifras', async () => {
    const promesa = adaptador.activa('ana@nx036.com', '123456');

    const peticion = http.expectOne('/api/auth/activate');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ email: 'ana@nx036.com', code: '123456' });
    peticion.flush(null, { status: 204, statusText: 'No Content' });

    expect((await promesa).ok).toBe(true);
  });

  it('un 422 llega como fallo con el mensaje único del backend', async () => {
    const promesa = adaptador.activa('ana@nx036.com', '000000');

    http
      .expectOne('/api/auth/activate')
      .flush({ message: 'Código incorrecto o caducado.' }, { status: 422, statusText: 'Unprocessable Entity' });

    const resultado = await promesa;
    expect(resultado.ok).toBe(false);
  });

  // TRANSICIÓN hasta un día después de llegar a PRO: enlaces ya enviados, solo con el testigo largo y SIN correo.
  it('los enlaces viejos mandan solo el testigo', async () => {
    const promesa = adaptador.activaConEnlace('t'.repeat(32));

    const peticion = http.expectOne('/api/auth/activate');
    expect(peticion.request.body).toEqual({ code: 't'.repeat(32) });
    peticion.flush(null, { status: 204, statusText: 'No Content' });

    expect((await promesa).ok).toBe(true);
  });
});
