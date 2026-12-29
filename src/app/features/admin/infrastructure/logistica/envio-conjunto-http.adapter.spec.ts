import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ENVIO_CONJUNTO_PORT } from '../../domain/logistica/port/envio-conjunto.port';
import {
  ConsultaEnviosConjuntos,
  JuntaPedidos,
  SeparaPedidos,
} from '../../application/logistica/use-case/gestiona-envio-conjunto.use-case';
import { EnvioConjuntoHttpAdapter } from './envio-conjunto-http.adapter';

describe('EnvioConjuntoHttpAdapter', () => {
  function monta() {
    TestBed.configureTestingModule({
      providers: [
        { provide: ENVIO_CONJUNTO_PORT, useClass: EnvioConjuntoHttpAdapter },
        ConsultaEnviosConjuntos,
        JuntaPedidos,
        SeparaPedidos,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    return TestBed.inject(HttpTestingController);
  }

  it('pregunta una vez por pedido y une propuestas y uniones', async () => {
    const http = monta();
    const respuesta = TestBed.inject(ConsultaEnviosConjuntos).ejecuta(['o1', 'o1', 'o2']);
    const peticion = http.expectOne((r) => r.url.endsWith('/admin/purchases/joint-shipments'));
    expect(peticion.request.params.get('orderIds')).toBe('o1,o2');
    const pedidos = [{ orderId: 'o1', orderNumber: 'NX-1' }];
    peticion.flush({
      enabled: true,
      proposals: [{ orders: pedidos, status: 'PROPOSED', weightGrams: 1630, savingsFormatted: '6,30 €', deadlineAt: null }],
      joined: [{ orders: pedidos, status: 'ISSUED', weightGrams: 900, deadlineAt: '2026-12-31T10:00:00Z' }],
      splits: [{ orderId: 'o2', orderNumber: 'NX-2', reason: 'VALUE' }],
    });

    const envios = await respuesta;
    expect(envios.ok && envios.valor.activo).toBe(true);
    if (envios.ok) {
      expect(envios.valor.grupos.map((g) => [g.estado, g.ahorro, g.limite])).toEqual([
        ['PROPOSED', '6,30 €', undefined],
        ['ISSUED', undefined, '2026-12-31T10:00:00Z'],
      ]);
      expect(envios.valor.partidos).toEqual([{ pedidoId: 'o2', numero: 'NX-2', motivo: 'VALUE' }]);
    }
  });

  it('sin pedidos no pregunta', async () => {
    const http = monta();
    const envios = await TestBed.inject(ConsultaEnviosConjuntos).ejecuta([]);
    expect(envios.ok && envios.valor.grupos).toEqual([]);
    http.verify();
  });

  it('juntar y separar mandan los pedidos, y un 409 sale como fallo', async () => {
    const http = monta();
    const junta = TestBed.inject(JuntaPedidos).ejecuta(['o1', 'o2']);
    const union = http.expectOne((r) => r.url.endsWith('/joint-shipments/join'));
    expect(union.request.body).toEqual({ orderIds: ['o1', 'o2'] });
    union.flush({ message: 'Ya no caben juntos' }, { status: 409, statusText: 'Conflict' });
    expect((await junta).ok).toBe(false);

    const separa = TestBed.inject(SeparaPedidos).ejecuta(['o1', 'o2']);
    const separacion = http.expectOne((r) => r.url.endsWith('/joint-shipments/separate'));
    expect(separacion.request.body).toEqual({ orderIds: ['o1', 'o2'] });
    separacion.flush(null);
    expect((await separa).ok).toBe(true);
  });
});
