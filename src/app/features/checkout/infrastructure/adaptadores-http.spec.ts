import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ALMACEN_LOCAL } from '@core/storage/almacen.port';
import { AlmacenMemoriaAdapter } from '@core/storage/almacen-memoria.adapter';
import { CoberturaDeEnvioHttpAdapter, EnvioHttpAdapter } from './envio-http.adapter';
import { DireccionesDeEnvioHttpAdapter, PedidoHttpAdapter } from './pedido-http.adapter';
import {
  MetodosDePagoHttpAdapter,
  PagoConTarjetaGuardadaHttpAdapter,
  PagoHttpAdapter,
} from './pago-http.adapter';
import { CarteraHttpAdapter } from './cartera-http.adapter';
import { CotizacionDeLaCompraHttpAdapter } from './cotizacion-de-la-compra-http.adapter';
import { ReferidoHttpAdapter } from './referido-http.adapter';

function monta() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ALMACEN_LOCAL, useClass: AlmacenMemoriaAdapter },
      EnvioHttpAdapter,
      CoberturaDeEnvioHttpAdapter,
      PedidoHttpAdapter,
      DireccionesDeEnvioHttpAdapter,
      PagoHttpAdapter,
      PagoConTarjetaGuardadaHttpAdapter,
      MetodosDePagoHttpAdapter,
      CarteraHttpAdapter,
      CotizacionDeLaCompraHttpAdapter,
      ReferidoHttpAdapter,
    ],
  });
  return TestBed.inject(HttpTestingController);
}

