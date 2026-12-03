import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApiService } from '@core/http/api.service';
import { APP_CONFIG } from '@core/config/app-config';
import { RegistroAlmacenHttpAdapter } from './registro-almacen-http.adapter';
import { aRegistro } from './registro-almacen.dto';

/** Fija las rutas y los nombres de campo que se asumen del backend: es lo que hay que casar con él. */
describe('RegistroAlmacenHttpAdapter', () => {
  function monta() {
    TestBed.configureTestingModule({
      providers: [
        RegistroAlmacenHttpAdapter,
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
      adaptador: TestBed.inject(RegistroAlmacenHttpAdapter),
      red: TestBed.inject(HttpTestingController),
    };
  }

  it('pide la bandeja paginada por estado y traduce la página', async () => {
    const { adaptador, red } = monta();

    const enCurso = adaptador.bandeja({ estado: 'FAILED', pagina: 1, tamano: 20 });
    const peticion = red.expectOne('/api/admin/purchases/pack-orders?status=FAILED&page=1&size=20');
    expect(peticion.request.method).toBe('GET');
    peticion.flush({
      items: [
        {
          orderId: 'o1',
          status: 'FAILED',
          serviceType: '更换包装',
          domesticNumbers: ['SF1', 'SF2'],
          error: 'Rechazado',
          needsAttention: true,
          daysPending: 4,
        },
      ],
      page: 1,
      size: 20,
      totalElements: 21,
      totalPages: 2,
    });

    const resultado = await enCurso;
    expect(resultado.ok && resultado.valor.total).toBe(21);
    expect(resultado.ok && resultado.valor.items[0]).toMatchObject({
      pedidoId: 'o1',
      estado: 'FAILED',
      numerosNacionales: ['SF1', 'SF2'],
      requiereAtencion: true,
      diasPendiente: 4,
      error: 'Rechazado',
    });
  });

  it('usa estado PENDING y página 0 si no se dice otra cosa', async () => {
    const { adaptador, red } = monta();
    const enCurso = adaptador.bandeja({ estado: 'PENDING' });
    red.expectOne('/api/admin/purchases/pack-orders?status=PENDING&page=0&size=20').flush({});
    const resultado = await enCurso;
    expect(resultado.ok && resultado.valor.items).toEqual([]);
  });

  it('enviar es POST a /send y devuelve el registro', async () => {
    const { adaptador, red } = monta();
    const enCurso = adaptador.envia('o1');
    const p = red.expectOne('/api/admin/purchases/order/o1/pack-order/send');
    expect(p.request.method).toBe('POST');
    p.flush({ orderId: 'o1', status: 'DRAFT', orderCode: 'YF1', draft: true });
    const resultado = await enCurso;
    expect(resultado.ok && resultado.valor).toMatchObject({ estado: 'DRAFT', codigoDeOrden: 'YF1', borrador: true });
  });

  it('un rechazo del almacén llega como registro FAILED, no como error', async () => {
    const { adaptador, red } = monta();
    const enCurso = adaptador.envia('o1');
    red
      .expectOne('/api/admin/purchases/order/o1/pack-order/send')
      .flush({ orderId: 'o1', status: 'FAILED', error: 'YT duplicado' });
    const resultado = await enCurso;
    expect(resultado.ok && resultado.valor.error).toBe('YT duplicado');
  });

  it('cancelar manda el motivo en el cuerpo como reason', async () => {
    const { adaptador, red } = monta();
    const enCurso = adaptador.cancela('o1', 'Duplicado');
    const p = red.expectOne('/api/admin/purchases/order/o1/pack-order/cancel');
    expect(p.request.body).toEqual({ reason: 'Duplicado' });
    p.flush({ orderId: 'o1', status: 'CANCELLED', cancelReason: 'Duplicado' });
    const resultado = await enCurso;
    expect(resultado.ok && resultado.valor.motivoDeCancelacion).toBe('Duplicado');
  });

  it('un 422 trae el código del backend en el error', async () => {
    const { adaptador, red } = monta();
    const enCurso = adaptador.cancela('o1', 'Duplicado');
    red
      .expectOne('/api/admin/purchases/order/o1/pack-order/cancel')
      .flush({ code: 'PACK_ORDER_CANCEL_REJECTED', message: 'No se puede' }, { status: 422, statusText: 'x' });
    const resultado = await enCurso;
    expect(!resultado.ok && resultado.error).toMatchObject({
      codigo: 'PACK_ORDER_CANCEL_REJECTED',
      mensaje: 'No se puede',
      estado: 422,
    });
  });

  it('volver a detectar es DELETE al registro', async () => {
    const { adaptador, red } = monta();
    const enCurso = adaptador.redetecta('o1');
    const p = red.expectOne('/api/admin/purchases/order/o1/pack-order');
    expect(p.request.method).toBe('DELETE');
    p.flush(null);
    expect((await enCurso).ok).toBe(true);
  });
});

describe('aRegistro', () => {
  it('acepta los números nacionales como cadena separada por comas', () => {
    expect(aRegistro({ orderId: 'o', status: 'PENDING', domesticNumbers: 'A1, B2;C3' }).numerosNacionales).toEqual([
      'A1',
      'B2',
      'C3',
    ]);
  });

  it('los campos ausentes toman respaldos neutros', () => {
    expect(aRegistro({ orderId: 'o', status: 'PENDING', error: null, orderCode: null })).toMatchObject({
      numerosNacionales: [],
      borrador: false,
      intentos: 0,
      requiereAtencion: false,
      error: undefined,
      diasPendiente: undefined,
    });
  });
});
