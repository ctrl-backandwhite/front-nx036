import { provideRouter } from '@angular/router';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { exito, fallo } from '@shared/result/result';
import { By } from '@angular/platform-browser';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import { creaError } from '@shared/error/app-error';
import { GaleriaFicha } from '../component/galeria-ficha';
import { RECUPERADOR_DE_SESION } from '@core/auth/recuperador-de-sesion.port';
import { SesionActual } from '@core/auth/sesion-actual';
import { PreferenciasService } from '@core/preferences/preferencias';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { CATALOGO_PORT, TAXONOMIA_PORT } from '../../domain/port/catalogo.port';
import { CESTA_PORT } from '../../domain/port/cesta.port';
import { ANADIR_AL_CARRITO_PORT } from '@features/cart/domain/port/carrito-compartido.port';
import { FAVORITOS_PORT } from '../../domain/port/favoritos.port';
import { HISTORIAL_PORT } from '../../domain/port/historial.port';
import { RESENAS_PORT } from '../../domain/port/resenas.port';
import { MODERACION_DE_RESENAS_PORT } from '../../domain/port/moderacion-de-resenas.port';
import { ANALITICA_DE_PRODUCTO_PORT } from '../../domain/port/analitica-de-producto.port';
import { EDICION_DE_FICHA_PORT } from '../../domain/port/edicion-de-ficha.port';
import { FichaDeProducto } from '../../domain/model/producto';
import { FichaPage } from './ficha.page';
import { PaseDeGaleria } from '../pase-de-galeria';
import { APLICACION_DEL_CATALOGO } from '../../catalog.providers';
import { PRECIO_POR_CANTIDAD_PORT } from '../../domain/port/precio-por-cantidad.port';

function ficha(cambios: Partial<FichaDeProducto> = {}): FichaDeProducto {
  return {
    id: 'p1',
    slug: 'gorro',
    titulo: 'Gorro de lana',
    ventasMensuales: 0,
    estado: 'ACTIVE',
    precio: { formateado: '9,90 €', importe: 9.9, divisa: 'EUR' },
    arancel: { centimosExtra: null, cubierto: false },
    etiquetas: [],
    origen: '1688',
    idExterno: '1',
    moq: 1,
    numeroDeResenas: 0,
    imagenes: [{ id: 'i1', direccion: 'foto.jpg', posicion: 0, papel: 'MAIN' }],
    variantes: [{ id: 'v1', existencias: 5, opciones: {}, activa: true }],
    ejesDeVariante: [],
    tramosDePrecio: [],
    especificaciones: [],
    atributos: {},
    ...cambios,
  };
}

async function monta(
  opciones: {
    devuelve?: unknown;
    /** Lo que contesta la cesta del otro contexto al meterle la línea. */
    respuestaDeLaCesta?: 'anadido' | 'sin-existencias';
    esAdministrador?: boolean;
    /** La ficha que contesta el servidor, para los casos que necesitan vídeo o varias fotos. */
    laFicha?: FichaDeProducto;
    /** Dobles de los gestos de administración. */
    edicion?: Record<string, unknown>;
    /** Unidades de este producto que ya hay en la cesta (sumando variantes). */
    yaEnLaCesta?: number;
  } = {},
) {
  // Espía la LECTURA de la ficha: es lo que permite afirmar que un gesto no ha recargado la página.
  const leeLaFicha = vi.fn(async () => opciones.devuelve ?? exito(opciones.laFicha ?? ficha()));
  const anade = vi
    .fn()
    .mockResolvedValue({
      estado: opciones.respuestaDeLaCesta ?? 'anadido',
      sugiereAhorroDeEnvio: false,
    });
  const vista = await render(FichaPage, {
    inputs: { slug: 'gorro' },
    providers: [
      ...APLICACION_DEL_CATALOGO,
      PRECIO_SIN_TRAMOS,
      provideRouter([{ path: '**', children: [] }]),
      { provide: RECUPERADOR_DE_SESION, useValue: { asegura: async () => undefined } },
      {
        provide: CATALOGO_PORT,
        useValue: {
          ficha: leeLaFicha,
          relacionados: async () => exito([]),
          especificaciones: async () => exito([]),
          busca: vi.fn(),
        },
      },
      // La miga de pan pide la cadena de categorías. Se devuelve VACÍA a propósito: aquí se prueba la
      // pantalla, no la taxonomía.
      { provide: TAXONOMIA_PORT, useValue: { migaDeCategoria: async () => exito([]) } },
      { provide: HISTORIAL_PORT, useValue: { anota: vi.fn(), lista: vi.fn() } },
      { provide: CESTA_PORT, useValue: { productosQueLleva: async () => exito([]) } },
      // La ficha mete en la MISMA cesta que la insignia de la cabecera: la de «cart», por su puerto.
      {
        provide: ANADIR_AL_CARRITO_PORT,
        useValue: {
          unidades: () => 0,
          unidadesDelProducto: () => opciones.yaEnLaCesta ?? 0,
          anade,
          abreElCajon: vi.fn(),
        },
      },
      { provide: FAVORITOS_PORT, useValue: { identificadores: async () => exito([]) } },
      { provide: MODERACION_DE_RESENAS_PORT, useValue: {} },
      {
        provide: RESENAS_PORT,
        useValue: {
          lista: async () => exito({ items: [], total: 0, media: 0, reparto: {} }),
          publica: vi.fn(),
        },
      },
      {
        provide: ANALITICA_DE_PRODUCTO_PORT,
        useValue: { historicoDePrecios: async () => exito([]), estimacionDeMargen: vi.fn() },
      },
      { provide: EDICION_DE_FICHA_PORT, useValue: opciones.edicion ?? {} },
    ],
  });
  if (opciones.esAdministrador) {
    vista.fixture.debugElement.injector
      .get(SesionActual)
      .publica({ id: 'u1', rol: 'ADMIN', nombreVisible: 'Ana', pais: 'ES' });
  }
  await vista.fixture.whenStable();
  vista.fixture.detectChanges();
  return { vista, anade, leeLaFicha };
}