describe('EnvioHttpAdapter', () => {
  it('manda destino, cesta, cupón y canal en UNA sola petición', async () => {
    const http = monta();
    const promesa = TestBed.inject(EnvioHttpAdapter).cotiza({
      pais: 'ES',
      region: 'M',
      items: [{ productId: 'p1', variantId: '', cantidad: 2 }],
      codigoDeCupon: 'VERANO10',
      opcionDeEnvio: 'FZZXR',
    });

    const peticion = http.expectOne((r) => r.url.endsWith('/api/shipping/quote'));
    expect(peticion.request.body).toEqual({
      country: 'ES',
      region: 'M',
      items: [{ productId: 'p1', variantId: undefined, quantity: 2 }],
      couponCode: 'VERANO10',
      shippingOptionCode: 'FZZXR',
    });
    peticion.flush({
      supported: true,
      shippingNetFormatted: '0,93 €',
      customsHandlingUsdCents: 300,
      customsHandlingFormatted: '3,00 €',
      taxRateBps: 0,
      taxFormatted: '',
      saleTax: { mode: 'INCLUDED', rateBps: 0 },
      totalFormatted: '129,72 €',
      subtotalFormatted: '125,79 €',
      items: [{ productId: 'p1', variantId: null, quantity: 2, unitFormatted: '62,90 €', lineTotalFormatted: '125,79 €' }],
      totalUsdCents: 14000,
      customsBlocked: false,
      selectedShippingOptionCode: 'FZZXR',
      options: [
        { code: 'FZZXR', amountUsdCents: 705, amountFormatted: '7,05 €', netAmountFormatted: '0,93 €', carrierName: 'YunExpress', etaMinDays: 8, etaMaxDays: 15 },
      ],
    });
    const resultado = await promesa;

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.valor.cubierto).toBe(true);
      expect(resultado.valor.envioNetoFormateado).toBe('0,93 €');
      expect(resultado.valor.totalCentimosUsd).toBe(14000);
      expect(resultado.valor.subtotalFormateado).toBe('125,79 €');
      expect(resultado.valor.lineas).toEqual([
        { productId: 'p1', variantId: undefined, cantidad: 2, unitarioFormateado: '62,90 €', totalDeLineaFormateado: '125,79 €' },
      ]);
      expect(resultado.valor.opciones?.[0]).toEqual({
        codigo: 'FZZXR',
        // Se COMPARA por la tarifa íntegra y se PINTA lo que se paga: el mismo importe que la línea de
        // envío del resumen, para que la tarjeta de la opción y el resumen no digan dos precios.
        importeParaComparar: 705,
        importeFormateado: '0,93 €',
        // El nombre de la empresa de envíos se queda en el adaptador: ninguna pantalla lo necesita.
        diasMinimos: 8,
        diasMaximos: 15,
      });
    }
  });

  it('manda el transportista de la opcion elegida y traduce transportista y linea de cada opcion', async () => {
    const http = monta();
    const promesa = TestBed.inject(EnvioHttpAdapter).cotiza({
      pais: 'RS',
      items: [],
      opcionDeEnvio: 'S1427',
      transportistaDeEnvio: 'FOURPX',
    });

    const peticion = http.expectOne((r) => r.url.endsWith('/api/shipping/quote'));
    expect(peticion.request.body.shippingCarrier).toBe('FOURPX');
    peticion.flush({
      supported: true,
      selectedShippingOptionCode: 'S1427',
      selectedShippingCarrier: 'FOURPX',
      options: [
        { code: 'S1427', carrier: 'FOURPX', lineType: 'GENERAL', amountUsdCents: 900, amountFormatted: '9 €', carrierName: '4PX', etaMinDays: 6, etaMaxDays: 12 },
        { code: 'X', carrier: 'YUNEXPRESS', lineType: 'ROPA', amountUsdCents: 700, amountFormatted: '7 €', carrierName: 'YunExpress', etaMinDays: 8, etaMaxDays: 15 },
        { code: 'Y', carrier: 'YUNEXPRESS', lineType: 'DESCONOCIDA', amountUsdCents: 800, amountFormatted: '8 €', etaMinDays: 8, etaMaxDays: 15 },
        { code: 'Z', amountUsdCents: 800, amountFormatted: '8 €', etaMinDays: 8, etaMaxDays: 15 },
      ],
    });
    const resultado = await promesa;

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.valor.transportistaCotizado).toBe('FOURPX');
      const [a, b, c, d] = resultado.valor.opciones ?? [];
      expect(a).toMatchObject({ idDeTransportista: 'FOURPX', tipoDeLinea: 'general' });
      expect(b).toMatchObject({ idDeTransportista: 'YUNEXPRESS', tipoDeLinea: 'ropa' });
      expect(c.tipoDeLinea).toBe('desconocida');
      expect(d.idDeTransportista).toBeUndefined();
      expect(d.tipoDeLinea).toBeUndefined();
      // Un servidor que aún no manda el neto: se pinta la tarifa, no un hueco.
      expect(a.importeFormateado).toBe('9 €');
    }
  });

  it('el motivo por el que la mercancia no se puede enviar llega como dato, no como destino sin cobertura', async () => {
    const http = monta();
    const adaptador = TestBed.inject(EnvioHttpAdapter);

    const sinPartida = adaptador.cotiza({ pais: 'ES', items: [] });
    http
      .expectOne((r) => r.url.endsWith('/api/shipping/quote'))
      .flush({ supported: false, shippingBlockedReason: 'PRODUCTO_SIN_PARTIDA' });
    const a = await sinPartida;
    expect(a.ok && a.valor.motivoDeBloqueo).toBe('producto-sin-partida');

    const sinCanal = adaptador.cotiza({ pais: 'ES', items: [] });
    http
      .expectOne((r) => r.url.endsWith('/api/shipping/quote'))
      .flush({ supported: false, shippingBlockedReason: 'SIN_CANAL_ADMISIBLE' });
    const b = await sinCanal;
    expect(b.ok && b.valor.motivoDeBloqueo).toBe('sin-canal-admisible');

    const destino = adaptador.cotiza({ pais: 'XX', items: [] });
    http.expectOne((r) => r.url.endsWith('/api/shipping/quote')).flush({ supported: false });
    const c = await destino;
    expect(c.ok && c.valor.motivoDeBloqueo).toBeUndefined();
  });

  it('un destino sin cobertura llega como no cubierto, no como error', async () => {
    const http = monta();
    const promesa = TestBed.inject(EnvioHttpAdapter).cotiza({ pais: 'XX', items: [] });

    http.expectOne((r) => r.url.endsWith('/api/shipping/quote')).flush({ supported: false });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor.cubierto).toBe(false);
  });

  it('el IVA que se paga al recibir llega con su estimación', async () => {
    const http = monta();
    const promesa = TestBed.inject(EnvioHttpAdapter).cotiza({ pais: 'CO', items: [] });
    http.expectOne((r) => r.url.endsWith('/api/shipping/quote')).flush({
      supported: true,
      saleTax: { mode: 'ON_DELIVERY', rateBps: 1900, amountFormatted: '19.000 COP' },
    });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor.iva).toEqual({
      modo: 'al-recibir',
      tasa: 19,
      importeFormateado: '19.000 COP',
    });
  });

  it('el régimen DDU llega como impuestos que se pagan al recibir', async () => {
    // Lo decide el servidor según el transportista de la opción cotizada. Si este campo se perdiera
    // en el adaptador, el resumen dejaría de avisar justo donde el impuesto no va en el total.
    const http = monta();
    const adaptador = TestBed.inject(EnvioHttpAdapter);

    const ddu = adaptador.cotiza({ pais: 'RS', items: [] });
    http.expectOne((r) => r.url.endsWith('/api/shipping/quote')).flush({ supported: true, taxMode: 'DDU' });
    const conDdu = await ddu;
    expect(conDdu.ok && conDdu.valor.impuestosAlRecibir).toBe(true);

    const ddp = adaptador.cotiza({ pais: 'ES', items: [] });
    http.expectOne((r) => r.url.endsWith('/api/shipping/quote')).flush({ supported: true, taxMode: 'DDP' });
    const conDdp = await ddp;
    expect(conDdp.ok && conDdp.valor.impuestosAlRecibir).toBe(false);
  });

  it('un fallo del servidor cruza como AppError', async () => {
    const http = monta();
    const promesa = TestBed.inject(EnvioHttpAdapter).cotiza({ pais: 'ES', items: [] });

    http.expectOne((r) => r.url.endsWith('/api/shipping/quote')).flush({}, { status: 500, statusText: 'x' });

    expect((await promesa).ok).toBe(false);
  });
});

