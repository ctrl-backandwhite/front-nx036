import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { APP_CONFIG } from '@core/config/app-config';
import { CatalogoHttpAdapter } from './catalogo-http.adapter';
import { FavoritosHttpAdapter, HistorialHttpAdapter } from './favoritos-http.adapter';
import { ResenasHttpAdapter } from './resenas-http.adapter';
import { PromocionesHttpAdapter } from './promociones-http.adapter';
import { AnaliticaHttpAdapter } from './analitica-http.adapter';
import { EdicionDeFichaHttpAdapter } from './edicion-de-ficha-http.adapter';
import { CestaHttpAdapter } from './cesta-http.adapter';
import { CESTA_DE_LA_CUENTA_PORT } from '@features/cart/domain/port/carrito-compartido.port';
import { CRITERIO_VACIO, GRUPO_DEL_CARRITO } from '../domain/model/criterio-de-busqueda';

const BASE = 'http://api.test';

/**
 * Deja correr la cola de tareas.
 *
 * <p>Hace falta cuando una operación encadena DOS peticiones: la segunda no existe hasta que la
 * primera se ha resuelto, así que reclamarla sin ceder el turno no encuentra nada.
 */
const cedeElTurno = (): Promise<void> => new Promise((sigue) => setTimeout(sigue, 0));

function monta(enMemoria: readonly string[] | null = null): HttpTestingController {
  // Cada bloque estrena su módulo: sin este reinicio, el segundo `describe` se encuentra el inyector
  // del primero ya construido y Angular se niega a reconfigurarlo.
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: APP_CONFIG, useValue: { apiBase: BASE, produccion: false } },
      CatalogoHttpAdapter,
      FavoritosHttpAdapter,
      HistorialHttpAdapter,
      ResenasHttpAdapter,
      PromocionesHttpAdapter,
      AnaliticaHttpAdapter,
      CestaHttpAdapter,
      { provide: CESTA_DE_LA_CUENTA_PORT, useValue: { productosDeLaCuenta: () => enMemoria } },
    ],
  });
  return TestBed.inject(HttpTestingController);
}

