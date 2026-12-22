import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { conSesionDePrueba } from '../../auth/sesion-de-prueba';
import { CABECERA_CSRF, COOKIE_CSRF, SesionDelNavegador } from '../../auth/sesion-del-navegador';
import { APP_CONFIG } from '../../config/app-config';
import { ALMACEN_LOCAL } from '../../storage/almacen.port';
import { AlmacenMemoriaAdapter } from '../../storage/almacen-memoria.adapter';
import { sesionInterceptor } from './sesion.interceptor';

describe('sesionInterceptor', () => {
  let http: HttpClient;
  let red: HttpTestingController;
  let navegador: SesionDelNavegador;

  function monta(hay = true) {
    conSesionDePrueba(hay);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([sesionInterceptor]),
          withXsrfConfiguration({ cookieName: COOKIE_CSRF, headerName: CABECERA_CSRF }),
        ),
        provideHttpClientTesting(),
        { provide: ALMACEN_LOCAL, useClass: AlmacenMemoriaAdapter },
        {
          provide: APP_CONFIG,
          useValue: { apiBase: '', produccion: false, urlPublica: '', entorno: 'prueba' },
        },
      ],
    });
    http = TestBed.inject(HttpClient);
    red = TestBed.inject(HttpTestingController);
    navegador = TestBed.inject(SesionDelNavegador);
  }

  const pide = (url: string) => firstValueFrom(http.get(url)).catch((e) => e);
  const no = (url: string, status: number) => red.expectOne(url).flush('no', { status, statusText: 'x' });

  afterEach(() => {
    red.verify();
    conSesionDePrueba(false);
  });

  it('no pone ninguna credencial: la lleva la cookie, que la web no puede leer', async () => {
    monta();
    const enCurso = pide('/api/me/orders');
    const peticion = red.expectOne('/api/me/orders');

    expect(peticion.request.headers.has('Authorization')).toBe(false);
    peticion.flush({});
    await enCurso;
  });

  it('lo que cambia algo lleva el testigo contra peticiones de otras webs', async () => {
    monta();
    const enCurso = firstValueFrom(http.post('/api/me/cart', {}));
    const peticion = red.expectOne('/api/me/cart');

    expect(peticion.request.headers.get(CABECERA_CSRF)).toBe('marca');
    peticion.flush({});
    await enCurso;
  });

  it('ese testigo no se le entrega a un tercero', async () => {
    monta();
    const enCurso = firstValueFrom(http.post('https://tercero.example/x', {}));
    const peticion = red.expectOne('https://tercero.example/x');

    expect(peticion.request.headers.has(CABECERA_CSRF)).toBe(false);
    peticion.flush({});
    await enCurso;
  });

  it('ante un 401 pregunta si la sesión sigue, y si no, deja de haberla', async () => {
    monta();
    const enCurso = pide('/api/me/orders');
    no('/api/me/orders', 401);
    // La respuesta de una sesión muerta retira las cookies.
    conSesionDePrueba(false);
    red.expectOne('/api/me').flush(null);

    expect((await enCurso).status).toBe(401);
    expect(navegador.haySesion()).toBe(false);
  });

  /** Una contraseña actual mal escrita también es un 401, y no puede echar a nadie. */
  it('un 401 con la sesión viva no la cierra, y el error sube igual', async () => {
    monta();
    const enCurso = pide('/api/me/password');
    no('/api/me/password', 401);
    red.expectOne('/api/me').flush({ id: 'u-1' });

    expect((await enCurso).status).toBe(401);
    expect(navegador.haySesion()).toBe(true);
  });

  /** Un despliegue o un parpadeo de red no son una sesión cerrada. */
  it('si no se puede comprobar, nadie sale', async () => {
    monta();
    const enCurso = pide('/api/me/orders');
    no('/api/me/orders', 401);
    no('/api/me', 502);

    await enCurso;
    expect(navegador.haySesion()).toBe(true);
  });

  it('diez 401 a la vez preguntan una sola vez, y el siguiente vuelve a preguntar', async () => {
    monta();
    const varias = Array.from({ length: 10 }, (_, i) => pide(`/api/x/${i}`));
    for (let i = 0; i < 10; i++) {
      no(`/api/x/${i}`, 401);
    }
    red.expectOne('/api/me').flush({ id: 'u-1' });
    await Promise.all(varias);

    const otra = pide('/api/x/otra');
    no('/api/x/otra', 401);
    red.expectOne('/api/me').flush({ id: 'u-1' });
    await otra;
  });

  it.each([
    ['sin sesión', false, '/api/me/orders', 401],
    ['en el propio acceso', true, '/api/auth/login', 401],
    ['de un tercero', true, 'https://tercero.example/x', 401],
    ['por falta de permiso', true, '/api/admin/users', 403],
  ])('un rechazo %s no pregunta nada', async (_caso, hay, url, estado) => {
    monta(hay);
    const enCurso = pide(url);
    no(url, estado);

    expect((await enCurso).status).toBe(estado);
  });
});