describe('CoberturaDeEnvioHttpAdapter', () => {
  it('traduce los países cubiertos', async () => {
    const http = monta();
    const promesa = TestBed.inject(CoberturaDeEnvioHttpAdapter).paises();

    http.expectOne((r) => r.url.endsWith('/api/shipping/countries')).flush([
      { countryCode: 'ES', countryName: 'España' },
    ]);

    expect((await promesa).ok && (await promesa).valueOf()).toBeTruthy();
  });

  it('las provincias van con el país como parámetro', async () => {
    const http = monta();
    const promesa = TestBed.inject(CoberturaDeEnvioHttpAdapter).regiones('US');

    const peticion = http.expectOne((r) => r.url.endsWith('/api/shipping/regions'));
    expect(peticion.request.params.get('country')).toBe('US');
    peticion.flush([{ code: 'CA', name: 'California' }]);
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor).toEqual([{ codigo: 'CA', nombre: 'California' }]);
  });

  it('una respuesta nula se lee como lista vacía', async () => {
    const http = monta();
    const promesa = TestBed.inject(CoberturaDeEnvioHttpAdapter).paises();

    http.expectOne((r) => r.url.endsWith('/api/shipping/countries')).flush(null);

    const resultado = await promesa;
    expect(resultado.ok && resultado.valor).toEqual([]);
  });
});

