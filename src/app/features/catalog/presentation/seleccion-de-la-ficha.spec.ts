import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exito } from '@shared/result/result';
import { ConsultaElPrecioPorCantidad } from '../application/use-case/consulta-el-precio-por-cantidad.use-case';
import { PRECIO_POR_CANTIDAD_PORT } from '../domain/port/precio-por-cantidad.port';
import { EjeDeVariante, FichaDeProducto } from '../domain/model/producto';
import { SeleccionDeLaFicha } from './seleccion-de-la-ficha';

function eje(nombre: string, valores: string[]): EjeDeVariante {
  return {
    id: nombre,
    nombreZh: nombre,
    nombre,
    posicion: 0,
    valores: valores.map((valor, i) => ({ id: `${nombre}-${i}`, valorZh: valor, valor, posicion: i })),
  };
}

function ficha(cambios: Partial<FichaDeProducto> = {}): FichaDeProducto {
  return {
    id: 'p1',
    slug: 'gorro',
    titulo: 'Gorro',
    ventasMensuales: 0,
    estado: 'ACTIVE',
    precio: { formateado: '10,00 €', importe: 10, divisa: 'EUR' },
    arancel: { centimosExtra: null, cubierto: false },
    etiquetas: [],
    origen: '1688',
    idExterno: '1',
    moq: 1,
    numeroDeResenas: 0,
    imagenes: [],
    variantes: [],
    ejesDeVariante: [],
    tramosDePrecio: [],
    especificaciones: [],
    atributos: {},
    ...cambios,
  };
}

const CON_TALLAS = ficha({
  moq: 6,
  ejesDeVariante: [eje('Color', ['Rojo', 'Azul']), eje('Talla', ['S', 'M'])],
  variantes: [
    { id: 'r-s', existencias: 4, opciones: { Color: 'Rojo', Talla: 'S' }, activa: true, precio: 9 },
    { id: 'r-m', existencias: 0, opciones: { Color: 'Rojo', Talla: 'M' }, activa: true },
    { id: 'a-s', existencias: 2, opciones: { Color: 'Azul', Talla: 'S' }, activa: true },
  ],
});

/** Escalera de cantidades: a partir de diez unidades el proveedor baja el precio. */
const TRAMOS = [
  { cantidadMinima: 1, cantidadMaxima: 9, precioUnitario: 10, divisa: 'EUR', precioUnitarioFormateado: '10,00 €' },
  { cantidadMinima: 10, precioUnitario: 8, divisa: 'EUR', precioUnitarioFormateado: '8,00 €' },
];