describe('CatalogoHttpAdapter', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    http = monta();
  });

  afterEach(() => http.verify());

  it('traduce el JSON del backend al vocabulario del dominio', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).busca({
      criterio: CRITERIO_VACIO,
      pagina: 0,
      tamano: 36,
    });
    const peticion = http.expectOne((r) => r.url === `${BASE}/api/catalog/products`);
    peticion.flush({
      items: [
        {
          id: 'p1',
          slug: 'gorro',
          title: 'Gorro',
          monthlySales: 12,
          displayFormatted: '9,90 €',
          extraDutyCents: 0,
          dutyCovered: true,
        },
      ],
      page: 0,
      size: 36,
      totalElements: 1,
      totalPages: 1,
    });

    const resultado = await promesa;
    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      const producto = resultado.valor.items[0];
      expect(producto.titulo).toBe('Gorro');
      expect(producto.ventasMensuales).toBe(12);
      expect(producto.precio.formateado).toBe('9,90 €');
      expect(producto.arancel.cubierto).toBe(true);
    }
  });

  /**
   * La lista va SEPARADA POR COMAS: es lo que el backend convierte a lista sin ayuda. Serializada de
   * otra manera llegaba vacía y el distintivo de arancel no aparecía sin que nada fallara a la vista.
   */
  it('manda la cesta como una sola cadena separada por comas', async () => {
    void TestBed.inject(CatalogoHttpAdapter).busca({
      criterio: CRITERIO_VACIO,
      pagina: 0,
      tamano: 36,
      productosEnLaCesta: ['a', 'b'],
    });
    const peticion = http.expectOne((r) => r.url === `${BASE}/api/catalog/products`);
    expect(peticion.request.params.get('cartProductIds')).toBe('a,b');
    peticion.flush({ items: [], page: 0, size: 36, totalElements: 0, totalPages: 0 });
  });

  /** El centinela «carrito» no es un grupo: se traduce al interruptor que el servidor entiende. */
  it('traduce el centinela del grupo del carrito', async () => {
    void TestBed.inject(CatalogoHttpAdapter).busca({
      criterio: { ...CRITERIO_VACIO, grupoDeArancel: GRUPO_DEL_CARRITO },
      pagina: 0,
      tamano: 36,
    });
    const peticion = http.expectOne((r) => r.url === `${BASE}/api/catalog/products`);
    expect(peticion.request.params.get('dutyGroupsFromCart')).toBe('true');
    expect(peticion.request.params.get('dutyGroupId')).toBeNull();
    peticion.flush({ items: [], page: 0, size: 36, totalElements: 0, totalPages: 0 });
  });

  it('envía el país como stockCountry, junto a la búsqueda con texto y otros filtros', async () => {
    void TestBed.inject(CatalogoHttpAdapter).busca({
      criterio: { ...CRITERIO_VACIO, texto: 'gorro', paisConStock: 'ES', conVideo: true },
      pagina: 0,
      tamano: 36,
    });
    const peticion = http.expectOne((r) => r.url === `${BASE}/api/catalog/products`);
    expect(peticion.request.params.get('stockCountry')).toBe('ES');
    expect(peticion.request.params.get('q')).toBe('gorro');
    expect(peticion.request.params.get('hasVideo')).toBe('true');
    peticion.flush({ items: [], page: 0, size: 36, totalElements: 0, totalPages: 0 });
  });

  it('sin país no manda stockCountry', async () => {
    void TestBed.inject(CatalogoHttpAdapter).busca({ criterio: CRITERIO_VACIO, pagina: 0, tamano: 36 });
    const peticion = http.expectOne((r) => r.url === `${BASE}/api/catalog/products`);
    expect(peticion.request.params.has('stockCountry')).toBe(false);
    peticion.flush({ items: [], page: 0, size: 36, totalElements: 0, totalPages: 0 });
  });

  it('las opciones del filtro de país salen de /catalog/stock-countries', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).paisesConStock();
    http.expectOne(`${BASE}/api/catalog/stock-countries`).flush([
      { code: 'es', count: 12 },
      { code: 'CN', count: 3 },
    ]);
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor).toEqual([
      { codigo: 'ES', cuantos: 12 },
      { codigo: 'CN', cuantos: 3 },
    ]);
  });

  it('la ficha trae los países, y ausente o nulo es lista vacía', async () => {
    const adaptador = TestBed.inject(CatalogoHttpAdapter);
    const con = adaptador.ficha('con');
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/con`).flush({
      id: 'p1', slug: 'con', title: 'Con', stockCountries: ['ES', 'cn'],
    });
    const sin = adaptador.ficha('sin');
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/sin`).flush({ id: 'p2', slug: 'sin', title: 'Sin' });
    const nulo = adaptador.ficha('nulo');
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/nulo`).flush({
      id: 'p3', slug: 'nulo', title: 'Nulo', stockCountries: null,
    });
    const [a, b, c] = await Promise.all([con, sin, nulo]);
    expect(a.ok && a.valor.paisesConStock).toEqual(['ES', 'CN']);
    expect(b.ok && b.valor.paisesConStock).toEqual([]);
    expect(c.ok && c.valor.paisesConStock).toEqual([]);
  });

  it('la dirección de una foto es la del CDN cuando existe', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).ficha('gorro');
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/gorro`).flush({
      id: 'p1',
      slug: 'gorro',
      title: 'Gorro',
      source: '1688',
      externalId: '1',
      images: [{ id: 'i1', sourceUrl: 'origen.jpg', cdnUrl: 'cdn.jpg', position: 0, role: 'MAIN' }],
    });
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.imagenes[0].direccion).toBe('cdn.jpg');
  });

  /** El desglose solo llega al administrador: devolverlo vacío pintaría una caja en blanco. */
  it('no inventa desglose cuando el backend no lo manda', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).ficha('gorro');
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/gorro`).flush({
      id: 'p1',
      slug: 'gorro',
      title: 'Gorro',
      source: '1688',
      externalId: '1',
    });
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.desglose).toBeUndefined();
  });

  /**
   * El desglose POR VARIANTE, y las bolsas en yuanes heredadas de la ficha.
   *
   * <p>El del producto lo calcula el backend sobre la variante representativa —la MÁS BARATA—,
   * mientras que el precio que se enseña es el de la elegida: en 888558090941, con la barata a 5 CNY
   * y la elegida a 16, la caja sumaba 2,08 € bajo un total de 4,96 €. Las dos bolsas se teclean en
   * yuanes y son del PRODUCTO, así que la variante solo trae su importe convertido: sin heredar los
   * crudos, el doble clic para editarlos escribía sobre la nada.
   */
  it('cada variante trae su desglose, con las bolsas en yuanes de la ficha', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).ficha('cubrecama');
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/cubrecama`).flush({
      id: 'p1',
      slug: 'cubrecama',
      title: 'Cubrecama',
      source: '1688',
      externalId: '1',
      shippingUserCny: 12,
      dutyUserEur: 3,
      variants: [
        {
          id: 'v1',
          stock: 5,
          desglose: {
            baseFormatted: '12,00 €',
            shippingFormatted: '1,80 €',
            shippingUserFormatted: '1,50 €',
            gananciaFormatted: '2,40 €',
          },
        },
      ],
    });
    const resultado = await promesa;
    const variante = resultado.ok ? resultado.valor.variantes[0] : undefined;

    expect(variante?.desglose?.baseFormateado).toBe('12,00 €');
    expect(variante?.desglose?.envioFormateado).toBe('1,80 €');
    expect(variante?.desglose?.gananciaFormateada).toBe('2,40 €');
    expect(variante?.desglose?.subsidioDeEnvioCny).toBe(12);
    expect(variante?.desglose?.subsidioDeArancelEur).toBe(3);
  });

  it('el desglose de la ficha trae los servicios de almacén, propios o heredados', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).ficha('cubrecama');
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/cubrecama`).flush({
      id: 'p1',
      slug: 'cubrecama',
      title: 'Cubrecama',
      source: '1688',
      externalId: '1',
      etiquetadoCny: 0.5,
      etiquetadoFormatted: '0,07 €',
      reempaquetadoCny: null,
      reempaquetadoFormatted: '0,28 €',
      variants: [{ id: 'v1', stock: 5, desglose: { etiquetadoFormatted: '0,07 €' } }],
    });
    const r = await promesa;
    const d = r.ok ? r.valor.desglose : undefined;
    expect(d?.etiquetadoCny).toBe(0.5);
    expect(d?.etiquetadoFormateado).toBe('0,07 €');
    expect(d?.reempaquetadoCny).toBeNull();
    expect(d?.reempaquetadoFormateado).toBe('0,28 €');
    const v = r.ok ? r.valor.variantes[0].desglose : undefined;
    expect(v?.etiquetadoFormateado).toBe('0,07 €');
    expect(v?.reempaquetadoFormateado).toBe('0,28 €');
  });

  /** Para quien compra el backend no lo manda, y entonces no debe nacer una caja vacía. */
  it('una variante sin desglose no lo inventa', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).ficha('cubrecama');
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/cubrecama`).flush({
      id: 'p1',
      slug: 'cubrecama',
      title: 'Cubrecama',
      source: '1688',
      externalId: '1',
      variants: [{ id: 'v1', stock: 5 }],
    });
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.variantes[0].desglose).toBeUndefined();
  });

  /** Hay idiomas sin poblar: sin respaldo, la ficha técnica salía vacía en ellos. */
  it('las especificaciones vacías se reintentan en español', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).especificaciones('p1', 'nl');
    http.expectOne((r) => r.params.get('lang') === 'nl').flush([]);
    // La segunda petición sale al resolverse la primera, así que hay que dejar correr la cola.
    await cedeElTurno();
    http.expectOne((r) => r.params.get('lang') === 'es').flush([{ key: 'material', value: 'Lana' }]);
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor[0].valor).toBe('Lana');
  });

  it('un fallo del servidor sale como AppError, no como excepción', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).ficha('gorro');
    http
      .expectOne((r) => r.url === `${BASE}/api/catalog/products/gorro`)
      .flush({ message: 'no existe' }, { status: 404, statusText: 'Not Found' });
    const resultado = await promesa;
    expect(resultado.ok).toBe(false);
    expect(!resultado.ok && resultado.error.tipo).toBe('no-encontrado');
  });
});