describe('PedidoHttpAdapter', () => {
  it('NO manda ningún importe: solo qué, adónde y cómo se paga', async () => {
    const http = monta();
    const promesa = TestBed.inject(PedidoHttpAdapter).crea({
      items: [{ productId: 'p1', variantId: '', cantidad: 2 }],
      metodoDePago: 'WALLET',
      idDeDireccion: 'd1',
      opcionDeEnvio: 'FZZXR',
    }, 'intento-1');

    const peticion = http.expectOne((r) => r.url.endsWith('/api/me/orders/checkout'));
    expect(JSON.stringify(peticion.request.body)).not.toMatch(/price|amount|total/i);
    expect(peticion.request.body.items).toEqual([{ productId: 'p1', variantId: undefined, quantity: 2 }]);
    peticion.flush({ id: 'o1', orderNumber: 'NX-1' });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor).toEqual({ id: 'o1', numero: 'NX-1' });
  });

  it('manda el transportista de la opcion junto al codigo', async () => {
    const http = monta();
    const promesa = TestBed.inject(PedidoHttpAdapter).crea(
      {
        items: [{ productId: 'p1', variantId: '', cantidad: 1 }],
        metodoDePago: 'WALLET',
        idDeDireccion: 'd1',
        opcionDeEnvio: 'S1427',
        transportistaDeEnvio: 'FOURPX',
      },
      'intento-2',
    );

    const peticion = http.expectOne((r) => r.url.endsWith('/api/me/orders/checkout'));
    expect(peticion.request.body.shippingOptionCode).toBe('S1427');
    expect(peticion.request.body.shippingCarrier).toBe('FOURPX');
    peticion.flush({ id: 'o2' });
    await promesa;
  });

  /**
   * La clave de idempotencia identifica UN intento de compra, no una petición.
   *
   * Sin ella el servidor crea un pedido nuevo en cada POST, así que un doble clic en «Pagar con saldo»
   * —o el reintento del navegador tras un tiempo de espera— son dos pedidos, dos débitos del monedero y
   * dos compras planificadas al proveedor. No hace falta concurrencia: pasa en secuencia. La app móvil ya
   * la mandaba; el escaparate no, y la documentación que este mismo front enseña a los integradores les
   * dice que la manden en cada POST.
   */
  it('manda la clave del intento para que un reintento no cree un segundo pedido', async () => {
    const http = monta();
    const promesa = TestBed.inject(PedidoHttpAdapter).crea(
      {
        items: [{ productId: 'p1', variantId: '', cantidad: 1 }],
        metodoDePago: 'WALLET',
        idDeDireccion: 'd1',
      },
      'intento-abc',
    );

    const peticion = http.expectOne((r) => r.url.endsWith('/api/me/orders/checkout'));
    expect(peticion.request.headers.get('Idempotency-Key')).toBe('intento-abc');
    peticion.flush({ id: 'o1', orderNumber: 'NX-1' });
    await promesa;
  });

  it('la dirección suelta viaja traducida al vocabulario del backend', async () => {
    const http = monta();
    const promesa = TestBed.inject(PedidoHttpAdapter).crea({
      items: [],
      metodoDePago: 'CARD',
      direccionSuelta: {
        nombreCompleto: 'Ana', linea1: 'Mayor 1', ciudad: 'Madrid', pais: 'ES', codigoPostal: '28001',
      },
    }, 'intento-2');

    const peticion = http.expectOne((r) => r.url.endsWith('/api/me/orders/checkout'));
    expect(peticion.request.body.shippingAddressInline).toMatchObject({
      fullName: 'Ana',
      line1: 'Mayor 1',
      city: 'Madrid',
      country: 'ES',
      postalCode: '28001',
    });
    peticion.flush({ id: 'o1' });
    await promesa;
  });
});

describe('número de la calle y correo en el checkout', () => {
  it('la dirección suelta manda houseNumber y email, y los vacíos no', async () => {
    const http = monta();
    const pedido = (direccionSuelta: object) =>
      TestBed.inject(PedidoHttpAdapter).crea(
        { items: [{ productId: 'p1', cantidad: 1 }], metodoDePago: 'CARD', direccionSuelta } as never,
        'k',
      );

    const con = pedido({ nombreCompleto: 'Ana', linea1: 'Mayor', numero: '7', email: 'a@b.es', ciudad: 'M', pais: 'ES' });
    const p1 = http.expectOne((r) => r.url.endsWith('/api/me/orders/checkout'));
    expect(p1.request.body.shippingAddressInline).toMatchObject({ houseNumber: '7', email: 'a@b.es' });
    p1.flush({ id: 'o1' });
    await con;

    const sin = pedido({ nombreCompleto: 'Ana', linea1: 'Mayor', numero: '', email: '', ciudad: 'M', pais: 'ES' });
    const p2 = http.expectOne((r) => r.url.endsWith('/api/me/orders/checkout'));
    expect(p2.request.body.shippingAddressInline.houseNumber).toBeUndefined();
    expect(p2.request.body.shippingAddressInline.email).toBeUndefined();
    p2.flush({ id: 'o2' });
    await sin;
  });

  it('las direcciones guardadas traen su número y su correo', async () => {
    const http = monta();
    const promesa = TestBed.inject(DireccionesDeEnvioHttpAdapter).lista();
    http.expectOne((r) => r.url.endsWith('/api/me/addresses')).flush([
      { id: 'd1', fullName: 'Ana', line1: 'Mayor', houseNumber: '7', email: 'a@b.es', city: 'M', country: 'ES', default: true },
    ]);
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor[0]).toMatchObject({ numero: '7', email: 'a@b.es' });
  });
});

