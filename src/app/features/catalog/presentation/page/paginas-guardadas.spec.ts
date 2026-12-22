import { inject } from '@angular/core';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import { APP_CONFIG } from '@core/config/app-config';
import { exito, fallo } from '@shared/result/result';
import { creaError } from '@shared/error/app-error';
import { RECUPERADOR_DE_SESION } from '@core/auth/recuperador-de-sesion.port';
import { SesionActual } from '@core/auth/sesion-actual';
import { CATALOGO_PORT, PORTADA_PORT, TAXONOMIA_PORT } from '../../domain/port/catalogo.port';
import { CESTA_PORT } from '../../domain/port/cesta.port';
import { FAVORITOS_PORT } from '../../domain/port/favoritos.port';
import { HISTORIAL_PORT } from '../../domain/port/historial.port';
import { PROMOCIONES_PORT } from '../../domain/port/promociones.port';
import { CIFRAS_DEL_SITIO_PORT } from '../../domain/port/cifras-del-sitio.port';
import { PaginaDeProductos } from '../../domain/model/producto';
import { FavoritosPage } from './favoritos.page';
import { HistorialPage } from './historial.page';
import { ALTA_EN_EL_BOLETIN_PORT } from '../../domain/port/alta-en-el-boletin.port';
import { PAISES_DE_ENVIO_PORT } from '../../domain/port/paises-de-envio.port';
import { PortadaPage } from './portada.page';
import { APLICACION_DEL_CATALOGO } from '../../catalog.providers';
import { ANADIR_AL_CARRITO_PORT } from '@features/cart/domain/port/carrito-compartido.port';

/**
 * La cesta es de OTRO contexto: aquí solo se conoce su puerto público, que es por donde el catálogo mete
 * lo que se añade. Antes escribía por su cuenta contra el backend y la cesta de la aplicación —la que
 * cuenta la insignia y pinta el carrito— no se enteraba; el doble mantiene esa frontera visible.
 */
const CESTA_DE_OTRO_CONTEXTO = {
  provide: ANADIR_AL_CARRITO_PORT,
  useValue: {
    unidades: () => 0,
    anade: async () => ({ estado: 'anadido', sugiereAhorroDeEnvio: false }),
    abreElCajon: () => undefined,
  },
};

function pagina(cuantos: number, totalDePaginas = 1): PaginaDeProductos {
  return {
    items: Array.from({ length: cuantos }, (_, i) => ({
      id: `p${i}`,
      slug: `p${i}`,
      titulo: `Producto ${i}`,
      ventasMensuales: 0,
      estado: 'ACTIVE',
      precio: { formateado: '9,90 €' },
      arancel: { centimosExtra: null, cubierto: false },
      etiquetas: [],
    })),
    pagina: 0,
    tamano: 24,
    total: cuantos,
    totalDePaginas,
  };
}

const SESION_RESUELTA = {
  provide: RECUPERADOR_DE_SESION,
  useValue: { asegura: async () => undefined },
};

/** Las tarjetas de la cuadrícula hablan con tres puertos: sin sus dobles, no llegan a montarse. */
const PUERTOS_DE_LA_TARJETA = [
  provideRouter([]),
  SESION_RESUELTA,
  { provide: CATALOGO_PORT, useValue: { ficha: vi.fn() } },
  { provide: CESTA_PORT, useValue: { anade: vi.fn(), productosQueLleva: vi.fn() } },
  { provide: FAVORITOS_PORT, useValue: { identificadores: async () => exito([]) } },
];