describe('SeleccionDeLaFicha', () => {
  let seleccion: SeleccionDeLaFicha;
  let cotizado: ReturnType<typeof vi.fn>;

  function monta(): void {
    TestBed.resetTestingModule();
    cotizado = vi.fn(async () => exito({ unitarioFormateado: '7,60 €', totalFormateado: '76,00 €' }));
    TestBed.configureTestingModule({
      providers: [
        SeleccionDeLaFicha,
        ConsultaElPrecioPorCantidad,
        { provide: PRECIO_POR_CANTIDAD_PORT, useValue: { cotiza: cotizado } },
      ],
    });
    seleccion = TestBed.inject(SeleccionDeLaFicha);
  }

  beforeEach(() => monta());

  /** Mirar una ficha y salir es libre: nada viene marcado, y lo que falta se dice entero. */
  it('con pedido mínimo empieza sin nada marcado', () => {
    seleccion.empieza(CON_TALLAS);
    expect(seleccion.conMinimo()).toBe(true);
    expect(seleccion.cantidad()).toBe(0);
    expect(seleccion.estado()).toBe('vacia');
    expect(seleccion.unidadesQueFaltan()).toBe(6);
  });

  it('reconoce los dos ejes del producto', () => {
    seleccion.empieza(CON_TALLAS);
    expect(seleccion.ejeDeColor()?.nombre).toBe('Color');
    expect(seleccion.ejeDeTalla()?.nombre).toBe('Talla');
  });

  it('las existencias de una talla son las del color que se está mirando', () => {
    seleccion.empieza(CON_TALLAS);
    seleccion.eligeColor('Rojo');
    expect(seleccion.existenciasDeTalla('S')).toBe(4);
    seleccion.eligeColor('Azul');
    expect(seleccion.existenciasDeTalla('S')).toBe(2);
  });

  /** Sin el reajuste, «añadir» metía unidades de una talla marcada «sin stock». */
  it('sin pedido mínimo, al cambiar de color recorta las unidades al stock nuevo', () => {
    seleccion.empieza({ ...CON_TALLAS, moq: 1 });
    seleccion.eligeColor('Rojo');
    seleccion.fijaUnidadesDeTalla('S', 4);
    seleccion.eligeColor('Azul');
    expect(seleccion.unidadesPorTalla()['S']).toBe(2);
  });

  it('no deja pedir más de lo que hay', () => {
    seleccion.empieza(CON_TALLAS);
    seleccion.eligeColor('Rojo');
    seleccion.fijaUnidadesDeTalla('S', 99);
    expect(seleccion.unidadesPorTalla()['S']).toBe(4);
  });

  it('el impedimento cambia según lo que falte', () => {
    seleccion.empieza(CON_TALLAS);
    expect(seleccion.impedimento()).toBe('falta-elegir-variante');
    seleccion.eligeColor('Rojo');
    expect(seleccion.impedimento()).toBe('falta-elegir-talla');
    seleccion.fijaUnidadesDeTalla('S', 4);
    expect(seleccion.impedimento()).toBe('falta-para-el-minimo');
    expect(seleccion.unidadesQueFaltan()).toBe(2);
    seleccion.eligeColor('Azul');
    seleccion.fijaUnidadesDeTalla('S', 2);
    expect(seleccion.impedimento()).toBeNull();
    expect(seleccion.estado()).toBe('completa');
  });

  it('sin pedido mínimo, elegir una talla basta para poder añadir', () => {
    seleccion.empieza({ ...CON_TALLAS, moq: 1 });
    seleccion.eligeColor('Rojo');
    seleccion.fijaUnidadesDeTalla('S', 1);
    expect(seleccion.impedimento()).toBeNull();
  });

  it('las líneas a añadir salen de las tallas con unidades', () => {
    seleccion.empieza(CON_TALLAS);
    seleccion.eligeColor('Rojo');
    seleccion.fijaUnidadesDeTalla('S', 3);
    const lineas = seleccion.lineasAAnadir();
    expect(lineas).toHaveLength(1);
    expect(lineas[0].variante?.id).toBe('r-s');
    expect(lineas[0].cantidad).toBe(3);
  });

  /** Con una sola variante no hay nada que elegir: el precio y el stock son los suyos desde el inicio. */
  it('con una sola variante la toma sin que nadie la elija', () => {
    const unica = ficha({
      variantes: [{ id: 'v', existencias: 3, opciones: {}, activa: true, precio: 7, precioFormateado: '7,00 €' }],
    });
    seleccion.empieza(unica);
    expect(seleccion.varianteElegida()?.id).toBe('v');
    expect(seleccion.precioDestacado().formateado).toBe('7,00 €');
  });

  /** Pedir el mínimo otra vez multiplicaría el pedido de quien ya tenía unidades dentro. */
  it('sin pedido mínimo, tras añadir la siguiente tanda parte de cero', () => {
    seleccion.empieza({ ...CON_TALLAS, moq: 1 });
    seleccion.eligeColor('Rojo');
    seleccion.fijaUnidadesDeTalla('S', 4);
    seleccion.fijaFotoDelColor('rojo.jpg');
    seleccion.restablece();
    expect(seleccion.unidadesPorTalla()).toEqual({});
    expect(seleccion.color()).toBeNull();
    expect(seleccion.fotoDelColor()).toBeNull();
    expect(seleccion.impedimento()).toBe('falta-elegir-variante');
    expect(seleccion.minimoDelSelector()).toBe(1);
  });

  it('la foto del color se recuerda y se olvida', () => {
    seleccion.empieza(CON_TALLAS);
    seleccion.fijaFotoDelColor('rojo.jpg');
    expect(seleccion.fotoDelColor()).toBe('rojo.jpg');
    seleccion.olvidaLaFotoDelColor();
    expect(seleccion.fotoDelColor()).toBeNull();
  });

  /**
   * Una foto de la galería puede ser la de un color. Pulsarla elige ese color: antes solo cambiaba la
   * foto, el selector se quedaba en el anterior y «Añadir» metía en la cesta un color que no era.
   */
  describe('el color al que pertenece una foto', () => {
    const conFotos = (): FichaDeProducto =>
      ficha({
        ejesDeVariante: [
          {
            id: 'color',
            nombreZh: '颜色',
            nombre: 'Color',
            posicion: 0,
            valores: [
              { id: 'c1', valorZh: '白色', valor: 'Blanco', imagen: 'https://cdn/blanco.jpg', posicion: 0 },
              { id: 'c2', valorZh: '黑色', valor: 'Negro', imagen: 'https://cdn/negro.jpg', posicion: 1 },
              { id: 'c3', valorZh: '灰色', valor: 'Gris', imagen: 'https://cdn/comun.jpg', posicion: 2 },
              { id: 'c4', valorZh: '蓝色', valor: 'Azul', imagen: 'https://cdn/comun.jpg', posicion: 3 },
            ],
          },
          eje('Talla', ['M']),
        ],
        variantes: [
          { id: 'b', existencias: 1, opciones: { Color: 'Blanco', Talla: 'M' }, activa: true },
          { id: 'n', existencias: 1, opciones: { Color: 'Negro', Talla: 'M' }, activa: true },
          { id: 'g', existencias: 1, opciones: { Color: 'Gris', Talla: 'M' }, activa: true },
          { id: 'a', existencias: 1, opciones: { Color: 'Azul', Talla: 'M' }, activa: true },
        ],
      });

    it('la foto de un color dice qué color es', () => {
      seleccion.empieza(conFotos());
      expect(seleccion.colorDeLaFoto('https://cdn/negro.jpg')).toBe('Negro');
    });

    it('casa la misma foto aunque llegue con otro tamaño de miniatura', () => {
      seleccion.empieza(
        ficha({
          ejesDeVariante: [
            {
              id: 'color',
              nombreZh: '颜色',
              nombre: 'Color',
              posicion: 0,
              valores: [
                { id: 'c1', valorZh: '红色', valor: 'Rojo', imagen: 'https://a/O1CNabc123.cib.jpg', posicion: 0 },
              ],
            },
          ],
          variantes: [{ id: 'r', existencias: 1, opciones: { Color: 'Rojo' }, activa: true }],
        }),
      );
      expect(seleccion.colorDeLaFoto('https://b/O1CNabc123.jpg')).toBe('Rojo');
    });

    it('una foto del producto, o compartida por dos colores, no elige ninguno', () => {
      seleccion.empieza(conFotos());
      expect(seleccion.colorDeLaFoto('https://cdn/producto.jpg')).toBeUndefined();
      expect(seleccion.colorDeLaFoto('https://cdn/comun.jpg')).toBeUndefined();
      expect(seleccion.colorDeLaFoto(undefined)).toBeUndefined();
    });
  });

  it('sin ficha no hay precio que destacar', () => {
    seleccion.empieza(null);
    expect(seleccion.precioDestacado().importe).toBeNull();
  });

  it('sin pedido mínimo la cantidad nunca baja de 1', () => {
    seleccion.empieza(ficha());
    seleccion.fijaCantidad(3);
    expect(seleccion.cantidad()).toBe(3);
    seleccion.fijaCantidad(0);
    expect(seleccion.cantidad()).toBe(1);
  });

  describe('con pedido mínimo se marcan variantes de cualquier color', () => {
    it('cambiar de color conserva lo marcado y lo cuenta por color', () => {
      seleccion.empieza(CON_TALLAS);
      seleccion.eligeColor('Rojo');
      seleccion.fijaUnidadesDeTalla('S', 3);
      seleccion.eligeColor('Azul');
      expect(seleccion.unidadesPorTalla()['S']).toBe(0);
      seleccion.fijaUnidadesDeTalla('S', 1);
      expect(seleccion.unidadesPorColor()).toEqual({ Rojo: 3, Azul: 1 });
      expect(seleccion.lineasAAnadir().map((l) => [l.variante?.id, l.cantidad])).toEqual([
        ['r-s', 3],
        ['a-s', 1],
      ]);
      seleccion.eligeColor('Rojo');
      expect(seleccion.unidadesPorTalla()['S']).toBe(3);
    });

    it('se quita una a una o todo de golpe', () => {
      seleccion.empieza(CON_TALLAS);
      seleccion.eligeColor('Rojo');
      seleccion.fijaUnidadesDeTalla('S', 2);
      seleccion.eligeColor('Azul');
      seleccion.fijaUnidadesDeTalla('S', 2);
      seleccion.fijaVariante(seleccion.lineasMarcadas()[0].variante, 0);
      expect(seleccion.unidadesElegidas()).toBe(2);
      seleccion.deseleccionaTodo();
      expect(seleccion.estado()).toBe('vacia');
    });

    it('completa con la talla tocada, o con la única que hay', () => {
      seleccion.empieza(CON_TALLAS);
      // «Rojo» tiene la M agotada: solo queda la S.
      seleccion.eligeColor('Rojo');
      expect(seleccion.varianteParaCompletar()?.id).toBe('r-s');
      const dosTallas = ficha({
        ...CON_TALLAS,
        moq: 100,
        variantes: CON_TALLAS.variantes.map((v) => ({ ...v, existencias: 500 })),
      });
      seleccion.empieza(dosTallas);
      seleccion.eligeColor('Rojo');
      expect(seleccion.varianteParaCompletar()).toBeUndefined();
      seleccion.fijaUnidadesDeTalla('M', 1);
      seleccion.completa();
      expect(seleccion.lineasMarcadas()).toEqual([
        { variante: expect.objectContaining({ id: 'r-m' }), cantidad: 100 },
      ]);
      expect(seleccion.unidadesQueFaltan()).toBe(0);
    });

    it('sin tallas, la cantidad es la de la variante que se mira', () => {
      seleccion.empieza(
        ficha({
          moq: 2,
          ejesDeVariante: [eje('Color', ['Dorado', 'Negro'])],
          variantes: [
            { id: 'd', existencias: 9, opciones: { Color: 'Dorado' }, activa: true },
            { id: 'n', existencias: 9, opciones: { Color: 'Negro' }, activa: true },
          ],
        }),
      );
      seleccion.eligeColor('Dorado');
      expect(seleccion.impedimento()).toBe('falta-elegir-cantidad');
      seleccion.fijaCantidad(1);
      seleccion.eligeColor('Negro');
      expect(seleccion.cantidad()).toBe(0);
      seleccion.fijaCantidad(1);
      expect(seleccion.estado()).toBe('completa');
      expect(seleccion.lineasAAnadir()).toHaveLength(2);
    });

    it('lo que ya está en la cesta cuenta para el mínimo', () => {
      seleccion.empieza(CON_TALLAS);
      seleccion.fijaLoQueYaLleva(5);
      seleccion.eligeColor('Rojo');
      seleccion.fijaUnidadesDeTalla('S', 1);
      expect(seleccion.estado()).toBe('completa');
    });

    it('tras añadir se empieza sin nada elegido, y lo del carrito sigue contando', () => {
      seleccion.empieza(CON_TALLAS);
      seleccion.eligeColor('Rojo');
      seleccion.fijaUnidadesDeTalla('S', 4);
      seleccion.fijaLoQueYaLleva(6, { 'r-s': 4 });
      seleccion.restablece();
      expect(seleccion.color()).toBeNull();
      expect(seleccion.estado()).toBe('vacia');
      expect(seleccion.unidadesElegidas()).toBe(0);
      expect(seleccion.impedimento()).toBe('falta-elegir-variante');
      seleccion.eligeColor('Azul');
      seleccion.fijaUnidadesDeTalla('S', 1);
      expect(seleccion.estado()).toBe('completa');
    });

    it('al cambiar de idioma conserva lo marcado y el color, con sus rótulos nuevos', () => {
      const enIngles: Record<string, string> = { Rojo: 'Red', Azul: 'Blue' };
      seleccion.empieza(CON_TALLAS);
      seleccion.eligeColor('Azul');
      seleccion.fijaUnidadesDeTalla('S', 2);
      seleccion.actualizaLaFicha({
        ...CON_TALLAS,
        ejesDeVariante: CON_TALLAS.ejesDeVariante.map((e) => ({
          ...e,
          valores: e.valores.map((v) => ({ ...v, valorLocalizado: enIngles[v.valor ?? ''] ?? v.valor })),
        })),
        variantes: CON_TALLAS.variantes.map((v) => ({
          ...v,
          opciones: { ...v.opciones, Color: enIngles[v.opciones['Color']] },
        })),
      });
      expect(seleccion.color()).toBe('Blue');
      expect(seleccion.unidadesPorTalla()['S']).toBe(2);
    });

    it('otro producto empieza de cero', () => {
      seleccion.empieza(CON_TALLAS);
      seleccion.eligeColor('Rojo');
      seleccion.fijaUnidadesDeTalla('S', 2);
      seleccion.empieza(ficha({ id: 'p2', moq: 2, variantes: CON_TALLAS.variantes }));
      expect(seleccion.estado()).toBe('vacia');
    });
  });

  it('conoce lo que ya lleva de este producto en la cesta', () => {
    seleccion.empieza(CON_TALLAS);
    seleccion.fijaLoQueYaLleva(4);
    expect(seleccion.minimoDelSelector()).toBe(2);
  });

  /** Con 4 en el almacén y 3 en la cesta se podían marcar otras 4. */
  it('las existencias descuentan lo que ya está en la cesta', () => {
    seleccion.empieza(CON_TALLAS);
    seleccion.fijaLoQueYaLleva(3, { 'r-s': 3 });
    seleccion.eligeColor('Rojo');
    expect(seleccion.existenciasDeTalla('S')).toBe(1);
    seleccion.fijaUnidadesDeTalla('S', 4);
    expect(seleccion.unidadesPorTalla()['S']).toBe(1);
    seleccion.eligeColor('Azul');
    expect(seleccion.existenciasDeTalla('S')).toBe(2);
  });

  it('lo que la cesta acepta se retira de las tallas y lo rechazado se queda', () => {
    seleccion.empieza({
      ...CON_TALLAS,
      moq: 1,
      variantes: CON_TALLAS.variantes.map((v) => ({ ...v, existencias: 9 })),
    });
    seleccion.eligeColor('Rojo');
    seleccion.fijaUnidadesDeTalla('S', 1);
    seleccion.fijaUnidadesDeTalla('M', 2);
    seleccion.retira(['r-s']);
    expect(seleccion.unidadesPorTalla()).toEqual({ M: 2 });
  });

  it('rotula un valor de eje en el idioma activo', () => {
    seleccion.empieza(CON_TALLAS);
    expect(seleccion.etiquetaDe({ id: '1', valorZh: '黑色', posicion: 0 })).not.toBe('');
  });

  /**
   * El precio grande de la ficha con un tramo alcanzado sale del SERVIDOR.
   *
   * <p>Qué se rompía en producción antes de esta prueba: mandaba el precio de la variante y la
   * cantidad no se miraba. Con mil unidades en la cesta la ficha seguía anunciando el precio de una,
   * mientras el cobro sí aplicaba el tramo: el «veo X y me cobran Y» de siempre, esta vez a favor de
   * la tienda y por tanto todavía peor.
   *
   * <p>No se compone aquí porque no se puede: el tramo es del producto, la variante tiene su coste, y
   * el escalón se aplica como una proporción sobre ella. Multiplicar en el navegador es justo lo que
   * la norma del proyecto prohíbe.
   */
  it('con un tramo alcanzado, el precio destacado es el que dice el servidor', async () => {
    seleccion.empieza(ficha({ tramosDePrecio: TRAMOS }));
    seleccion.fijaCantidad(10);
    // Leer el precio es lo que engancha la consulta: el recurso es perezoso y no arranca hasta que
    // alguien lo mira. Es justo lo que se quiere —una ficha que nadie abre no pide nada—.
    //
    // Mientras la respuesta viaja se enseña el precio del tramo tal cual lo publica la ficha (8,00 €).
    // Es una aproximación buena —y la única que había antes—, pero no es la que se cobra: le falta
    // aplicar la proporción sobre el precio de ESTA variante, y eso solo lo sabe el servidor.
    expect(seleccion.precioDestacado().formateado).toBe('8,00 €');
    await TestBed.inject(ApplicationRef).whenStable();

    expect(cotizado).toHaveBeenCalledWith('p1', undefined, 10);
    expect(seleccion.precioDestacado().formateado).toBe('7,60 €');
  });

  /** Por debajo del primer escalón el precio de la ficha ya es el bueno: no se molesta al servidor. */
  it('con una sola unidad no pregunta nada y deja el precio de la ficha', async () => {
    seleccion.empieza(ficha({ tramosDePrecio: TRAMOS }));
    seleccion.fijaCantidad(1);
    expect(seleccion.precioDestacado().formateado).toBe('10,00 €');
    await TestBed.inject(ApplicationRef).whenStable();

    expect(cotizado).not.toHaveBeenCalled();
    expect(seleccion.precioDestacado().formateado).toBe('10,00 €');
  });

  /**
   * Regla del titular (25-sep-2026): los descuentos son del precio unitario, y el mayoreo no se rebaja.
   *
   * <p>Qué se rompería sin esto: la cotización solo sustituye la CIFRA. Con la ficha en promoción, el
   * precio de mayoreo se pintaría junto al tachado y al «-50%» del precio de una unidad, anunciando un
   * descuento que el cobro ya no aplica. Es la misma familia de fallo que el tramo decorativo —enseñar
   * una cosa y cobrar otra—, solo que al revés: aquí lo que se promete de más es la rebaja.
   */
  it('al cotizar un tramo de mayoreo desaparecen el tachado y el porcentaje', async () => {
    seleccion.empieza(
      ficha({
        precio: {
          formateado: '10,00 €',
          importe: 10,
          divisa: 'EUR',
          anteriorFormateado: '20,00 €',
          descuentoPorcentaje: 50,
        },
        tramosDePrecio: TRAMOS,
      }),
    );
    seleccion.fijaCantidad(10);
    void seleccion.precioDestacado();
    await TestBed.inject(ApplicationRef).whenStable();

    expect(seleccion.precioDestacado().formateado).toBe('7,60 €');
    expect(seleccion.precioDestacado().anteriorFormateado).toBeUndefined();
    expect(seleccion.precioDestacado().descuentoPorcentaje).toBeUndefined();
  });

  /** Sin escalera no hay nada que cotizar por mucha cantidad que se pida. */
  it('sin tramos no pregunta nada aunque se pidan mil unidades', async () => {
    seleccion.empieza(ficha());
    seleccion.fijaCantidad(1000);
    void seleccion.precioDestacado();
    await TestBed.inject(ApplicationRef).whenStable();

    expect(cotizado).not.toHaveBeenCalled();
  });
});