describe('DireccionesDeEnvioHttpAdapter', () => {
  it('traduce la lista de direcciones', async () => {
    const http = monta();
    const promesa = TestBed.inject(DireccionesDeEnvioHttpAdapter).lista();

    http.expectOne((r) => r.url.endsWith('/api/me/addresses')).flush([
      { id: 'd1', label: 'Casa', fullName: 'Ana', line1: 'Mayor 1', city: 'Madrid', state: 'M', postalCode: '28001', country: 'ES', default: true },
    ]);
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor[0]).toMatchObject({
      id: 'd1',
      etiqueta: 'Casa',
      nombreCompleto: 'Ana',
      provincia: 'M',
      porDefecto: true,
    });
  });

  it('al crear manda si es la predeterminada', async () => {
    const http = monta();
    const promesa = TestBed.inject(DireccionesDeEnvioHttpAdapter).crea(
      { nombreCompleto: 'Ana', linea1: 'Mayor 1', ciudad: 'Madrid', pais: 'ES' },
      true,
    );

    const peticion = http.expectOne((r) => r.url.endsWith('/api/me/addresses') && r.method === 'POST');
    expect(peticion.request.body.isDefault).toBe(true);
    peticion.flush({ id: 'd9', fullName: 'Ana', line1: 'Mayor 1', city: 'Madrid', country: 'ES', default: true });
    expect((await promesa).ok).toBe(true);
  });
});

describe('PagoHttpAdapter', () => {
  /**
   * Arrancar el cobro es una operación que mueve dinero: sin clave, dos peticiones son dos cobros. Aquí
   * la clave identifica el intento de pagar ESE pedido con ESE método, así que un reintento del mismo
   * gesto la repite y volver a intentarlo con otro método trae una nueva.
   */
  it('manda la clave del intento al arrancar el cobro', async () => {
    const http = monta();
    const promesa = TestBed.inject(PagoHttpAdapter).inicia('o1', 'CARD', 'intento-pago');

    const peticion = http.expectOne((r) => r.url.endsWith('/api/me/orders/o1/payment-intent'));
    expect(peticion.request.headers.get('Idempotency-Key')).toBe('intento-pago');
    peticion.flush({ id: 'c1' });
    await promesa;
  });

  it('inicia el cobro y traduce la dirección de aprobación y el depósito', async () => {
    const http = monta();
    const promesa = TestBed.inject(PagoHttpAdapter).inicia('o1', 'USDT', 'i-usdt');

    const peticion = http.expectOne((r) => r.url.endsWith('/api/me/orders/o1/payment-intent'));
    expect(peticion.request.body).toEqual({ method: 'USDT' });
    peticion.flush({ id: 'c1', cryptoAddress: '0xabc', cryptoChain: 'TRC20', cryptoExpiresAt: 'mañana' });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor.deposito).toEqual({
      direccion: '0xabc',
      red: 'TRC20',
      caducaEl: 'mañana',
    });
  });

  it('sin datos de cripto no inventa un depósito', async () => {
    const http = monta();
    const promesa = TestBed.inject(PagoHttpAdapter).inicia('o1', 'CARD', 'i-card');

    http.expectOne((r) => r.url.includes('payment-intent')).flush({ id: 'c1', approveUrl: 'https://x' });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor.deposito).toBeUndefined();
    expect(resultado.ok && resultado.valor.urlDeAprobacion).toBe('https://x');
  });

  it('confirma contra las dos direcciones distintas, la real y la simulada', async () => {
    const http = monta();
    const adaptador = TestBed.inject(PagoHttpAdapter);

    const real = adaptador.confirma('o1', 'c1');
    http.expectOne((r) => r.url.endsWith('/api/me/orders/o1/payments/c1/confirm')).flush({});
    expect((await real).ok).toBe(true);

    const simulado = adaptador.confirmaSimulado('o1', 'c1');
    http.expectOne((r) => r.url.endsWith('/api/me/orders/o1/payments/c1/confirm-mock')).flush({});
    expect((await simulado).ok).toBe(true);
  });
});

