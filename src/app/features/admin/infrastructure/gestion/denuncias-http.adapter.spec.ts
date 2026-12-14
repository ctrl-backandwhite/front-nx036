import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApiService } from '@core/http/api.service';
import { APP_CONFIG } from '@core/config/app-config';
import { DenunciasHttpAdapter } from './denuncias-http.adapter';

/**
 * Las denuncias de reseñas contra el contrato acordado con el backend. Si un campo cambia de nombre,
 * esta batería es la que lo dice: el cambio vive SOLO en el adaptador.
 */
describe('DenunciasHttpAdapter', () => {
  function monta() {
    TestBed.configureTestingModule({
      providers: [
        DenunciasHttpAdapter,
        ApiService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBase: '', produccion: false, urlPublica: '', entorno: 'prueba' } },
      ],
    });
    return { adaptador: TestBed.inject(DenunciasHttpAdapter), red: TestBed.inject(HttpTestingController) };
  }

  it('pide la página filtrada por estado y traduce la denuncia al dominio', async () => {
    const { adaptador, red } = monta();

    const enCurso = adaptador.busca('OPEN', 2, 20);
    const peticion = red.expectOne((p) => p.url === '/api/admin/reviews/reports');
    expect(peticion.request.params.get('status')).toBe('OPEN');
    expect(peticion.request.params.get('page')).toBe('2');
    expect(peticion.request.params.get('size')).toBe('20');
    peticion.flush({
      items: [
        {
          id: 'd1', reviewId: 'r1', productId: 'p1', productTitle: 'Zapatillas', reviewText: 'Texto',
          reviewAuthor: 'Ana', reason: 'SPAM', comment: 'es publicidad', reportCount: 3,
          status: 'OPEN', createdAt: '2026-12-14T10:00:00Z',
        },
      ],
      page: 2, size: 20, totalElements: 41, totalPages: 3,
    });

    const resultado = await enCurso;
    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.valor.total).toBe(41);
      expect(resultado.valor.paginas).toBe(3);
      expect(resultado.valor.elementos[0]).toEqual({
        id: 'd1', idDeResena: 'r1', idDeProducto: 'p1', producto: 'Zapatillas',
        textoDeLaResena: 'Texto', autorDeLaResena: 'Ana', motivo: 'SPAM', comentario: 'es publicidad',
        numeroDeDenuncias: 3, estado: 'OPEN', creadaEl: '2026-12-14T10:00:00Z',
      });
    }
  });

  it('tolera campos ausentes: usa el slug si no hay título y cuenta al menos una denuncia', async () => {
    const { adaptador, red } = monta();

    const enCurso = adaptador.busca(undefined, 0, 20);
    const peticion = red.expectOne((p) => p.url === '/api/admin/reviews/reports');
    // Sin estado no se manda el parámetro (el cliente HTTP descarta los vacíos): el backend lista todas.
    expect(peticion.request.params.get('status')).toBeNull();
    peticion.flush({ items: [{ id: 'd2', productSlug: 'zapatillas-rojas' }] });

    const resultado = await enCurso;
    expect(resultado.ok && resultado.valor.elementos[0]).toMatchObject({
      producto: 'zapatillas-rojas', motivo: 'OTHER', numeroDeDenuncias: 1, estado: 'OPEN',
    });
  });

  it('resuelve con la acción y la nota solo si hay nota', async () => {
    const { adaptador, red } = monta();

    const con = adaptador.resuelve('d1', 'HIDE_REVIEW', 'ofensiva');
    const p1 = red.expectOne('/api/admin/reviews/reports/d1/resolve');
    expect(p1.request.method).toBe('POST');
    expect(p1.request.body).toEqual({ action: 'HIDE_REVIEW', note: 'ofensiva' });
    p1.flush({});
    expect((await con).ok).toBe(true);

    const sin = adaptador.resuelve('d2', 'DISMISS');
    const p2 = red.expectOne('/api/admin/reviews/reports/d2/resolve');
    expect(p2.request.body).toEqual({ action: 'DISMISS' });
    p2.flush({});
    await sin;
  });
});