describe('FavoritosPage', () => {
  it('enseña los productos marcados', async () => {
    const vista = await render(FavoritosPage, {
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        ...PUERTOS_DE_LA_TARJETA,
        {
          provide: FAVORITOS_PORT,
          useValue: { lista: async () => exito(pagina(2)), identificadores: async () => exito([]) },
        },
      ],
    });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    expect(screen.getByText('Producto 0')).toBeInTheDocument();
  });

  /** Una lista vacía tiene que invitar al catálogo, no dejar a nadie en un callejón. */
  it('sin favoritos ofrece ir al catálogo', async () => {
    const vista = await render(FavoritosPage, {
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        ...PUERTOS_DE_LA_TARJETA,
        {
          provide: FAVORITOS_PORT,
          useValue: { lista: async () => exito(pagina(0)), identificadores: async () => exito([]) },
        },
      ],
    });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    expect(vista.container.querySelector('a[href="/catalog"]')).not.toBeNull();
  });

  /**
   * EL FALLO QUE ARREGLÓ ESTA PRUEBA. Esta pantalla no traía los identificadores de favoritos, y el caso
   * de uso decide entre marcar y desmarcar mirando ese conjunto. Con el conjunto vacío, en «Mis
   * favoritos» —donde por definición TODO está marcado— los corazones salían apagados y pulsarlos volvía
   * a AÑADIR lo que ya estaba: desde aquí no había forma de sacar nada de la lista.
   */
  it('enciende los corazones y desde aquí se DESMARCA, no se vuelve a añadir', async () => {
    const quita = vi.fn().mockResolvedValue(exito(undefined));
    const anade = vi.fn().mockResolvedValue(exito(undefined));
    const identificadores = vi.fn().mockResolvedValue(exito(['p0']));
    const vista = await render(FavoritosPage, {
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        provideRouter([]),
        {
          /* La sesión la publica el NÚCLEO al resolverla, y solo entonces se piden los favoritos: el
           * ORDEN es justo lo que decide si al montar la pantalla hay a quién pedirle la lista.
           *
           * El almacén se toma con `inject` en la fábrica —no con `TestBed.inject` dentro del callback—
           * porque las pruebas comparten hilo: para cuando corre el callback, el banco global puede ser
           * ya el de otro fichero y la sesión se publicaría en un sitio que esta pantalla no mira. */
          provide: RECUPERADOR_DE_SESION,
          useFactory: () => {
            const sesion = inject(SesionActual);
            return {
              asegura: async () =>
                sesion.publica({ id: 'u1', rol: 'USER', nombreVisible: 'Ana', pais: 'ES' }),
            };
          },
        },
        { provide: CATALOGO_PORT, useValue: { ficha: vi.fn() } },
        { provide: CESTA_PORT, useValue: { productosQueLleva: vi.fn() } },
        {
          provide: FAVORITOS_PORT,
          useValue: { lista: async () => exito(pagina(1)), identificadores, anade, quita },
        },
      ],
    });

    // Lo que faltaba y provocaba el defecto: esta pantalla nunca pedía los identificadores, y el caso
    // de uso decide entre marcar y desmarcar mirando ese conjunto.
    await vi.waitFor(() => expect(identificadores).toHaveBeenCalled(), { timeout: 15_000 });

    // Y con ellos, el corazón sale ENCENDIDO sobre un producto que por definición está marcado.
    const corazon = await vi.waitFor(
      () => {
        vista.fixture.detectChanges();
        const boton = vista.container.querySelector<HTMLElement>('button:has(.text-red-500)');
        expect(boton).not.toBeNull();
        return boton!;
      },
      { timeout: 15_000, interval: 50 },
    );

    corazon.click();
    await vi.waitFor(() => expect(quita).toHaveBeenCalledWith('p0'), { timeout: 15_000 });
    expect(anade).not.toHaveBeenCalled();
  }, 40_000);

  it('un fallo del servidor no deja la pantalla rota', async () => {
    const vista = await render(FavoritosPage, {
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        ...PUERTOS_DE_LA_TARJETA,
        {
          provide: FAVORITOS_PORT,
          useValue: {
            lista: async () => fallo(creaError('sin-conexion')),
            identificadores: async () => exito([]),
          },
        },
      ],
    });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    expect(vista.container.textContent?.trim().length).toBeGreaterThan(0);
  });
});