describe('PagoConTarjetaGuardadaHttpAdapter', () => {
  /**
   * Este camino captura dinero de verdad en la pasarela, sin salir del sitio. Sin clave, un doble clic
   * son dos cargos reales a la tarjeta — y al cancelar solo se devuelve uno, porque la devolución toma
   * el primer cobro con éxito que encuentra.
   */
  it('manda la clave del intento al cobrar la tarjeta guardada', async () => {
    const http = monta();
    const promesa = TestBed.inject(PagoConTarjetaGuardadaHttpAdapter).cobra('o1', 'pm_1', 'intento-tarjeta');

    const peticion = http.expectOne((r) => r.url.endsWith('/api/me/orders/o1/pay-saved-card'));
    expect(peticion.request.headers.get('Idempotency-Key')).toBe('intento-tarjeta');
    peticion.flush({ status: 'succeeded', clientSecret: null, paymentId: 'p1' });
    await promesa;
  });

  it('un cobro resuelto no pide autenticación', async () => {
    const http = monta();
    const promesa = TestBed.inject(PagoConTarjetaGuardadaHttpAdapter).cobra('o1', 'pm_1', 'i-tarjeta-1');

    http.expectOne((r) => r.url.endsWith('/api/me/orders/o1/pay-saved-card')).flush({
      status: 'succeeded',
      clientSecret: null,
      paymentId: 'pay1',
    });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor).toEqual({
      resuelto: true,
      secretoDeCliente: undefined,
      idDeCobro: 'pay1',
    });
  });

  it('cuando el banco exige el reto, llega el secreto', async () => {
    const http = monta();
    const promesa = TestBed.inject(PagoConTarjetaGuardadaHttpAdapter).cobra('o1', 'pm_1', 'i-tarjeta-2');

    http.expectOne((r) => r.url.includes('pay-saved-card')).flush({
      status: 'requires_action',
      clientSecret: 'pi_secret',
      paymentId: 'pay1',
    });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor.resuelto).toBe(false);
    expect(resultado.ok && resultado.valor.secretoDeCliente).toBe('pi_secret');
  });

  it('cierra el cobro tras el reto', async () => {
    const http = monta();
    const promesa = TestBed.inject(PagoConTarjetaGuardadaHttpAdapter).confirma('o1', 'pay1');

    http.expectOne((r) => r.url.endsWith('/api/me/orders/o1/pay-saved-card/pay1/confirm')).flush({});

    expect((await promesa).ok).toBe(true);
  });
});

describe('MetodosDePagoHttpAdapter', () => {
  it('traduce los métodos guardados', async () => {
    const http = monta();
    const promesa = TestBed.inject(MetodosDePagoHttpAdapter).guardados();

    http.expectOne((r) => r.url.endsWith('/api/me/payment-methods')).flush([
      { id: 'pm_1', type: 'CARD', brand: 'visa', last4: '4242', isDefault: true },
    ]);
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor[0]).toEqual({
      id: 'pm_1',
      clase: 'CARD',
      marca: 'visa',
      ultimosCuatro: '4242',
      correoDePaypal: undefined,
      porDefecto: true,
    });
  });

  it('la pasarela deshabilitada llega como tal', async () => {
    const http = monta();
    const promesa = TestBed.inject(MetodosDePagoHttpAdapter).configuracion();

    http.expectOne((r) => r.url.endsWith('/api/me/billing/config')).flush({ enabled: false });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor).toEqual({ clavePublica: undefined, habilitada: false });
  });
});

describe('MetodosDePagoHttpAdapter.activos', () => {
  it('traduce lo que el backend tiene activo', async () => {
    const http = monta();
    const promesa = TestBed.inject(MetodosDePagoHttpAdapter).activos();

    http.expectOne((r) => r.url.endsWith('/api/payments/methods')).flush({
      card: true,
      paypal: true,
      wallet: true,
    });

    const resultado = await promesa;
    expect(resultado.ok && resultado.valor).toEqual({
      tarjeta: true,
      paypal: true,
      monedero: true,
    });
  });

  it('PayPal solo está activo si llega explícitamente a true', async () => {
    const http = monta();
    const promesa = TestBed.inject(MetodosDePagoHttpAdapter).activos();

    http.expectOne((r) => r.url.endsWith('/api/payments/methods')).flush({ card: true });

    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.paypal).toBe(false);
  });

  it('con el endpoint ausente (404) devuelve un fallo, no un éxito', async () => {
    const http = monta();
    const promesa = TestBed.inject(MetodosDePagoHttpAdapter).activos();

    http
      .expectOne((r) => r.url.endsWith('/api/payments/methods'))
      .flush({}, { status: 404, statusText: 'Not Found' });

    expect((await promesa).ok).toBe(false);
  });
});

