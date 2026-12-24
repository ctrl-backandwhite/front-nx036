import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RolDeSesion, SesionActual } from '@core/auth/sesion-actual';
import { EDICION_DE_FICHA_PORT } from '../../domain/port/edicion-de-ficha.port';
import { EjeDeVariante, FichaDeProducto } from '../../domain/model/producto';
import { SeleccionDeLaFicha } from '../seleccion-de-la-ficha';
import { PanelDeCompra } from './panel-de-compra';
import { CODIGOS_ISO_DE_PAISES } from '@ds/component/pais/nombres-de-paises';
import { exito } from '@shared/result/result';
import { APLICACION_DEL_CATALOGO } from '../../catalog.providers';
import { PRECIO_POR_CANTIDAD_PORT } from '../../domain/port/precio-por-cantidad.port';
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

function eje(nombre: string, valores: string[]): EjeDeVariante {
  return {
    id: nombre,
    nombreZh: nombre,
    nombre,
    posicion: 0,
    valores: valores.map((valor, i) => ({
      id: `${nombre}-${i}`,
      valorZh: valor,
      valor,
      posicion: i,
    })),
  };
}

function ficha(cambios: Partial<FichaDeProducto> = {}): FichaDeProducto {
  return {
    id: 'p1',
    slug: 'gorro',
    titulo: 'Gorro de lana',
    ventasMensuales: 0,
    valoracion: 4.2,
    estado: 'ACTIVE',
    precio: { formateado: '9,90 €', importe: 9.9, divisa: 'EUR' },
    arancel: { centimosExtra: null, cubierto: false },
    etiquetas: [],
    origen: '1688',
    idExterno: 'EXT',
    moq: 1,
    numeroDeResenas: 7,
    imagenes: [],
    variantes: [{ id: 'v1', existencias: 4, opciones: {}, activa: true }],
    ejesDeVariante: [],
    tramosDePrecio: [],
    especificaciones: [],
    atributos: {},
    ...cambios,
  };
}