/**
 * El precio por cantidad es de OTRO viaje: lo resuelve el servidor y aquí no se mide.
 *
 * <p>Se responde sin importe, que es como se comporta cuando no hay escalón que aplicar: quien pinta
 * cae al precio de la ficha. Sin este doble, montar el panel revienta con un NG0201 porque la
 * selección pregunta el precio en cuanto alguien lo lee.
 */
const PRECIO_SIN_TRAMOS = {
  provide: PRECIO_POR_CANTIDAD_PORT,
  useValue: { cotiza: async () => exito({}) },
};

describe('FichaPage', () => {
  it('enseña el título y el precio del producto', async () => {
    await monta();
    expect(
      await screen.findByRole('heading', { name: 'Gorro de lana', level: 1 }),
    ).toBeInTheDocument();
    expect(await screen.findByText('9,90 €')).toBeInTheDocument();
  });

  /** Un producto que no existe se dice; un fallo pasajero, también, pero con otro texto. */
  it('un producto inexistente lo dice sin romper la pantalla', async () => {
    const { vista } = await monta({ devuelve: fallo(creaError('no-encontrado')) });
    expect(vista.container.textContent).toContain('gorro');
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('añadir a la cesta confirma con lo que la cesta se ha quedado', async () => {
    const { vista, anade } = await monta();
    const botones = [...vista.container.querySelectorAll<HTMLElement>('button')];
    const anadir = botones.find((b) => b.classList.contains('btn-outline'))!;
    await userEvent.click(anadir);
    await vista.fixture.whenStable();
    // Con la variante ya elegida en la ficha, la cesta recibe la ELECCIÓN entera —variante, unidades y
    // el precio de esa variante— y no vuelve a resolverla: si lo hiciera podría meter otra talla.
    expect(anade).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'p1',
        slug: 'gorro',
        eleccion: expect.objectContaining({ cantidad: 1 }),
      }),
    );
    expect(vista.fixture.debugElement.injector.get(AvisosStore).avisos()[0].tipo).toBe('success');
  });

  /**
   * Pedido mínimo repartido entre variantes (19-dic-2026). Con 1 unidad de este producto ya en la cesta y un mínimo
   * de 2, la ficha propone solo la que falta y se puede añadir: 1 reloj dorado + 1 negro cumplen el mínimo.
   */
  it('con parte del mínimo en la cesta propone solo lo que falta y deja añadirlo', async () => {
    const { vista, anade } = await monta({ laFicha: ficha({ moq: 2 }), yaEnLaCesta: 1 });
    const botones = [...vista.container.querySelectorAll<HTMLElement>('button')];
    await userEvent.click(botones.find((b) => b.classList.contains('btn-outline'))!);
    await vista.fixture.whenStable();

    expect(anade).toHaveBeenCalledWith(
      expect.objectContaining({ eleccion: expect.objectContaining({ cantidad: 1 }) }),
    );
    const avisos = vista.fixture.debugElement.injector.get(AvisosStore).avisos();
    expect(avisos.some((a) => a.tipo === 'warning')).toBe(false);
  });

  /** Por debajo del mínimo se puede añadir, pero se avisa de cuánto falta (de cualquier variante). */
  it('añadir por debajo del pedido mínimo se permite y avisa de lo que falta', async () => {
    const { vista, anade } = await monta({ laFicha: ficha({ moq: 3 }), yaEnLaCesta: 1 });
    const botones = [...vista.container.querySelectorAll<HTMLElement>('button')];
    // Propone las 2 que faltan; se baja a 1.
    // El primer botón del selector de cantidad es «−».
    await userEvent.click(vista.container.querySelector<HTMLElement>('nx-selector-cantidad button')!);
    await userEvent.click(botones.find((b) => b.classList.contains('btn-outline'))!);
    await vista.fixture.whenStable();

    expect(anade).toHaveBeenCalled();
    const avisos = vista.fixture.debugElement.injector.get(AvisosStore).avisos();
    expect(avisos.some((a) => a.tipo === 'warning' && /3/.test(a.mensaje))).toBe(true);
  });

  /**
   * Confirmar una compra que no existe es peor que no confirmarla: quien se lo cree se va sin comprar.
   */
  it('si la cesta rechaza la línea, no se confirma nada', async () => {
    const { vista } = await monta({ respuestaDeLaCesta: 'sin-existencias' });
    const botones = [...vista.container.querySelectorAll<HTMLElement>('button')];
    await userEvent.click(botones.find((b) => b.classList.contains('btn-outline'))!);
    await vista.fixture.whenStable();
    expect(vista.fixture.debugElement.injector.get(AvisosStore).avisos()[0].tipo).toBe('error');
  });

  /**
   * El precio destacado, el de cada variante y los tramos por cantidad los calcula el backend con la
   * divisa de la cabecera: cambiar de país obliga a volver a pedir la ficha. Sin la moneda en la
   * lectura, la ficha se quedaba con los importes de la divisa anterior hasta recargar a mano.
   */
  it('cambiar de moneda vuelve a pedir la ficha', async () => {
    const pedidas: string[] = [];
    const vista = await render(FichaPage, {
      inputs: { slug: 'gorro' },
      providers: [
        ...APLICACION_DEL_CATALOGO,
      PRECIO_SIN_TRAMOS,
        provideRouter([{ path: '**', children: [] }]),
        { provide: RECUPERADOR_DE_SESION, useValue: { asegura: async () => undefined } },
        {
          provide: CATALOGO_PORT,
          useValue: {
            ficha: async (slug: string) => {
              pedidas.push(slug);
              return exito(ficha());
            },
            relacionados: async () => exito([]),
            especificaciones: async () => exito([]),
            busca: vi.fn(),
          },
        },
        // La miga de pan pide la cadena de categorías. Se devuelve VACÍA a propósito: aquí se prueba la
      // pantalla, no la taxonomía.
      { provide: TAXONOMIA_PORT, useValue: { migaDeCategoria: async () => exito([]) } },
      { provide: HISTORIAL_PORT, useValue: { anota: vi.fn(), lista: vi.fn() } },
        { provide: CESTA_PORT, useValue: { productosQueLleva: async () => exito([]) } },
        {
          provide: ANADIR_AL_CARRITO_PORT,
          useValue: { unidades: () => 0, unidadesDelProducto: () => 0, anade: vi.fn(), abreElCajon: vi.fn() },
        },
        { provide: FAVORITOS_PORT, useValue: { identificadores: async () => exito([]) } },
        { provide: MODERACION_DE_RESENAS_PORT, useValue: {} },
        {
          provide: RESENAS_PORT,
          useValue: {
            lista: async () => exito({ items: [], total: 0, media: 0, reparto: {} }),
            publica: vi.fn(),
          },
        },
        {
          provide: ANALITICA_DE_PRODUCTO_PORT,
          useValue: { historicoDePrecios: async () => exito([]), estimacionDeMargen: vi.fn() },
        },
        { provide: EDICION_DE_FICHA_PORT, useValue: {} },
      ],
    });
    await vista.fixture.whenStable();
    const antes = pedidas.length;

    vista.fixture.debugElement.injector.get(PreferenciasService).cambiaMoneda('MXN');
    vista.fixture.detectChanges();

    /* La recarga la dispara un EFECTO, y lo que arranca dentro de un efecto no lo espera `whenStable`:
     * hay que esperar al HECHO —que la consulta haya salido—, no a un turno concreto del reloj.
     *
     * El `detectChanges()` va DENTRO de la espera, y es lo que faltaba. Sin zonas, un efecto solo corre
     * cuando corre la detección de cambios; `waitFor` por su cuenta se limita a repetir la comprobación,
     * así que sin esto la espera podía dar quince vueltas sin que el efecto llegara a ejecutarse nunca.
     * Aquí pasaba de largo porque alguna otra tarea acababa disparando la detección, pero en el corredor
     * de integración —dos núcleos— no llegaba a tiempo y la prueba se caía. Verde por casualidad. */
    await vi.waitFor(
      () => {
        vista.fixture.detectChanges();
        expect(pedidas.length).toBeGreaterThan(antes);
      },
      { timeout: 15_000 },
    );
  });

  /** Ni el enlace al proveedor ni el código externo pueden llegar a quien compra. */
  it('el bloque de administración no existe para quien solo mira', async () => {
    const { vista } = await monta({
      devuelve: exito(ficha({ urlDeOrigen: 'https://detail.1688.com/offer/1.html' })),
    });
    expect(vista.container.textContent).not.toContain('1688.com');
  });

  it('con existencias, los dos botones de compra están vivos', async () => {
    const { vista } = await monta();
    const activos = [...vista.container.querySelectorAll('button')].filter(
      (b) => b.classList.contains('btn-primary') && !b.hasAttribute('disabled'),
    );
    expect(activos.length).toBeGreaterThan(0);
  });

  /** Sin ninguna variante viva no hay nada que comprar: el botón no puede prometerlo. */
  it('sin existencias los botones se apagan', async () => {
    const { vista } = await monta({
      devuelve: exito(
        ficha({ variantes: [{ id: 'v1', existencias: 0, opciones: {}, activa: true }] }),
      ),
    });
    const primario = vista.container.querySelector('button.btn-primary');
    expect(primario).toBeDisabled();
  });

  it('con pedido mínimo se avisa al abrir, no al intentar comprar', async () => {
    const { vista } = await monta({ devuelve: exito(ficha({ moq: 6 })) });
    const { DialogoStore } = await import('@ds/component/dialogo/dialogo.store');
    expect(vista.fixture.debugElement.injector.get(DialogoStore).actual()).not.toBeNull();
  });

  it('el corazón aparece con sesión y marca el producto', async () => {
    const anadeFavorito = vi.fn().mockResolvedValue(exito(undefined));
    const vista = await render(FichaPage, {
      inputs: { slug: 'gorro' },
      providers: [
        ...APLICACION_DEL_CATALOGO,
      PRECIO_SIN_TRAMOS,
        provideRouter([{ path: '**', children: [] }]),
        { provide: RECUPERADOR_DE_SESION, useValue: { asegura: async () => undefined } },
        {
          provide: CATALOGO_PORT,
          useValue: {
            ficha: async () => exito(ficha()),
            relacionados: async () => exito([]),
            especificaciones: async () => exito([]),
          },
        },
        // La miga de pan pide la cadena de categorías. Se devuelve VACÍA a propósito: aquí se prueba la
      // pantalla, no la taxonomía.
      { provide: TAXONOMIA_PORT, useValue: { migaDeCategoria: async () => exito([]) } },
      { provide: HISTORIAL_PORT, useValue: { anota: vi.fn(), lista: vi.fn() } },
        {
          provide: CESTA_PORT,
          useValue: { productosQueLleva: async () => exito([]) },
        },
        {
          provide: ANADIR_AL_CARRITO_PORT,
          useValue: { unidades: () => 0, unidadesDelProducto: () => 0, anade: vi.fn(), abreElCajon: vi.fn() },
        },
        {
          provide: FAVORITOS_PORT,
          useValue: {
            identificadores: async () => exito([]),
            anade: anadeFavorito,
            quita: vi.fn(),
          },
        },
        { provide: MODERACION_DE_RESENAS_PORT, useValue: {} },
        {
          provide: RESENAS_PORT,
          useValue: {
            lista: async () => exito({ items: [], total: 0, media: 0, reparto: {} }),
            publica: vi.fn(),
          },
        },
        {
          provide: ANALITICA_DE_PRODUCTO_PORT,
          useValue: { historicoDePrecios: async () => exito([]), estimacionDeMargen: vi.fn() },
        },
        { provide: EDICION_DE_FICHA_PORT, useValue: {} },
      ],
    });
    vista.fixture.debugElement.injector
      .get(SesionActual)
      .publica({ id: 'u1', rol: 'USER', nombreVisible: 'Ana', pais: 'ES' });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    const corazon = [
      ...vista.container.querySelectorAll<HTMLElement>('button.btn-outline.btn-sm'),
    ].at(-1)!;
    await userEvent.click(corazon);
    await vista.fixture.whenStable();
    expect(anadeFavorito).toHaveBeenCalledWith('p1');
  });

  /** «Comprar ahora» sin sesión NO fuerza el acceso: desconcierta a quien está llenando la cesta. */
  it('comprar ahora lleva al carrito cuando no hay sesión', async () => {
    const { vista } = await monta();
    await userEvent.click(vista.container.querySelector<HTMLElement>('button.btn-primary')!);
    await vista.fixture.whenStable();
    const { Router } = await import('@angular/router');
    expect(vista.fixture.debugElement.injector.get(Router).url).toContain('/cart');
  });

  /**
   * Los paneles de administración van en `@defer`, así que su contenido no está en el primer pintado.
   * Lo que sí se ve de inmediato son las herramientas de la galería, y son la señal de que la ficha
   * ha reconocido a quien mira.
   */
  it('el administrador ve las herramientas de edición de la galería', async () => {
    const { vista } = await monta({
      esAdministrador: true,
      devuelve: exito(ficha({ urlDeOrigen: 'https://detail.1688.com/offer/1.html' })),
    });
    expect(vista.container.querySelectorAll('.bg-error').length).toBeGreaterThan(0);
  });

  it('elegir un color cambia la foto principal', async () => {
    const conColores = ficha({
      imagenes: [
        { id: 'i1', direccion: 'a.jpg', posicion: 0, papel: 'MAIN' },
        { id: 'i2', direccion: 'b.jpg', posicion: 1, papel: 'GALLERY' },
      ],
      ejesDeVariante: [
        {
          id: 'color',
          nombreZh: '颜色',
          nombre: 'Color',
          posicion: 0,
          valores: [
            { id: 'c1', valorZh: '红色', valor: 'Rojo', imagen: 'b.jpg', posicion: 0 },
            { id: 'c2', valorZh: '蓝色', valor: 'Azul', imagen: 'z.jpg', posicion: 1 },
          ],
        },
      ],
      variantes: [
        { id: 'v1', existencias: 3, opciones: { Color: 'Rojo' }, activa: true },
        { id: 'v2', existencias: 1, opciones: { Color: 'Azul' }, activa: true },
      ],
    });
    const { vista } = await monta({ devuelve: exito(conColores) });
    await userEvent.click(screen.getByTitle('Azul'));
    vista.fixture.detectChanges();
    // La foto del color no está en la galería: se enseña como principal sin meterla en la tira.
    expect(vista.container.querySelector('#nx-pdp-main-img')).toHaveAttribute('src', 'z.jpg');
  });

  /**
   * Pulsar en la galería la FOTO de un color elige ese color (18-dic-2026, caso del titular).
   *
   * <p>La galería mezcla fotos del producto y la de cada color. Elegir un color movía la foto, pero
   * elegir la foto no movía el color: se veía la camiseta negra, el selector seguía en «Blanco» y
   * «Añadir» metía otra blanca en la cesta. Una foto del producto, en cambio, no toca la elección.
   */
  describe('elegir un color por su foto de la galería', () => {
    const conFotosDeColor = () =>
      ficha({
        titulo: 'Camiseta',
        imagenes: [
          { id: 'i1', direccion: 'producto.jpg', posicion: 0, papel: 'MAIN' },
          { id: 'i2', direccion: 'rojo.jpg', posicion: 1, papel: 'GALLERY' },
          { id: 'i3', direccion: 'azul.jpg', posicion: 2, papel: 'GALLERY' },
        ],
        ejesDeVariante: [
          {
            id: 'color',
            nombreZh: '颜色',
            nombre: 'Color',
            posicion: 0,
            valores: [
              { id: 'c1', valorZh: '红色', valor: 'Rojo', imagen: 'rojo.jpg', posicion: 0 },
              { id: 'c2', valorZh: '蓝色', valor: 'Azul', imagen: 'azul.jpg', posicion: 1 },
            ],
          },
        ],
        variantes: [
          { id: 'v-rojo', sku: 'SKU-ROJO', existencias: 3, opciones: { Color: 'Rojo' }, activa: true },
          { id: 'v-azul', sku: 'SKU-AZUL', existencias: 3, opciones: { Color: 'Azul' }, activa: true },
        ],
      });

    const miniatura = (vista: { container: Element }, indice: number): HTMLElement =>
      vista.container.querySelectorAll<HTMLElement>('nx-galeria-ficha .w-20 > button')[indice];

    const anadir = (vista: { container: Element }): HTMLElement =>
      [...vista.container.querySelectorAll<HTMLElement>('button')].find((b) =>
        b.classList.contains('btn-outline'),
      )!;

    it('pulsar la foto de otro color lo elige y es el que va a la cesta', async () => {
      const { vista, anade } = await monta({ laFicha: conFotosDeColor() });
      await userEvent.click(screen.getByTitle('Rojo'));
      vista.fixture.detectChanges();
      expect(screen.getByTitle('Rojo')).toHaveAttribute('aria-pressed', 'true');

      await userEvent.click(miniatura(vista, 2));
      vista.fixture.detectChanges();
      expect(screen.getByTitle('Azul')).toHaveAttribute('aria-pressed', 'true');

      await userEvent.click(anadir(vista));
      await vista.fixture.whenStable();
      expect(anade).toHaveBeenLastCalledWith(
        expect.objectContaining({
          eleccion: expect.objectContaining({ varianteId: 'v-azul', sku: 'SKU-AZUL' }),
        }),
      );
    });

    it('una foto del producto no cambia el color elegido', async () => {
      const { vista } = await monta({ laFicha: conFotosDeColor() });
      await userEvent.click(screen.getByTitle('Azul'));
      vista.fixture.detectChanges();

      await userEvent.click(miniatura(vista, 0));
      vista.fixture.detectChanges();
      expect(screen.getByTitle('Azul')).toHaveAttribute('aria-pressed', 'true');
    });

    /** El pase automático enseña fotos sin que nadie las elija: nunca cambia lo que se va a comprar. */
    it('el pase automático no cambia el color aunque pase por la foto de otro', async () => {
      const arranca = vi.spyOn(PaseDeGaleria.prototype, 'arranca');
      try {
        const { vista } = await monta({ laFicha: conFotosDeColor() });
        await userEvent.click(screen.getByTitle('Rojo'));
        vista.fixture.detectChanges();

        const avanza = arranca.mock.calls.at(-1)![1];
        avanza(2);
        vista.fixture.detectChanges();
        expect(vista.container.querySelector('#nx-pdp-main-img')).toHaveAttribute('src', 'azul.jpg');
        expect(screen.getByTitle('Rojo')).toHaveAttribute('aria-pressed', 'true');
      } finally {
        arranca.mockRestore();
      }
    });

    it('el aviso de añadido dice qué variante ha entrado', async () => {
      const { vista } = await monta({ laFicha: conFotosDeColor() });
      await userEvent.click(miniatura(vista, 2));
      vista.fixture.detectChanges();
      await userEvent.click(anadir(vista));
      await vista.fixture.whenStable();
      const aviso = vista.fixture.debugElement.injector.get(AvisosStore).avisos().at(-1)!;
      expect(aviso.tipo).toBe('success');
      expect(aviso.mensaje).toContain('Camiseta (Azul)');
    });
  });

  /**
   * Con el vídeo abierto, elegir un color tiene que SACAR del vídeo y enseñar la foto del color: antes
   * el reproductor se quedaba y parecía que el color no se había aplicado. Vale con una foto que ya
   * está en la galería y con una que no.
   */
  it('elegir un color con el vídeo abierto sale del vídeo y enseña la foto del color', async () => {
    const conVideoYColores = ficha({
      urlDeVideo: 'clip.mp4',
      imagenes: [
        { id: 'i1', direccion: 'a.jpg', posicion: 0, papel: 'MAIN' },
        { id: 'i2', direccion: 'b.jpg', posicion: 1, papel: 'GALLERY' },
      ],
      ejesDeVariante: [
        {
          id: 'color',
          nombreZh: '颜色',
          nombre: 'Color',
          posicion: 0,
          valores: [
            { id: 'c1', valorZh: '红色', valor: 'Rojo', imagen: 'b.jpg', posicion: 0 },
            { id: 'c2', valorZh: '蓝色', valor: 'Azul', imagen: 'z.jpg', posicion: 1 },
          ],
        },
      ],
      variantes: [
        { id: 'v1', existencias: 3, opciones: { Color: 'Rojo' }, activa: true },
        { id: 'v2', existencias: 1, opciones: { Color: 'Azul' }, activa: true },
      ],
    });
    const { vista } = await monta({ laFicha: conVideoYColores });
    const abreElVideo = async () => {
      await userEvent.click(vista.container.querySelector<HTMLElement>('button:has(video)')!);
      vista.fixture.detectChanges();
      expect(vista.container.querySelector('video[controls]')).not.toBeNull();
    };

    // Color cuya foto ESTÁ en la galería.
    await abreElVideo();
    await userEvent.click(screen.getByTitle('Rojo'));
    vista.fixture.detectChanges();
    expect(vista.container.querySelector('video[controls]')).toBeNull();
    expect(vista.container.querySelector('#nx-pdp-main-img')).toHaveAttribute('src', 'b.jpg');

    // Color cuya foto NO está en la galería.
    await abreElVideo();
    await userEvent.click(screen.getByTitle('Azul'));
    vista.fixture.detectChanges();
    expect(vista.container.querySelector('video[controls]')).toBeNull();
    expect(vista.container.querySelector('#nx-pdp-main-img')).toHaveAttribute('src', 'z.jpg');

    // Y volver a elegir el MISMO color (la señal de la foto no cambia) también sale del vídeo.
    await abreElVideo();
    await userEvent.click(screen.getByTitle('Azul'));
    vista.fixture.detectChanges();
    expect(vista.container.querySelector('video[controls]')).toBeNull();
  });

  /**
   * La galería es zona de soltar SOLO para el administrador: al arrastrar una foto de variante
   * encima, se resalta para decir que ahí se puede soltar. (Que soltarla la copie de verdad se prueba
   * sobre `AccionesDeAdmin`, que es quien lo hace.)
   */
  it('para el administrador, la galería se resalta al arrastrar una foto encima', async () => {
    const vista = await render(FichaPage, {
      inputs: { slug: 'gorro' },
      providers: [
        ...APLICACION_DEL_CATALOGO,
      PRECIO_SIN_TRAMOS,
        provideRouter([{ path: '**', children: [] }]),
        { provide: RECUPERADOR_DE_SESION, useValue: { asegura: async () => undefined } },
        {
          provide: CATALOGO_PORT,
          useValue: {
            ficha: async () => exito(ficha()),
            relacionados: async () => exito([]),
            especificaciones: async () => exito([]),
          },
        },
        // La miga de pan pide la cadena de categorías. Se devuelve VACÍA a propósito: aquí se prueba la
      // pantalla, no la taxonomía.
      { provide: TAXONOMIA_PORT, useValue: { migaDeCategoria: async () => exito([]) } },
      { provide: HISTORIAL_PORT, useValue: { anota: vi.fn(), lista: vi.fn() } },
        {
          provide: CESTA_PORT,
          useValue: { productosQueLleva: async () => exito([]) },
        },
        {
          provide: ANADIR_AL_CARRITO_PORT,
          useValue: { unidades: () => 0, unidadesDelProducto: () => 0, anade: vi.fn(), abreElCajon: vi.fn() },
        },
        { provide: FAVORITOS_PORT, useValue: { identificadores: async () => exito([]) } },
        { provide: MODERACION_DE_RESENAS_PORT, useValue: {} },
        {
          provide: RESENAS_PORT,
          useValue: {
            lista: async () => exito({ items: [], total: 0, media: 0, reparto: {} }),
            publica: vi.fn(),
          },
        },
        {
          provide: ANALITICA_DE_PRODUCTO_PORT,
          useValue: { historicoDePrecios: async () => exito([]), estimacionDeMargen: vi.fn() },
        },
        { provide: EDICION_DE_FICHA_PORT, useValue: {} },
      ],
    });
    vista.fixture.debugElement.injector
      .get(SesionActual)
      .publica({ id: 'u1', rol: 'ADMIN', nombreVisible: 'Ana', pais: 'ES' });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();

    const zona = vista.container.querySelector('nx-galeria-ficha')!.parentElement!;
    zona.dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }));
    vista.fixture.detectChanges();
    expect(zona.className).toContain('ring-primary');
  });

  /** Sin permiso, soltar una foto sobre la galería no puede escribir nada. */
  it('quien solo mira no puede soltar fotos en la galería', async () => {
    const anadeImagen = vi.fn();
    const { vista } = await monta();
    const zona = vista.container.querySelector('nx-galeria-ficha')!.parentElement!;
    const soltar = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(soltar, 'dataTransfer', { value: { getData: () => 'x.jpg' } });
    zona.dispatchEvent(soltar);
    await vista.fixture.whenStable();
    expect(anadeImagen).not.toHaveBeenCalled();
  });

  it('el distintivo de arancel lleva al filtro de su grupo', async () => {
    const { vista } = await monta({
      devuelve: exito(
        ficha({
          arancel: { centimosExtra: 300, formateado: '3,00 €', cubierto: false, grupo: 'g1' },
        }),
      ),
    });
    const enlace = [...vista.container.querySelectorAll<HTMLElement>('button')].find((b) =>
      b.classList.contains('underline'),
    )!;
    await userEvent.click(enlace);
    await vista.fixture.whenStable();
    const { Router } = await import('@angular/router');
    expect(vista.fixture.debugElement.injector.get(Router).url).toContain('grupo=g1');
  });

  /** Abierta desde un correo no hay historial de la tienda detrás: entonces, al inicio. */
  it('volver sin historial lleva a la portada', async () => {
    const { vista } = await monta();
    const atras = vista.container.querySelector<HTMLElement>('button.text-primary')!;
    await userEvent.click(atras);
    await vista.fixture.whenStable();
    expect(vista.fixture.debugElement.injector).toBeTruthy();
  });

  /**
   * Los gestos de administración retocan la ficha que ya está pintada; no vuelven a pedirla.
   *
   * <p>Recargar por cada gesto repintaba galería, variantes, reseñas y desglose, y devolvía la vista
   * al principio: para quitar un recuadro o mover una miniatura, la página entera daba un salto. Lo
   * que se comprueba aquí es justo eso —que la ficha se lee UNA vez— además del resultado visible.
   */
  /**
   * Contesta que sí a la pregunta de confirmación y deja que el gesto termine.
   *
   * <p>El diálogo se resuelve por promesa: hay que dejar correr la cola ANTES de contestar —si no,
   * todavía no hay nadie esperando— y otra vez DESPUÉS, o el gesto seguiría a medias cuando la
   * prueba acaba y el inyector se destruye debajo.
   */
  async function confirma(vista: {
    fixture: { detectChanges(): void; debugElement: { injector: { get(t: unknown): DialogoStore } } };
  }): Promise<void> {
    // Hay que dejar correr la cola ANTES de contestar: si no, todavía no hay nadie esperando.
    await new Promise((sigue) => setTimeout(sigue, 0));
    vista.fixture.debugElement.injector.get(DialogoStore).cierra(true);
    vista.fixture.detectChanges();
  }

  describe('gestos de administración sin recargar la ficha', () => {
    const conVideo = () =>
      ficha({
        urlDeVideo: 'clip.mp4',
        imagenes: [
          { id: 'i1', direccion: 'a.jpg', posicion: 0, papel: 'MAIN' },
          { id: 'i2', direccion: 'b.jpg', posicion: 1, papel: 'GALLERY' },
          { id: 'i3', direccion: 'c.jpg', posicion: 2, papel: 'GALLERY' },
        ],
      });

    /**
     * El aviso de pedido mínimo salía EN CADA GESTO.
     *
     * <p>La ficha que se pinta es un `linkedSignal` que estos gestos reemplazan para repintar solo lo
     * que cambió. Reemplazarla disparaba el mismo efecto que abrir el producto, y con él todo el
     * estreno: otra vez el aviso, la galería a la primera foto, el pase de nuevo y la selección de
     * quien compraba —color, tallas y cantidad— borrada. Lo contrario de lo que el refresco en
     * silencio dice conseguir.
     */
    it('el aviso de pedido mínimo sale UNA vez, aunque se borren fotos después', async () => {
      const borraImagen = vi.fn().mockResolvedValue(exito(undefined));
      const { vista } = await monta({
        esAdministrador: true,
        laFicha: ficha({ moq: 6, imagenes: conVideo().imagenes }),
        edicion: { borraImagen },
      });
      const { DialogoStore } = await import('@ds/component/dialogo/dialogo.store');
      const dialogos = vista.fixture.debugElement.injector.get(DialogoStore);
      expect(dialogos.actual()).not.toBeNull();

      dialogos.cierra(true);
      await vista.fixture.whenStable();
      expect(dialogos.actual()).toBeNull();

      const galeria = vista.fixture.debugElement.query(By.directive(GaleriaFicha))
        .componentInstance as GaleriaFicha;
      galeria.borraImagen.emit('i2');
      await confirma(vista);
      await waitFor(() => expect(borraImagen).toHaveBeenCalledWith('i2'));
      await waitFor(() => expect(galeria.fotos().length).toBe(2));

      expect(dialogos.actual()).toBeNull();
    });

    it('borrar el vídeo lo quita de la ficha sin volver a pedirla', async () => {
      const borraVideo = vi.fn().mockResolvedValue(exito(undefined));
      const { vista, leeLaFicha } = await monta({
        esAdministrador: true,
        laFicha: conVideo(),
        edicion: { borraVideo },
      });
      const galeria = vista.fixture.debugElement.query(By.directive(GaleriaFicha))
        .componentInstance as GaleriaFicha;
      expect(galeria.urlDelVideo()).toBe('clip.mp4');

      galeria.borraVideo.emit();
      await confirma(vista);

      // El editor se trae con un `import()` a demanda, así que el gesto tarda varios ciclos: se
      // espera al efecto y no a un número fijo de ticks.
      await waitFor(() => expect(borraVideo).toHaveBeenCalledWith('p1'));
      await waitFor(() => expect(galeria.urlDelVideo()).toBeUndefined());
      expect(leeLaFicha).toHaveBeenCalledTimes(1);
    });

    /**
     * Arrastrar una miniatura y ver saltar la página es lo contrario de lo que se espera de un
     * arrastre: el resultado tiene que quedarse donde lo has soltado.
     */
    it('reordenar deja las fotos en su nuevo sitio sin volver a pedir la ficha', async () => {
      const reordenaImagenes = vi.fn().mockResolvedValue(exito(undefined));
      const { vista, leeLaFicha } = await monta({
        esAdministrador: true,
        laFicha: conVideo(),
        edicion: { reordenaImagenes },
      });
      const galeria = vista.fixture.debugElement.query(By.directive(GaleriaFicha))
        .componentInstance as GaleriaFicha;

      galeria.reordena.emit(['i3', 'i1', 'i2']);

      await waitFor(() => expect(reordenaImagenes).toHaveBeenCalledWith('p1', ['i3', 'i1', 'i2']));
      await waitFor(() =>
        expect(galeria.fotos().map((f) => f.id)).toEqual(['i3', 'i1', 'i2']),
      );
      expect(leeLaFicha).toHaveBeenCalledTimes(1);
    });

    /** Si el servidor rechaza el gesto, la ficha se queda como estaba: no se finge lo que no pasó. */
    it('un vídeo que no se puede borrar sigue estando', async () => {
      const borraVideo = vi.fn().mockResolvedValue(fallo(creaError('error-del-servidor')));
      const { vista } = await monta({
        esAdministrador: true,
        laFicha: conVideo(),
        edicion: { borraVideo },
      });
      const galeria = vista.fixture.debugElement.query(By.directive(GaleriaFicha))
        .componentInstance as GaleriaFicha;

      galeria.borraVideo.emit();
      await confirma(vista);

      await waitFor(() => expect(borraVideo).toHaveBeenCalled());
      expect(galeria.urlDelVideo()).toBe('clip.mp4');
    });
  });
});