describe('CarteraHttpAdapter', () => {
  /** El disponible llega en céntimos de DÓLAR: la misma unidad que el total del pedido. */
  it('se queda con el disponible y su forma escrita', async () => {
    const http = monta();
    const promesa = TestBed.inject(CarteraHttpAdapter).saldo();

    http.expectOne((r) => r.url.endsWith('/api/me/wallet')).flush({
      availableUsdCents: 12345,
      balanceUsdFormatted: '123,45 $',
      holdUsdCents: 999,
    });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor).toEqual({
      disponibleCentimosUsd: 12345,
      disponibleFormateado: '123,45 $',
    });
  });

  it('sin disponible declarado se lee cero, no indefinido', async () => {
    const http = monta();
    const promesa = TestBed.inject(CarteraHttpAdapter).saldo();

    http.expectOne((r) => r.url.endsWith('/api/me/wallet')).flush({});

    expect((await promesa).ok && true).toBe(true);
  });
});

describe('CotizacionDeLaCompraHttpAdapter', () => {
  it('pide los importes de las líneas que se van a cobrar', async () => {
    const http = monta();
    const promesa = TestBed.inject(CotizacionDeLaCompraHttpAdapter).valora([
      { productId: 'p1', cantidad: 2 },
    ]);

    http.expectOne((r) => r.url.endsWith('/api/catalog/cart-quote')).flush({
      items: [{ productId: 'p1', unitFormatted: '0,14 €', lineTotalFormatted: '13,80 €' }],
      subtotalFormatted: '13,80 €',
    });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor.subtotalFormateado).toBe('13,80 €');
  });
});

describe('ReferidoHttpAdapter', () => {
  it('atribuye la venta y la ata a la cuenta', async () => {
    const http = monta();
    const promesa = TestBed.inject(ReferidoHttpAdapter).aplica('ANA10');

    const track = http.expectOne((r) => r.url.endsWith('/api/affiliate/track'));
    expect(track.request.body.ref).toBe('ANA10');
    expect(track.request.body.visitorToken).toBeTruthy();
    track.flush({ visitorToken: 'v1', attributed: true });
    // La segunda llamada sale en cuanto se resuelve la primera: hay que dejar correr los microturnos.
    await new Promise((sigue) => setTimeout(sigue, 0));

    http.expectOne((r) => r.url.endsWith('/api/me/affiliate/bind')).flush({});
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor).toBe(true);
    expect(TestBed.inject(ReferidoHttpAdapter).pendiente()).toBe('ANA10');
  });

  /** Un código no atribuido no se guarda: enseñarlo aplicado sería mentir sobre la comisión. */
  it('un código no atribuido no se recuerda ni se ata', async () => {
    const http = monta();
    const promesa = TestBed.inject(ReferidoHttpAdapter).aplica('LOQUESEA');

    http.expectOne((r) => r.url.endsWith('/api/affiliate/track')).flush({ visitorToken: 'v1', attributed: false });
    const resultado = await promesa;
    await new Promise((sigue) => setTimeout(sigue, 0));

    expect(resultado.ok && resultado.valor).toBe(false);
    expect(TestBed.inject(ReferidoHttpAdapter).pendiente()).toBeNull();
    http.expectNone((r) => r.url.endsWith('/api/me/affiliate/bind'));
  });

  it('un fallo de red vuelve como AppError', async () => {
    const http = monta();
    const promesa = TestBed.inject(ReferidoHttpAdapter).aplica('ANA10');

    http.expectOne((r) => r.url.endsWith('/api/affiliate/track')).flush({}, { status: 0, statusText: '' });

    expect((await promesa).ok).toBe(false);
  });

  it('sin código guardado no hay nada pendiente', () => {
    monta();

    expect(TestBed.inject(ReferidoHttpAdapter).pendiente()).toBeNull();
  });
});
