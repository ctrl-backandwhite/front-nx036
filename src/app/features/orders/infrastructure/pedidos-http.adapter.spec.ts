import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PedidosHttpAdapter } from './pedidos-http.adapter';
import { CRITERIO_VACIO } from '../domain/model/criterio-de-pedidos';

describe('PedidosHttpAdapter', () => {
  let adaptador: PedidosHttpAdapter;
  let red: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), PedidosHttpAdapter],
    });
    adaptador = TestBed.inject(PedidosHttpAdapter);
    red = TestBed.inject(HttpTestingController);
  });

  afterEach(() => red.verify());

  /** La primera página sin filtros: los parámetros vacíos no viajan. */
  const primeraPagina = () => adaptador.pagina(CRITERIO_VACIO, 0, 50, 'America/Bogota');
  const URL_PRIMERA = '/api/me/orders?page=0&size=50&tz=America/Bogota';
  const paginaDto = (items: unknown) => ({
    items,
    page: 0,
    size: 50,
    totalElements: 1,
    totalPages: 1,
    years: [2026, 2025],
  });

  it('traduce el listado al vocabulario del dominio', async () => {
    const promesa = primeraPagina();

    red.expectOne(URL_PRIMERA).flush(
      paginaDto([
        {
          id: 'o1',
          orderNumber: 'NX-1',
          status: 'PAID',
          paymentMethod: 'CARD',
          cancellable: true,
          totalFormatted: '12,00 €',
          itemCount: 3,
          placedAt: '2026-09-01T10:00:00Z',
        },
      ]),
    );

    const resultado = await promesa;
    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.valor.total).toBe(1);
      expect(resultado.valor.totalDePaginas).toBe(1);
      expect(resultado.valor.anos).toEqual(['2026', '2025']);
      expect(resultado.valor.items[0]).toEqual({
        id: 'o1',
        numero: 'NX-1',
        estado: 'PAID',
        metodoDePago: 'CARD',
        cancelable: true,
        totalFormateado: '12,00 €',
        articulos: 3,
        realizadoEl: '2026-09-01T10:00:00Z',
      });
    }
  });

  it('un listado vacío no revienta', async () => {
    const promesa = primeraPagina();
    red.expectOne(URL_PRIMERA).flush(null);

    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.items).toEqual([]);
    expect(resultado.ok && resultado.valor.total).toBe(0);
  });

  it('cada filtro puesto viaja con su nombre del contrato, y el texto sin espacios', async () => {
    const promesa = adaptador.pagina(
      {
        texto: ' 9325 ',
        estado: 'CANCELLED',
        ano: '2026',
        mes: '11',
        dia: '19',
        desde: '2026-11-01',
        hasta: '2026-11-30',
      },
      3,
      50,
      'Europe/Madrid',
    );

    const peticion = red.expectOne((r) => r.url === '/api/me/orders');
    const p = peticion.request.params;
    expect(p.get('page')).toBe('3');
    expect(p.get('size')).toBe('50');
    expect(p.get('q')).toBe('9325');
    expect(p.get('status')).toBe('CANCELLED');
    expect(p.get('year')).toBe('2026');
    expect(p.get('month')).toBe('11');
    expect(p.get('day')).toBe('19');
    expect(p.get('from')).toBe('2026-11-01');
    expect(p.get('to')).toBe('2026-11-30');
    expect(p.get('tz')).toBe('Europe/Madrid');
    peticion.flush(paginaDto([]));
    expect((await promesa).ok).toBe(true);
  });

  it('pide la ficha con el idioma, para que el título no llegue en chino', async () => {
    const promesa = adaptador.consulta('o1', 'pt');

    const peticion = red.expectOne((r) => r.url === '/api/me/orders/o1');
    expect(peticion.request.params.get('lang')).toBe('pt');
    peticion.flush({
      id: 'o1',
      orderNumber: 'NX-1',
      status: 'DELIVERED',
      totalFormatted: '30,00 €',
      subtotalFormatted: '25,00 €',
      shippingFormatted: '5,00 €',
      taxFormatted: '0,00 €',
      items: [
        {
          id: 'l1',
          productTitle: 'Gorro',
          quantity: 2,
          unitPriceFormatted: '12,50 €',
          lineTotalFormatted: '25,00 €',
        },
      ],
      shippingAddress: { fullName: 'Ana', line1: 'Calle 1', city: 'Madrid', country: 'ES' },
    });

    const resultado = await promesa;
    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.valor.lineas[0].titulo).toBe('Gorro');
      expect(resultado.valor.direccionDeEnvio?.nombreCompleto).toBe('Ana');
      expect(resultado.valor.cancelable).toBe(false);
    }
  });

  it('traduce el número de la calle de la dirección de envío', async () => {
    const promesa = adaptador.consulta('o1', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o1')
      .flush({
        id: 'o1',
        orderNumber: 'NX-1',
        status: 'PAID',
        items: [],
        shippingAddress: {
          fullName: 'Ana',
          line1: 'Calle',
          houseNumber: '12B',
          city: 'Madrid',
          country: 'ES',
        },
      });
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.direccionDeEnvio?.numero).toBe('12B');
  });

  /**
   * El backend manda «0» cuando no hubo descuento. Una línea «Descuento −0,00 €» hace pensar que se
   * perdió una promoción por el camino.
   */
  it('no enseña el descuento cuando es cero', async () => {
    const promesa = adaptador.consulta('o1', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o1')
      .flush({
        id: 'o1',
        orderNumber: 'NX-1',
        status: 'PAID',
        discount: '0',
        discountFormatted: '0,00 €',
        items: [],
      });

    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.descuentoFormateado).toBe('');
  });

  /**
   * Visto en preproducción el 19-nov-2026: un pedido a España enseñaba subtotal 4,86, envío 6,90, IVA
   * 2,47 y total 19,23. Faltaban los 5,00 € de arancel, que el servidor sí mandaba y aquí no se leían.
   */
  it('trae el arancel cuando se cobró', async () => {
    const promesa = adaptador.consulta('o1', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o1')
      .flush({
        id: 'o1',
        orderNumber: 'NX-1',
        status: 'PAID',
        customsDuty: '5.00',
        customsDutyFormatted: '5,00 €',
        items: [],
      });

    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.arancelFormateado).toBe('5,00 €');
  });

  it('lee si el pedido tiene factura, y sin el dato queda sin decidir', async () => {
    const con = adaptador.consulta('o1', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o1')
      .flush({
        id: 'o1',
        orderNumber: 'NX-1',
        status: 'CANCELLED',
        invoiceAvailable: true,
        items: [],
      });
    const resultadoCon = await con;
    expect(resultadoCon.ok && resultadoCon.valor.conFactura).toBe(true);

    const sin = adaptador.consulta('o1', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o1')
      .flush({ id: 'o1', orderNumber: 'NX-1', status: 'PAID', items: [] });
    const resultadoSin = await sin;
    expect(resultadoSin.ok && resultadoSin.valor.conFactura).toBeUndefined();
  });

  it('lee la etapa de la compra, y sin el dato queda sin decidir', async () => {
    const con = adaptador.consulta('o1', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o1')
      .flush({
        id: 'o1',
        orderNumber: 'NX-1',
        status: 'FORWARDED',
        sourcingStage: 'TO_WAREHOUSE',
        items: [],
      });
    const resultadoCon = await con;
    expect(resultadoCon.ok && resultadoCon.valor.etapaDeCompra).toBe('TO_WAREHOUSE');

    const sin = adaptador.consulta('o1', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o1')
      .flush({ id: 'o1', orderNumber: 'NX-1', status: 'FORWARDED', items: [] });
    const resultadoSin = await sin;
    expect(resultadoSin.ok && resultadoSin.valor.etapaDeCompra).toBeUndefined();
  });

  it('sin arancel no enseña una fila a cero', async () => {
    const promesa = adaptador.consulta('o1', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o1')
      .flush({
        id: 'o1',
        orderNumber: 'NX-1',
        status: 'PAID',
        customsDuty: '0',
        customsDutyFormatted: '0,00 €',
        items: [],
      });

    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.arancelFormateado).toBe('');
  });

  it('enseña el descuento cuando de verdad lo hubo', async () => {
    const promesa = adaptador.consulta('o1', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o1')
      .flush({
        id: 'o1',
        orderNumber: 'NX-1',
        status: 'PAID',
        discount: '3.5',
        discountFormatted: '3,50 €',
        items: [],
      });

    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.descuentoFormateado).toBe('3,50 €');
  });

  it('trae el descuento por la compra aparte del de referido, y sin él no enseña una fila a cero', async () => {
    const promesa = adaptador.consulta('o1', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o1')
      .flush({
        id: 'o1',
        orderNumber: 'NX-1',
        status: 'PAID',
        discount: '0',
        discountFormatted: '0,00 €',
        purchaseDiscount: '10.00',
        purchaseDiscountFormatted: '10,00 €',
        items: [],
      });
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.descuentoPorLaCompraFormateado).toBe('10,00 €');
    expect(resultado.ok && resultado.valor.descuentoFormateado).toBe('');

    const otra = adaptador.consulta('o2', 'es');
    red
      .expectOne((r) => r.url === '/api/me/orders/o2')
      .flush({ id: 'o2', orderNumber: 'NX-2', status: 'PAID', purchaseDiscount: 0, items: [] });
    const sinDescuento = await otra;
    expect(sinDescuento.ok && sinDescuento.valor.descuentoPorLaCompraFormateado).toBe('');
  });

  /**
   * Sin importe formateado se deja vacío: la norma del proyecto prohíbe convertir divisas en el
   * navegador, y un número compuesto aquí no coincidiría con lo cobrado.
   */
  it('sin importe formateado no compone ninguna cifra', async () => {
    const promesa = primeraPagina();
    red
      .expectOne(URL_PRIMERA)
      .flush(
        paginaDto([
          { id: 'o1', orderNumber: 'NX-1', status: 'PAID', itemCount: 1, placedAt: '2026-09-01' },
        ]),
      );

    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.items[0].totalFormateado).toBe('');
  });

  it('cancela diciendo solo el idioma: el reembolso no lleva destino', async () => {
    const promesa = adaptador.cancela('o1', 'es');

    const peticion = red.expectOne('/api/me/orders/o1/cancel?lang=es');
    expect(peticion.request.method).toBe('POST');
    peticion.flush({});

    expect((await promesa).ok).toBe(true);
  });

  it('traduce el fallo del servidor a un error de la aplicación', async () => {
    const promesa = primeraPagina();
    red
      .expectOne(URL_PRIMERA)
      .flush({ message: 'Sesión caducada' }, { status: 401, statusText: 'Unauthorized' });

    const resultado = await promesa;
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error.tipo).toBe('no-autenticado');
      expect(resultado.error.mensaje).toBe('Sesión caducada');
    }
  });
});