describe('CestaHttpAdapter', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    http = monta();
  });

  afterEach(() => http.verify());

  /** Sin sesión no hay cesta en el servidor: no es un fallo que enseñar. */
  it('sin sesión devuelve la cesta vacía', async () => {
    const promesa = TestBed.inject(CestaHttpAdapter).productosQueLleva();
    http.expectOne(`${BASE}/api/me/cart`).flush({}, { status: 401, statusText: 'Unauthorized' });
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor).toEqual([]);
  });

  it('devuelve los productos sin repetir y en orden estable', async () => {
    const promesa = TestBed.inject(CestaHttpAdapter).productosQueLleva();
    http.expectOne(`${BASE}/api/me/cart`).flush([
      { productId: 'b', quantity: 1 },
      { productId: 'a', quantity: 2 },
      { productId: 'b', quantity: 1 },
    ]);
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor).toEqual(['a', 'b']);
  });

  /** Pedirla otra vez retrasaba cada filtro un viaje entero al servidor. */
  it('con la cesta de la cuenta ya en memoria no la vuelve a pedir', async () => {
    http = monta(['b', 'a', 'b']);
    const conProductos = await TestBed.inject(CestaHttpAdapter).productosQueLleva();
    expect(conProductos.ok && conProductos.valor).toEqual(['a', 'b']);

    http = monta([]);
    const vacia = await TestBed.inject(CestaHttpAdapter).productosQueLleva();
    expect(vacia.ok && vacia.valor).toEqual([]);
  });

  /**
   * Este adaptador solo LEE. Escribía —un `PUT /me/cart` propio— y por eso había dos cestas: la que
   * llenaba el catálogo y la que pintaba la aplicación, que no se enteraba de nada. Añadir es del
   * contexto «cart» y va por su puerto público.
   */
  it('no ofrece ninguna forma de escribir en la cesta', () => {
    const adaptador = TestBed.inject(CestaHttpAdapter) as unknown as Record<string, unknown>;
    expect(adaptador['anade']).toBeUndefined();
  });
});