async function monta(entrada: FichaDeProducto, rol?: RolDeSesion) {
  const anade = vi.fn();
  const marcaFavorito = vi.fn();
  const vista = await render(PanelDeCompra, {
    inputs: { ficha: entrada },
    on: { anade, marcaFavorito },
    providers: [
      ...APLICACION_DEL_CATALOGO,
      PRECIO_SIN_TRAMOS,
      CESTA_DE_OTRO_CONTEXTO,
      SeleccionDeLaFicha,
      { provide: EDICION_DE_FICHA_PORT, useValue: {} },
    ],
  });
  const seleccion = vista.fixture.debugElement.injector.get(SeleccionDeLaFicha);
  seleccion.empieza(entrada);
  if (rol) {
    vista.fixture.debugElement.injector
      .get(SesionActual)
      .publica({ id: 'u1', rol, nombreVisible: 'Ana', pais: 'ES' });
  }
  vista.fixture.detectChanges();
  await vista.fixture.whenStable();
  return { vista, anade, marcaFavorito, seleccion };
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

describe('PanelDeCompra', () => {
  /**
   * El reparto de la ficha entre los dos papeles internos, que es TODO el rol de revisor.
   *
   * <p>El bloque de origen y el desglose de precio están pegados en la misma columna y colgaban del
   * mismo `esAdministrador()`. Al abrir el origen al revisor hay que comprobar que el desglose NO se
   * fue con él: son el coste, el margen y las dos bolsas de subvención. El backend además se lo vacía
   * —hay prueba propia—, pero eso no vuelve superflua esta: si el `@if` se relajara, bastaría con que
   * alguien devolviera el desglose por otro camino para publicárselo.
   */
  /**
   * Los dos bloques cuelgan de condiciones DISTINTAS y hay que verlo: el de origen mira
   * `puedeRevisarFichas()`, el desglose sigue mirando `esAdministrador()`. Colgaban los dos del mismo
   * sitio, y si alguien los volviera a juntar, el revisor vería el coste y el margen.
   *
   * <p>El contenido va en `@defer`, que en pruebas no se resuelve, así que se cuentan los BLOQUES
   * diferidos: cuando el `@if` de fuera es falso, el bloque ni llega a crearse. Con ficha completa,
   * el administrador tiene los dos y el del pedido mínimo, el revisor solo el de origen y quien compra ninguno.
   *
   * <p>El bloque de origen se identifica por `data-bloque="origen"` y no por su clase `order-N`. Con
   * la clase, estas tres pruebas se rompían cada vez que se reordenaba el panel —pasó el 27-sep-2026
   * al subir el precio por encima de las tallas— sin que cambiara nada de lo que comprueban. El
   * `@defer` impide seleccionar por el componente, así que hace falta un asidero propio.
   */
  async function bloquesDeAdministracion(rol: RolDeSesion | undefined) {
    const conDesglose = ficha({
      urlDeOrigen: 'https://detail.1688.com/offer/1.html',
      desglose: { baseFormateado: '11,43 €', margenInternoFormateado: '1,49 €', recargoPct: 8.98 },
    });
    const { vista } = await monta(conDesglose, rol);
    return { cuantos: (await vista.fixture.getDeferBlocks()).length, vista };
  }

  it('el revisor ve el bloque de origen y NO el desglose de precio', async () => {
    const { cuantos, vista } = await bloquesDeAdministracion('REVIEWER');

    expect(vista.container.querySelector('div[data-bloque="origen"]')).not.toBeNull();
    expect(cuantos).toBe(1);
  });

  it('el administrador ve los dos y además edita el pedido mínimo', async () => {
    const { cuantos, vista } = await bloquesDeAdministracion('ADMIN');

    expect(vista.container.querySelector('div[data-bloque="origen"]')).not.toBeNull();
    expect(cuantos).toBe(3);
  });

  it('quien compra no ve ninguno', async () => {
    const { cuantos, vista } = await bloquesDeAdministracion('USER');

    expect(vista.container.querySelector('div[data-bloque="origen"]')).toBeNull();
    expect(cuantos).toBe(0);
  });

  /**
   * UNA sola tabla de tallas, y el precio ENCIMA de ella.
   *
   * <p>Las dos cosas fallaron el 27-sep-2026 al mover el precio por encima de las tallas: el primer
   * intento dejó la tabla vieja dentro del bloque de color y añadió otra debajo del precio, así que
   * la ficha salió con el selector de tallas DOS VECES; y el orden se cambió solo en las clases
   * `order-N`, que en pantalla ancha no valen porque todos los bloques llevan `lg:order-0` y ahí
   * manda el orden del documento.
   *
   * <p>Por eso se comprueba el ORDEN DEL DOCUMENTO —`compareDocumentPosition`— y no la clase: es lo
   * que decide lo que se ve en escritorio, que es donde se reportó.
   */
  it('hay una sola tabla de tallas y va por debajo del precio', async () => {
    const conTallas = ficha({ ejesDeVariante: [eje('Talla', ['S', 'M', 'L'])] });
    const { vista } = await monta(conTallas);

    const tablas = vista.container.querySelectorAll('nx-tabla-tallas');
    expect(tablas).toHaveLength(1);

    const precio = vista.container.querySelector('nx-bloque-precio');
    expect(precio).not.toBeNull();
    // DOCUMENT_POSITION_FOLLOWING: la tabla viene DESPUÉS del precio en el documento.
    expect(precio!.compareDocumentPosition(tablas[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  /**
   * EL ORDEN DE MÓVIL, que es una secuencia repartida entre este componente y la galería de la
   * página, y por eso se rompió sin que nadie lo viera: se cambiaron los números de aquí sin mirar
   * el de la galería, y en el teléfono las muestras de color adelantaron a la foto del producto.
   *
   * <p>La galería vive en «ficha.page» con «order-3», así que aquí se fija que el precio va por
   * delante de ella (2) y que el color y la talla van por detrás (4 y 5). Si alguien mueve un
   * número, esta prueba dice cuál y contra qué choca.
   */
  it('en móvil el precio va antes de la galería y el color después', async () => {
    const conTodo = ficha({
      ejesDeVariante: [eje('Color', ['Rojo', 'Azul']), eje('Talla', ['S', 'M'])],
    });
    const { vista } = await monta(conTodo);

    const orden = (bloque: string): number => {
      const el = vista.container.querySelector(`div[data-bloque="${bloque}"]`);
      const clase = [...(el?.classList ?? [])].find((c) => /^order-\d+$/.test(c));
      return Number(clase?.replace('order-', ''));
    };

    // 3 es la galería, en ficha.page. El precio delante, las variantes detrás.
    const GALERIA = 3;
    expect(orden('precio')).toBeLessThan(GALERIA);
    expect(orden('color')).toBeGreaterThan(GALERIA);
    expect(orden('talla')).toBeGreaterThan(orden('color'));
  });

  it('enseña el título, la valoración y el precio', async () => {
    await monta(ficha());
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Gorro de lana');
    expect(screen.getByText('4.2')).toBeInTheDocument();
    expect(screen.getByText('9,90 €')).toBeInTheDocument();
  });

  it('avisa a quien lo monta al pulsar añadir', async () => {
    const { vista, anade } = await monta(ficha());
    await userEvent.click(vista.container.querySelector<HTMLElement>('button.btn-outline')!);
    expect(anade).toHaveBeenCalled();
  });

  /** Un botón apagado sin decir por qué es un callejón: lo que tiene arreglo se explica al pulsar. */
  it('con color por elegir el botón se apaga', async () => {
    const conColores = ficha({ ejesDeVariante: [eje('Color', [])] });
    const { vista, seleccion } = await monta(conColores);
    seleccion.empieza({
      ...conColores,
      ejesDeVariante: [eje('Color', ['Rojo'])],
    });
    vista.fixture.detectChanges();
    expect(vista.container.querySelector('button.btn-primary')).toBeDisabled();
  });

  it('sin sesión no ofrece el corazón', async () => {
    const { vista } = await monta(ficha());
    expect(vista.container.textContent).not.toContain('product.add_favorite');
  });

  it('con tallas enseña la tabla en vez del selector simple', async () => {
    const conTallas = ficha({
      ejesDeVariante: [eje('Talla', ['S', 'M'])],
      variantes: [{ id: 'v1', existencias: 2, opciones: { Talla: 'S' }, activa: true }],
    });
    const { vista } = await monta(conTallas);
    expect(vista.container.querySelectorAll('input[type=number]').length).toBeGreaterThan(0);
  });

  /** El código externo y el enlace al proveedor no pueden llegar a quien compra. */
  /** Decisión del titular (11-dic-2026): se empieza vendiendo por unidad. */
  describe('los precios por cantidad', () => {
    const conTramos = () =>
      ficha({
        tramosDePrecio: [
          { cantidadMinima: 1, cantidadMaxima: 39, precioUnitario: 26.42, divisa: 'EUR', precioUnitarioFormateado: '26,42 €' },
          { cantidadMinima: 40, precioUnitario: 26.14, divisa: 'EUR', precioUnitarioFormateado: '26,14 €' },
        ],
      });

    it.each([undefined, 'USER', 'OPERATOR', 'REVIEWER'] as const)('quien no administra (%s) no los ve', async (rol) => {
      const { vista } = await monta(conTramos(), rol);

      expect(vista.container.querySelector('nx-tramos-de-precio')).toBeNull();
      expect(screen.queryByText('26,14 €')).toBeNull();
    });

    it('el administrador los sigue viendo', async () => {
      await monta(conTramos(), 'ADMIN');

      expect(screen.getByText('26,14 €')).toBeInTheDocument();
    });
  });

  it('dice dónde está el producto, con bandera y nombre', async () => {
    const { vista } = await monta(ficha({ paisesConStock: ['ES', 'CN'] }));
    const linea = vista.container.querySelector('[data-testid=esta-en]');
    expect(linea).not.toBeNull();
    expect(linea!.textContent).toContain('🇪🇸');
    expect(linea!.textContent).toContain('🇨🇳');
    expect(linea!.textContent).toContain(' · ');
  });

  it('sin países no pinta la línea, ni vacía', async () => {
    const vacia = await monta(ficha({ paisesConStock: [] }));
    expect(vacia.vista.container.querySelector('[data-testid=esta-en]')).toBeNull();
  });

  it('con todos los países lo dice en palabras, sin 249 banderas', async () => {
    document.cookie = 'nx036-locale=es';
    const { vista } = await monta(ficha({ paisesConStock: [...CODIGOS_ISO_DE_PAISES] }));
    const linea = vista.container.querySelector('[data-testid=esta-en]')!;
    expect(linea.textContent).toContain('Todos los países');
    expect(linea.textContent).not.toContain('🇪🇸');
  });

  /** Titular, 22-dic-2026: los países se ponen desde la propia ficha. */
  it.each([undefined, 'USER', 'OPERATOR', 'REVIEWER'] as const)('quien no administra (%s) no puede editar los países', async (rol) => {
    const { vista } = await monta(ficha({ paisesConStock: ['CN'] }), rol);
    expect(vista.container.querySelector('[data-testid=edita-paises]')).toBeNull();
  });

  it('el administrador ve el lápiz también cuando el producto no tiene ningún país', async () => {
    const { vista } = await monta(ficha({ paisesConStock: [] }), 'ADMIN');
    expect(vista.container.querySelector('[data-testid=esta-en]')!.textContent).toContain('—');
    const lapiz = vista.container.querySelector<HTMLElement>('[data-testid=edita-paises]')!;
    await userEvent.click(lapiz);
    expect(lapiz.getAttribute('aria-expanded')).toBe('true');
  });

  it('el bloque de administración solo existe para el administrador', async () => {
    const sinAdmin = await monta(ficha());
    expect(sinAdmin.vista.container.textContent).not.toContain('EXT');
  });

  it('comprar ahora también avisa a quien lo monta', async () => {
    const compraAhora = vi.fn();
    const entrada = ficha();
    const vista = await render(PanelDeCompra, {
      inputs: { ficha: entrada },
      on: { compraAhora },
      providers: [
        ...APLICACION_DEL_CATALOGO,
      PRECIO_SIN_TRAMOS,
        CESTA_DE_OTRO_CONTEXTO,
        SeleccionDeLaFicha,
        { provide: EDICION_DE_FICHA_PORT, useValue: {} },
      ],
    });
    vista.fixture.debugElement.injector.get(SeleccionDeLaFicha).empieza(entrada);
    vista.fixture.detectChanges();
    await userEvent.click(vista.container.querySelector<HTMLElement>('button.btn-primary')!);
    expect(compraAhora).toHaveBeenCalled();
  });

  it('con sesión ofrece el corazón y avisa al pulsarlo', async () => {
    const marcaFavorito = vi.fn();
    const entrada = ficha();
    const vista = await render(PanelDeCompra, {
      inputs: { ficha: entrada },
      on: { marcaFavorito },
      providers: [
        ...APLICACION_DEL_CATALOGO,
      PRECIO_SIN_TRAMOS,
        CESTA_DE_OTRO_CONTEXTO,
        SeleccionDeLaFicha,
        { provide: EDICION_DE_FICHA_PORT, useValue: {} },
      ],
    });
    vista.fixture.debugElement.injector.get(SeleccionDeLaFicha).empieza(entrada);
    vista.fixture.debugElement.injector
      .get(SesionActual)
      .publica({ id: 'u1', rol: 'USER', nombreVisible: 'Ana', pais: 'ES' });
    vista.fixture.detectChanges();
    const corazon = [...vista.container.querySelectorAll<HTMLElement>('button.btn-sm')].at(-1)!;
    await userEvent.click(corazon);
    expect(marcaFavorito).toHaveBeenCalled();
  });

  it('el distintivo de arancel avisa al pedir su filtro', async () => {
    const filtraPorGrupo = vi.fn();
    const entrada = ficha({
      arancel: { centimosExtra: 300, formateado: '3,00 €', cubierto: false, grupo: 'g1' },
    });
    const vista = await render(PanelDeCompra, {
      inputs: { ficha: entrada },
      on: { filtraPorGrupo },
      providers: [
        ...APLICACION_DEL_CATALOGO,
      PRECIO_SIN_TRAMOS,
        CESTA_DE_OTRO_CONTEXTO,
        SeleccionDeLaFicha,
        { provide: EDICION_DE_FICHA_PORT, useValue: {} },
      ],
    });
    vista.fixture.debugElement.injector.get(SeleccionDeLaFicha).empieza(entrada);
    vista.fixture.detectChanges();
    const filtro = [...vista.container.querySelectorAll<HTMLElement>('button')].find((b) =>
      b.classList.contains('underline'),
    )!;
    await userEvent.click(filtro);
    expect(filtraPorGrupo).toHaveBeenCalled();
  });

  it('elegir color y cambiar cantidades llega a quien lo monta', async () => {
    const eligeColor = vi.fn();
    const cambia = vi.fn();
    const entrada = ficha({
      ejesDeVariante: [eje('Color', ['Rojo', 'Azul']), eje('Talla', ['S'])],
      variantes: [
        { id: 'v1', existencias: 2, opciones: { Color: 'Rojo', Talla: 'S' }, activa: true },
        { id: 'v2', existencias: 2, opciones: { Color: 'Azul', Talla: 'S' }, activa: true },
      ],
    });
    const vista = await render(PanelDeCompra, {
      inputs: { ficha: entrada },
      on: { eligeColor, cambia },
      providers: [
        ...APLICACION_DEL_CATALOGO,
      PRECIO_SIN_TRAMOS,
        CESTA_DE_OTRO_CONTEXTO,
        SeleccionDeLaFicha,
        { provide: EDICION_DE_FICHA_PORT, useValue: {} },
      ],
    });
    vista.fixture.debugElement.injector.get(SeleccionDeLaFicha).empieza(entrada);
    vista.fixture.detectChanges();

    await userEvent.click(screen.getByTitle('Azul'));
    vista.fixture.detectChanges();
    expect(eligeColor).toHaveBeenCalled();

    const sumar = [...vista.container.querySelectorAll<HTMLElement>('.join button')].at(-1)!;
    await userEvent.click(sumar);
    vista.fixture.detectChanges();
    expect(cambia).toHaveBeenCalled();
  });
});