describe('HistorialPage', () => {
  it('enseña lo visitado y recuerda la retención del dato', async () => {
    const vista = await render(HistorialPage, {
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        ...PUERTOS_DE_LA_TARJETA,
        {
          provide: HISTORIAL_PORT,
          useValue: { lista: async () => exito(pagina(1)), anota: vi.fn() },
        },
      ],
    });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    expect(screen.getByText('Producto 0')).toBeInTheDocument();
    // La promesa de retención se repite donde se está mirando el dato, no solo en el documento legal.
    expect(vista.container.querySelectorAll('p').length).toBeGreaterThan(1);
  });

  it('con varias páginas ofrece pasar de una a otra', async () => {
    const vista = await render(HistorialPage, {
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        ...PUERTOS_DE_LA_TARJETA,
        {
          provide: HISTORIAL_PORT,
          useValue: { lista: async () => exito(pagina(24, 3)), anota: vi.fn() },
        },
      ],
    });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    expect(vista.container.querySelector('nav')).not.toBeNull();
  });
});

describe('PortadaPage', () => {
  async function monta(haySesion: boolean, hayApp = true) {
    const vista = await render(PortadaPage, {
      // Los bloques van diferidos «on viewport» y aquí nadie se desplaza: se pintan a mano.
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        {
          provide: APP_CONFIG,
          useValue: {
            apiBase: '',
            urlPublica: 'https://nx036.com',
            appAndroid: { visible: hayApp, url: 'https://play.example/app', qr: '/app/qr.svg' },
          },
        },
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        provideRouter([]),
        SESION_RESUELTA,
        {
          provide: PORTADA_PORT,
          useValue: {
            secciones: async () =>
              exito({ secciones: [], categoriasDestacadas: [], totalDeProductos: 1234 }),
          },
        },
        {
          provide: TAXONOMIA_PORT,
          useValue: {
            categoriasRaiz: async () => exito([]),
            arbolDeCategorias: vi.fn(),
            proveedores: vi.fn(),
            paisesConStock: vi.fn(),
          },
        },
        { provide: PROMOCIONES_PORT, useValue: { vivas: async () => exito([]) } },
        {
          // Las cifras del sitio: idiomas, divisas y almacenes. El adaptador de verdad nunca falla
          // —cae a valores de respaldo—, así que el doble tampoco tiene un camino de error.
          provide: CIFRAS_DEL_SITIO_PORT,
          useValue: { consulta: async () => exito({ idiomas: 8, divisas: 25, almacenes: 2 }) },
        },
        { provide: CATALOGO_PORT, useValue: { ficha: vi.fn() } },
        { provide: CESTA_PORT, useValue: { anade: vi.fn(), productosQueLleva: vi.fn() } },
        { provide: ALTA_EN_EL_BOLETIN_PORT, useValue: { suscribe: vi.fn() } },
        { provide: PAISES_DE_ENVIO_PORT, useValue: { lista: async () => exito([]) } },
        { provide: FAVORITOS_PORT, useValue: { identificadores: async () => exito([]) } },
      ],
    });
    if (haySesion) {
      const { SesionActual } = await import('@core/auth/sesion-actual');
      vista.fixture.debugElement.injector
        .get(SesionActual)
        .publica({ id: 'u1', rol: 'USER', nombreVisible: 'Ana', pais: 'ES' });
    }
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    return vista;
  }

  /* Tras las hileras de producto y antes del boletín: quien entra desde el móvil llega a comprar. */
  async function montaEntera(hayApp: boolean) {
    const vista = await monta(false, hayApp);
    for (const bloque of await vista.fixture.getDeferBlocks()) {
      await bloque.render(DeferBlockState.Complete);
    }
    return vista;
  }

  /* Tras las hileras de producto y antes del boletín: quien entra desde el móvil llega a comprar. */
  it('presenta la app tras los productos y antes del boletín', async () => {
    const vista = await montaEntera(true);
    const app = vista.container.querySelector('nx-seccion-app')!;
    const hileras = vista.container.querySelector('nx-secciones-portada')!;
    const boletin = vista.container.querySelector('nx-seccion-boletin')!;
    const siguiente = Node.DOCUMENT_POSITION_FOLLOWING;

    expect(hileras.compareDocumentPosition(app) & siguiente).toBeTruthy();
    expect(app.compareDocumentPosition(boletin) & siguiente).toBeTruthy();
    // Se ve también en el móvil: su envoltorio no lo esconde, como sí pasa con el boletín.
    expect(app.parentElement).not.toHaveClass('hidden');
  });

  it('con la app apagada en la configuración no se pinta nada de ella', async () => {
    const vista = await montaEntera(false);

    expect(vista.container.querySelector('nx-seccion-boletin')).not.toBeNull();
    expect(vista.container.querySelector('nx-seccion-app')).toBeNull();
    expect(vista.container.innerHTML).not.toContain('play.example');
  });

  it('enseña el número REAL de productos del catálogo', async () => {
    const vista = await monta(false);
    expect(vista.container.textContent).toContain((1234).toLocaleString());
  });

  it('sin sesión invita a registrarse', async () => {
    const vista = await monta(false);
    expect(vista.container.querySelector('a[href="/register"]')).not.toBeNull();
  });

  /** Con sesión, invitar a registrarse no tiene sentido: se lleva al catálogo. */
  it('con sesión lleva al catálogo', async () => {
    const vista = await monta(true);
    expect(vista.container.querySelector('a[href="/catalog"]')).not.toBeNull();
  });

  /**
   * Las etiquetas para compartir de la PORTADA.
   *
   * <p>Es la página que más se enlaza y la que salía peor: el HTML prerenderizado llevaba
   * `<title>NX036</title>` a secas y ninguna descripción, así que compartir la dirección de la tienda
   * en cualquier mensajería enseñaba el nombre pelado. Las fichas sí las escribían desde el primer
   * día; la portada y las páginas legales se quedaron fuera.
   */
  it('la portada escribe su propio título y descripción', async () => {
    await monta(false);

    const titulo = TestBed.inject(Title).getTitle();
    expect(titulo, 'sigue saliendo el título genérico del sitio').not.toBe('NX036');
    expect(titulo).toContain('NX036');

    const descripcion = document.head
      .querySelector('meta[name="description"]')
      ?.getAttribute('content');
    expect(descripcion?.length ?? 0).toBeGreaterThan(20);
  });

  /** La portada es la raíz del sitio y se anuncia como tal, no como un documento suelto. */
  it('se anuncia como sitio web y su canónica es la raíz', async () => {
    await monta(false);

    expect(document.head.querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe(
      'website',
    );
    const canonica = document.head.querySelector('link[rel="canonical"]')?.getAttribute('href');
    expect(canonica).toMatch(/\/$/);
  });

  /**
   * Las cifras son REALES y suben o bajan solas: los números escritos a mano contradecían lo que
   * enseñaba el panel.
   */
  it('sin datos todavía, las cifras se enseñan como pendientes', async () => {
    const vista = await render(PortadaPage, {
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        provideRouter([]),
        SESION_RESUELTA,
        {
          provide: PORTADA_PORT,
          useValue: { secciones: async () => fallo(creaError('sin-conexion')) },
        },
        {
          provide: TAXONOMIA_PORT,
          useValue: {
            categoriasRaiz: async () => fallo(creaError('sin-conexion')),
            arbolDeCategorias: vi.fn(),
            proveedores: vi.fn(),
            paisesConStock: vi.fn(),
          },
        },
        { provide: PROMOCIONES_PORT, useValue: { vivas: async () => exito([]) } },
        {
          // Aquí NO llegan datos, que es lo que la prueba certifica: las cifras se enseñan pendientes.
          provide: CIFRAS_DEL_SITIO_PORT,
          useValue: { consulta: async () => fallo(creaError('sin-conexion')) },
        },
        { provide: CATALOGO_PORT, useValue: { ficha: vi.fn() } },
        { provide: CESTA_PORT, useValue: { anade: vi.fn(), productosQueLleva: vi.fn() } },
        { provide: FAVORITOS_PORT, useValue: { identificadores: async () => exito([]) } },
      ],
    });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    expect(vista.container.textContent).toContain('…');
  });
});