describe('adaptadores de listas', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    http = monta();
  });

  afterEach(() => http.verify());

  it('los favoritos y el historial pegan a sus rutas', async () => {
    void TestBed.inject(FavoritosHttpAdapter).identificadores();
    http.expectOne(`${BASE}/api/me/favorites/ids`).flush(['a']);

    void TestBed.inject(FavoritosHttpAdapter).anade('p1');
    http.expectOne(`${BASE}/api/me/favorites/p1`).flush({});

    void TestBed.inject(FavoritosHttpAdapter).quita('p1');
    http.expectOne(`${BASE}/api/me/favorites/p1`).flush({});

    void TestBed.inject(HistorialHttpAdapter).anota('p1');
    http.expectOne(`${BASE}/api/me/product-views/p1`).flush({});

    void TestBed.inject(HistorialHttpAdapter).lista(0, 24);
    http.expectOne((r) => r.url === `${BASE}/api/me/product-views`).flush({
      items: [],
      page: 0,
      size: 24,
      totalElements: 0,
      totalPages: 0,
    });
  });

  it('las reseñas llegan traducidas al dominio', async () => {
    const promesa = TestBed.inject(ResenasHttpAdapter).lista('p1', 0, 50);
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/p1/reviews`).flush({
      items: [{ id: 'r1', rating: 5, authorName: 'Ana', source: 'SUPPLIER', language: 'es' }],
      totalElements: 1,
      averageRating: 5,
      distribution: { '5': 1 },
    });
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.items[0].autor).toBe('Ana');
    expect(resultado.ok && resultado.valor.items[0].origen).toBe('SUPPLIER');
  });

  /** Sin porcentaje no hay nada que anunciar: el cartel diría «hasta −undefined %». */
  it('las promociones sin porcentaje no se anuncian', async () => {
    const promesa = TestBed.inject(PromocionesHttpAdapter).vivas();
    http.expectOne((r) => r.url === `${BASE}/api/catalog/promotions/live`).flush([
      { id: '1', name: 'Sin porcentaje' },
      { id: '2', name: 'Rebajas', percentOff: 30, products: [] },
    ]);
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.map((p) => p.id)).toEqual(['2']);
  });

  it('la analítica renombra los campos del backend', async () => {
    const promesa = TestBed.inject(AnaliticaHttpAdapter).estimacionDeMargen('p1', 'ES', 1);
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/p1/margin-estimate`).flush({
      cost: 3,
      suggestedRetail: 10,
      shipping: 1,
      commission: 0.5,
      netProfit: 5.5,
      marginPct: 55,
      currency: 'EUR',
    });
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.beneficio).toBe(5.5);
    expect(resultado.ok && resultado.valor.divisa).toBe('EUR');
  });
});

