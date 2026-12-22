import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ComprasHttpAdapter } from './compras-http.adapter';

describe('ComprasHttpAdapter: la cola por comprador', () => {
  function monta() {
    TestBed.configureTestingModule({
      providers: [ComprasHttpAdapter, provideHttpClient(), provideHttpClientTesting()],
    });
    return { adaptador: TestBed.inject(ComprasHttpAdapter), http: TestBed.inject(HttpTestingController) };
  }

  it('manda la búsqueda y traduce de quién es cada compra', async () => {
    const { adaptador, http } = monta();
    const respuesta = adaptador.cola({ busca: 'ana+1@x.es', estado: 'PENDING', pagina: 1, tamano: 25 });
    const peticion = http.expectOne((r) => r.url.includes('/admin/purchases'));
    // El «+» tiene que viajar codificado: suelto, el servidor lee un espacio y no encuentra a nadie.
    expect(peticion.request.urlWithParams).toContain('search=ana%2B1%40x.es');
    peticion.flush({
      items: [
        { id: 'c1', orderId: 'o1', status: 'PENDING', buyerId: 'u1', buyerName: 'Ana', buyerEmail: 'ana@x.es', buyerPurchases: 3 },
        { id: 'c2', orderId: 'o2', status: 'PENDING', buyerId: null, buyerName: null },
      ],
      totalElements: 2,
      totalPages: 1,
    });

    const pagina = await respuesta;
    expect(pagina.ok).toBe(true);
    if (pagina.ok) {
      expect(pagina.valor.items[0].comprador).toEqual({ id: 'u1', nombre: 'Ana', correo: 'ana@x.es', comprasEnLaCola: 3 });
      expect(pagina.valor.items[1].comprador).toBeUndefined();
    }
  });
});
