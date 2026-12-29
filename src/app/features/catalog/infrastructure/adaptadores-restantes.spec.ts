import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { APP_CONFIG } from '@core/config/app-config';
import { CatalogoHttpAdapter } from './catalogo-http.adapter';
import { EdicionDeFichaHttpAdapter } from './edicion-de-ficha-http.adapter';
import { GuiaDeBienvenidaHttpAdapter } from './guia-de-bienvenida-http.adapter';
import { AnaliticaHttpAdapter } from './analitica-http.adapter';
import { ResenasHttpAdapter } from './resenas-http.adapter';
import { ModeracionDeResenasHttpAdapter } from './moderacion-de-resenas-http.adapter';
import { FavoritosHttpAdapter } from './favoritos-http.adapter';
import { PaisesDeEnvioHttpAdapter } from './paises-de-envio-http.adapter';
import { AltaEnElBoletinHttpAdapter } from './alta-en-el-boletin-http.adapter';

const BASE = 'http://api.test';

describe('el resto de los adaptadores', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBase: BASE, produccion: false } },
        CatalogoHttpAdapter,
        EdicionDeFichaHttpAdapter,
        GuiaDeBienvenidaHttpAdapter,
        AnaliticaHttpAdapter,
        ResenasHttpAdapter,
        ModeracionDeResenasHttpAdapter,
        FavoritosHttpAdapter,
        PaisesDeEnvioHttpAdapter,
        AltaEnElBoletinHttpAdapter,
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('los relacionados llegan traducidos al dominio', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).relacionados('p1', 4);
    const peticion = http.expectOne((r) => r.url === `${BASE}/api/catalog/products/p1/related`);
    expect(peticion.request.params.get('limit')).toBe('4');
    peticion.flush([{ id: 'r1', slug: 'otro', title: 'Otro', displayFormatted: '5,00 €' }]);
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor[0].titulo).toBe('Otro');
  });

  it('las categorías conservan su jerarquía y su recuento', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).arbolDeCategorias();
    http.expectOne((r) => r.url === `${BASE}/api/catalog/categories/tree`).flush([
      {
        id: 'c1',
        slug: 'moda',
        name: 'Moda',
        directProductCount: 0,
        children: [{ id: 'c2', slug: 'gorros', name: 'Gorros', directProductCount: 7 }],
      },
    ]);
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor[0].hijas[0].cuantosProductos).toBe(7);
  });

  it('las categorías raíz y los proveedores tienen su propia llamada', async () => {
    void TestBed.inject(CatalogoHttpAdapter).categoriasRaiz();
    http.expectOne((r) => r.url === `${BASE}/api/catalog/categories`).flush([]);

    void TestBed.inject(CatalogoHttpAdapter).proveedores();
    http.expectOne(`${BASE}/api/catalog/suppliers`).flush([
      { id: 's1', slug: 'p', name: 'Proveedor', country: 'CN' },
    ]);
  });

  it('la portada trae sus hileras y su total', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).secciones(6);
    const peticion = http.expectOne((r) => r.url === `${BASE}/api/catalog/home/sections`);
    expect(peticion.request.params.get('perSection')).toBe('6');
    peticion.flush({
      sections: [{ code: 'trending', title: 'Tendencia', items: [{ id: 'p1', slug: 'a', title: 'A' }] }],
      hotCategories: [{ id: 'c1', slug: 'gorros', name: 'Gorros' }],
      totalProducts: 42,
    });
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.totalDeProductos).toBe(42);
    expect(resultado.ok && resultado.valor.secciones[0].items[0].titulo).toBe('A');
  });

  /** La ficha completa: variantes, ejes, tramos, cumplimiento y el desglose que solo ve el admin. */
  it('traduce la ficha entera, incluido el desglose de administración', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).ficha('gorro');
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/gorro`).flush({
      id: 'p1',
      slug: 'gorro',
      title: 'Gorro',
      source: '1688',
      externalId: 'EXT',
      moq: 6,
      reviewCount: 3,
      baseFormatted: '8,00 €',
      surchargePct: 7,
      surchargeFormatted: '1,00 €',
      compliance: {
        manufacturerName: 'Fábrica',
        safetyWarnings: ['Aviso'],
        responsiblePerson: {
          name: 'Rep',
          addressLine: 'Calle',
          city: 'Madrid',
          country: 'ES',
          email: 'a@b.c',
          roleLabel: 'Importador',
        },
      },
      specifications: [{ key: 'material', value: 'Lana', position: 1 }],
      variants: [
        {
          id: 'v1',
          stock: 3,
          options: { Talla: 'S' },
          active: true,
          weightGrams: 250,
          lengthMm: 100,
        },
      ],
      variantOptions: [
        {
          id: 'o1',
          nameZh: '尺码',
          name: 'Talla',
          position: 0,
          values: [{ id: 'v', valueZh: 'S', position: 0 }],
        },
      ],
      priceTiers: [{ minQty: 10, unitPrice: 8, currency: 'EUR', surchargePct: 0.8 }],
    });
    const resultado = await promesa;
    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      const ficha = resultado.valor;
      expect(ficha.moq).toBe(6);
      expect(ficha.desglose?.recargoPct).toBe(7);
      expect(ficha.cumplimiento?.operadorEuropeo?.papel).toBe('Importador');
      expect(ficha.variantes[0].pesoGramos).toBe(250);
      expect(ficha.ejesDeVariante[0].nombre).toBe('Talla');
      expect(ficha.tramosDePrecio[0].cantidadMinima).toBe(10);
      // El recargo propio del tramo (23-sep-2026). El backend lo envía sólo a quien administra,
      // y aquí se descartaba en el mapeo: llegaba y se perdía, así que el panel no podía
      // enseñarlo ni corregirlo por mucho que el endpoint existiera.
      expect(ficha.tramosDePrecio[0].recargoPct).toBe(0.8);
      expect(ficha.especificaciones[0].clave).toBe('material');
    }
  });

  it('las especificaciones en español no se reintentan', async () => {
    const promesa = TestBed.inject(CatalogoHttpAdapter).especificaciones('p1', 'es');
    http.expectOne((r) => r.params.get('lang') === 'es').flush([]);
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor).toEqual([]);
  });

  it('el editor pega a cada endpoint de administración', async () => {
    const editor = TestBed.inject(EdicionDeFichaHttpAdapter);

    void editor.marcaVerificado('p1', true);
    http.expectOne((r) => r.url.startsWith(`${BASE}/api/admin/catalog/products/p1`)).flush({});

    void editor.guardaPaises('p1', ['ES', 'CN']);
    const paises = http.expectOne((r) => r.url.includes('/admin/catalog/products/p1'));
    // Solo viajan los países: cualquier otra clave pisaría un dato que nadie tocaba.
    expect(paises.request.body).toEqual({ stockCountries: ['ES', 'CN'] });
    paises.flush({});

    void editor.guardaPedidoMinimo('p1', 3);
    const minimo = http.expectOne((r) => r.url.includes('/admin/catalog/products/p1'));
    expect(minimo.request.body).toEqual({ moq: 3 });
    minimo.flush({});

    void editor.guardaMedidas('p1', {
      paquete: { largoMm: 320, anchoMm: 240, altoMm: 50 },
      variantes: [{ id: 'v1', pesoGramos: 395, largoMm: 300, anchoMm: null, altoMm: null }],
    });
    const medidas = http.expectOne((r) => r.url.includes('/admin/catalog/products/p1/medidas'));
    expect(medidas.request.body).toEqual({
      paquete: { lengthMm: 320, widthMm: 240, heightMm: 50 },
      variantes: [{ id: 'v1', weightGrams: 395, lengthMm: 300, widthMm: null, heightMm: null }],
    });
    medidas.flush({});

    const paquete = editor.leeMedidasDelPaquete('p1');
    http.expectOne(`${BASE}/api/admin/catalog/products/p1/medidas`).flush({ lengthMm: 320, widthMm: 240 });
    expect(await paquete).toMatchObject({ ok: true, valor: { largoMm: 320, anchoMm: 240, altoMm: null } });

    void editor.guardaUrlDeOrigen('p1', 'https://detail.1688.com/offer/1.html');
    http.expectOne((r) => r.url.includes('/source-url')).flush({});

    void editor.borraImagen('i1');
    http.expectOne(`${BASE}/api/admin/catalog/products/images/i1`).flush({});

    void editor.anadeImagen('p1', 'foto.jpg');
    http.expectOne(`${BASE}/api/admin/catalog/products/p1/images`).flush({});

    void editor.reordenaImagenes('p1', ['b', 'a']);
    const orden = http.expectOne(`${BASE}/api/admin/catalog/products/p1/images/order`);
    expect(orden.request.body).toEqual({ imageIds: ['b', 'a'] });
    orden.flush({});

    void editor.borraValorDeVariante('vv1');
    http.expectOne(`${BASE}/api/admin/catalog/variant-values/vv1`).flush({});

    void editor.borraVideo('p1');
    http.expectOne(`${BASE}/api/admin/catalog/products/p1/video`).flush({});

    void editor.borraProducto('p1');
    http.expectOne(`${BASE}/api/admin/catalog/products/p1`).flush({});
  });

  it('la guía trae sus ejemplos y su simulación', async () => {
    const guia = TestBed.inject(GuiaDeBienvenidaHttpAdapter);

    const ejemplos = guia.ejemplos();
    http.expectOne((r) => r.url === `${BASE}/api/catalog/welcome/examples`).flush({
      examples: [
        { id: 'e1', slug: 'e1', title: 'Gorro', imageUrl: null, priceFormatted: '9,90 €', weightGrams: 200 },
      ],
      perArticleDutyFormatted: '3,00 €',
      orderLimitFormatted: '150,00 €',
    });
    const conEjemplos = await ejemplos;
    expect(conEjemplos.ok && conEjemplos.valor.ejemplos[0].titulo).toBe('Gorro');

    const simulacion = guia.simula([{ productId: 'e1', quantity: 2 }]);
    http.expectOne(`${BASE}/api/catalog/welcome/simulate`).flush({
      subtotalFormatted: '19,80 €',
      dutyFormatted: '3,00 €',
      dutyLines: 1,
      shippingFormatted: '5,00 €',
      shippingSubsidyFormatted: '2,00 €',
      shippingNetFormatted: '3,00 €',
      customsSubsidyFormatted: '',
      customsNetFormatted: '3,00 €',
      saleTax: { mode: 'INCLUDED', rateBps: 0 },
      totalFormatted: '29,80 €',
      weightGrams: 400,
      overLimit: false,
      orderLimitFormatted: '150,00 €',
    });
    const simulada = await simulacion;
    expect(simulada.ok && simulada.valor.partidas).toBe(1);
    expect(simulada.ok && simulada.valor.iva.modo).toBe('incluido');
  });

  it('el histórico de precios pide los días que se le dicen', async () => {
    const promesa = TestBed.inject(AnaliticaHttpAdapter).historicoDePrecios('p1', 30);
    const peticion = http.expectOne((r) => r.url === `${BASE}/api/catalog/products/p1/price-history`);
    expect(peticion.request.params.get('days')).toBe('30');
    peticion.flush([{ date: '2026-09-01', price: 10, stock: 3 }]);
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor[0].existencias).toBe(3);
  });

  it('publicar una reseña manda solo lo que se ha escrito', async () => {
    void TestBed.inject(ResenasHttpAdapter).publica('p1', {
      valoracion: 5,
      titulo: '',
      cuerpo: 'Bien',
      idioma: 'es',
      autor: '',
    });
    const peticion = http.expectOne(`${BASE}/api/catalog/products/p1/reviews`);
    expect(peticion.request.body).toEqual({
      rating: 5,
      title: undefined,
      body: 'Bien',
      language: 'es',
      authorName: undefined,
    });
    peticion.flush({ id: 'r1', rating: 5 });
  });

  it('la lista de favoritos pide su página', async () => {
    void TestBed.inject(FavoritosHttpAdapter).lista(1, 24);
    const peticion = http.expectOne((r) => r.url === `${BASE}/api/me/favorites`);
    expect(peticion.request.params.get('page')).toBe('1');
    peticion.flush({ items: [], page: 1, size: 24, totalElements: 0, totalPages: 0 });
  });

  /* ── El cierre de la portada ─────────────────────────────────────────────────────────────── */

  it('los países de envío llegan con su código en mayúsculas', async () => {
    const promesa = TestBed.inject(PaisesDeEnvioHttpAdapter).lista();
    http.expectOne((r) => r.url === `${BASE}/api/shipping/countries`).flush([
      { countryCode: 'es', countryName: 'España' },
      { countryCode: 'DE', countryName: 'Alemania' },
    ]);
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor).toEqual([
      { codigo: 'ES', nombre: 'España' },
      { codigo: 'DE', nombre: 'Alemania' },
    ]);
  });

  /** Un país sin nombre saldría en la cinta como una píldora vacía, y eso se lee como una avería. */
  it('las filas sin código o sin nombre se descartan', async () => {
    const promesa = TestBed.inject(PaisesDeEnvioHttpAdapter).lista();
    http.expectOne((r) => r.url === `${BASE}/api/shipping/countries`).flush([
      { countryCode: 'ES', countryName: 'España' },
      { countryCode: 'FR' },
      { countryName: 'Italia' },
    ]);
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor).toHaveLength(1);
  });

  /** Si el backend contesta cualquier otra cosa, sale lista vacía y la sección no se pinta. */
  it('una respuesta que no es lista no revienta la portada', async () => {
    const promesa = TestBed.inject(PaisesDeEnvioHttpAdapter).lista();
    http.expectOne((r) => r.url === `${BASE}/api/shipping/countries`).flush(null);
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor).toEqual([]);
  });

  it('sin red, los países se devuelven como fallo del dominio', async () => {
    const promesa = TestBed.inject(PaisesDeEnvioHttpAdapter).lista();
    http
      .expectOne((r) => r.url === `${BASE}/api/shipping/countries`)
      .error(new ProgressEvent('error'));
    const resultado = await promesa;

    expect(resultado.ok).toBe(false);
  });

  it('el alta en el boletín manda el correo y distingue a quien ya estaba', async () => {
    const promesa = TestBed.inject(AltaEnElBoletinHttpAdapter).suscribe('alguien@nx036.test');
    const peticion = http.expectOne((r) => r.url === `${BASE}/api/newsletter/subscribe`);
    expect(peticion.request.body).toEqual({ email: 'alguien@nx036.test' });
    peticion.flush({ status: 'OK', alreadySubscribed: true });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor.yaEstaba).toBe(true);
  });

  it('un alta nueva no se anuncia como repetida', async () => {
    const promesa = TestBed.inject(AltaEnElBoletinHttpAdapter).suscribe('otro@nx036.test');
    http
      .expectOne((r) => r.url === `${BASE}/api/newsletter/subscribe`)
      .flush({ status: 'OK', alreadySubscribed: false });
    const resultado = await promesa;

    expect(resultado.ok && resultado.valor.yaEstaba).toBe(false);
  });

  it('una reseña con fotos viaja en multipart: parte review en JSON y una parte images por foto', async () => {
    const fotos = [
      new File([new Uint8Array(3)], 'a.jpg', { type: 'image/jpeg' }),
      new File([new Uint8Array(3)], 'b.jpg', { type: 'image/jpeg' }),
    ];
    void TestBed.inject(ResenasHttpAdapter).publica('p1', {
      valoracion: 4,
      cuerpo: 'Bien',
      idioma: 'es',
      fotos,
    });
    const peticion = http.expectOne(`${BASE}/api/catalog/products/p1/reviews`);
    const cuerpo = peticion.request.body as FormData;
    expect(cuerpo).toBeInstanceOf(FormData);
    const revision = cuerpo.get('review') as Blob;
    expect(revision.type).toBe('application/json');
    expect(JSON.parse(await revision.text())).toEqual({ rating: 4, body: 'Bien', language: 'es' });
    expect(cuerpo.getAll('images')).toHaveLength(2);
    // Sin Content-Type a mano: lo pone el navegador con su límite.
    expect(peticion.request.headers.has('Content-Type')).toBe(false);
    peticion.flush({ id: 'r1' });
  });

  it('sin fotos, o con la lista vacía, sigue siendo JSON', () => {
    void TestBed.inject(ResenasHttpAdapter).publica('p1', { valoracion: 5, idioma: 'es', fotos: [] });
    const peticion = http.expectOne(`${BASE}/api/catalog/products/p1/reviews`);
    expect(peticion.request.body).not.toBeInstanceOf(FormData);
    peticion.flush({});
  });

  it('las reseñas traen sus fotos, y sin el campo se leen como vacías', async () => {
    const promesa = TestBed.inject(ResenasHttpAdapter).lista('p1', 0, 50);
    http.expectOne((r) => r.url === `${BASE}/api/catalog/products/p1/reviews`).flush({
      items: [
        { id: 'r1', rating: 5, images: [{ id: 'i1', url: 'https://x/1.jpg', width: 800, height: 600 }] },
        { id: 'r2', rating: 4 },
      ],
    });
    const resultado = await promesa;
    expect(resultado.ok && resultado.valor.items[0].fotos).toEqual([
      { id: 'i1', url: 'https://x/1.jpg', ancho: 800, alto: 600 },
    ]);
    expect(resultado.ok && resultado.valor.items[1].fotos).toEqual([]);
  });

  it('ocultar una reseña es un PATCH con approved=false', async () => {
    const promesa = TestBed.inject(ModeracionDeResenasHttpAdapter).ocultaResena('r1');
    const peticion = http.expectOne(`${BASE}/api/admin/catalog/reviews/r1`);
    expect(peticion.request.method).toBe('PATCH');
    expect(peticion.request.body).toEqual({ approved: false });
    peticion.flush({});
    expect((await promesa).ok).toBe(true);
  });

  it('quitar una foto es un DELETE de esa foto', async () => {
    const promesa = TestBed.inject(ModeracionDeResenasHttpAdapter).quitaFoto('r1', 'f1');
    const peticion = http.expectOne(`${BASE}/api/admin/catalog/reviews/r1/images/f1`);
    expect(peticion.request.method).toBe('DELETE');
    peticion.flush(null, { status: 204, statusText: 'No Content' });
    expect((await promesa).ok).toBe(true);
  });
});