describe('EdicionDeFichaHttpAdapter', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBase: BASE, produccion: false } },
        EdicionDeFichaHttpAdapter,
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Mandar los tres pisaría las bolsas de subsidio que no se estaban editando. */
  /**
   * Se manda SOLO el que se toca. Enviar los tres pisaría las bolsas que nadie estaba editando, y esas
   * dos bolsas son estancas por diseño: una cubre el envío y la otra el arancel.
   *
   * <p>El idioma viaja en la dirección porque la respuesta es la FICHA recalculada, con sus textos: sin
   * él volvería en el idioma por defecto y el título cambiaría solo al guardar un importe.
   */
  it('guarda SOLO el importe que se toca', async () => {
    void TestBed.inject(EdicionDeFichaHttpAdapter).guardaImporte('p1', 'dutyUserEur', 12.5);
    const peticion = http.expectOne((r) => r.url.startsWith(`${BASE}/api/admin/catalog/products/p1`));
    expect(peticion.request.body).toEqual({ dutyUserEur: 12.5 });
    peticion.flush({ id: 'p1', slug: 'p1', title: 'Gorro' });
  });

  /** Volver a heredar el global es un booleano propio, no un valor: el nulo no se puede mandar. */
  it('volver a heredar un servicio de almacén manda su indicador', () => {
    void TestBed.inject(EdicionDeFichaHttpAdapter).heredaServicioDeAlmacen('p1', 'etiquetado');
    const a = http.expectOne((r) => r.url.startsWith(`${BASE}/api/admin/catalog/products/p1`));
    expect(a.request.body).toEqual({ heredaEtiquetado: true });
    a.flush({ id: 'p1', slug: 'p1', title: 'Gorro' });

    void TestBed.inject(EdicionDeFichaHttpAdapter).heredaServicioDeAlmacen('p1', 'reempaquetado');
    const b = http.expectOne((r) => r.url.startsWith(`${BASE}/api/admin/catalog/products/p1`));
    expect(b.request.body).toEqual({ heredaReempaquetado: true });
    b.flush({ id: 'p1', slug: 'p1', title: 'Gorro' });
  });

  /**
   * Los tres de una vez, en UNA petición. Es lo que evita tres viajes cuando se ajustan juntos, y lo
   * que permite que la pantalla pinte el resultado sin volver a pedir la ficha entera.
   */
  it('admite varios importes en una sola petición', async () => {
    void TestBed.inject(EdicionDeFichaHttpAdapter).guardaImportesEnYuanes('p1', {
      surchargePct: 8.98,
      shippingUserCny: 3.08,
    });

    const peticion = http.expectOne((r) => r.url.startsWith(`${BASE}/api/admin/catalog/products/p1`));
    expect(peticion.request.body).toEqual({ surchargePct: 8.98, shippingUserCny: 3.08 });
    peticion.flush({ id: 'p1', slug: 'p1', title: 'Gorro' });
  });
});
