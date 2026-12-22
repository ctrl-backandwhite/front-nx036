import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { exito, fallo } from '@shared/result/result';
import { creaError } from '@shared/error/app-error';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { RolDeSesion, SesionActual } from '@core/auth/sesion-actual';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import { EDICION_DE_FICHA_PORT } from '../../domain/port/edicion-de-ficha.port';
import { FichaDeProducto } from '../../domain/model/producto';
import { AccionesDeAdmin } from '../acciones-de-admin';
import { PanelDeOrigen } from './admin/panel-de-origen';
import { DesgloseEditable } from './admin/desglose-editable';
import { PaisesEditables } from './admin/paises-editables';
import { FotosDeVariante } from './admin/fotos-de-variante';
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

function ficha(cambios: Partial<FichaDeProducto> = {}): FichaDeProducto {
  return {
    id: 'p1',
    slug: 'gorro',
    titulo: 'Gorro',
    ventasMensuales: 0,
    estado: 'ACTIVE',
    precio: {},
    arancel: { centimosExtra: null, cubierto: false },
    etiquetas: [],
    origen: '1688',
    idExterno: 'EXT-1',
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

describe('PanelDeOrigen', () => {
  /**
   * El papel va como parámetro porque el bloque NO es el mismo para todos: el revisor ve el origen y
   * el enlace, pero ni «Verificado» ni el borrado. Sin sesión publicada el componente se comporta como
   * el caso más restrictivo, así que hay que decir siempre quién mira.
   */
  async function monta(
    puerto: Record<string, unknown>,
    entrada = ficha(),
    rol: RolDeSesion = 'ADMIN',
  ) {
    const cambiada = vi.fn();
    const borrada = vi.fn();
    const vista = await render(PanelDeOrigen, {
      inputs: { ficha: entrada },
      on: { cambiada, borrada },
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        { provide: EDICION_DE_FICHA_PORT, useValue: puerto },
      ],
    });
    vista.fixture.debugElement.injector.get(SesionActual).publica({
      id: 'u1',
      rol,
      nombreVisible: 'Quien mira',
      pais: 'ES',
    });
    await vista.fixture.whenStable();
    return { vista, cambiada, borrada };
  }

  it('enseña de dónde salió el producto y su código externo', async () => {
    await monta({});
    expect(screen.getByText('EXT-1')).toBeInTheDocument();
  });

  /**
   * El REVISOR ve el origen y puede corregir el enlace —es contra lo que coteja las fotos— pero no las
   * dos acciones del final. Importa que se comprueben juntas: son las dos que convertirían el rol en
   * un administrador de facto, «Verificado» porque lo decide el dueño y solo él, y el borrado porque
   * vacía el catálogo.
   */
  it('el revisor ve el origen pero no puede verificar ni borrar el producto', async () => {
    const { vista } = await monta({}, ficha(), 'REVIEWER');

    expect(screen.getByText('EXT-1')).toBeInTheDocument();
    expect(vista.container.querySelector('input[type=checkbox]')).toBeNull();
    // El de borrar es el único botón de error del bloque; se busca por ahí y no por su texto, que
    // depende del idioma cargado en la prueba.
    expect(vista.container.querySelector('button.btn-error')).toBeNull();
    // Y el enlace de origen, que sí es suyo, sigue estando.
    expect(vista.container.querySelector('button.btn-ghost')).not.toBeNull();
  });

  /** Y al administrador se le siguen dando las dos, que es de quien son. */
  it('el administrador conserva verificar y borrar', async () => {
    const { vista } = await monta({});

    expect(vista.container.querySelector('input[type=checkbox]')).not.toBeNull();
    expect(vista.container.querySelector('button.btn-error')).not.toBeNull();
  });

  /**
   * Marcar «Verificado» publica la ficha YA actualizada, no un aviso de que algo cambió.
   *
   * <p>Antes salía un `void` y la pantalla respondía volviendo a pedir el producto entero: pulsar un
   * interruptor repintaba galería, variantes, reseñas y desglose, y la vista saltaba al principio. El
   * backend responde a esta edición con el producto completo; lo que faltaba era usarlo.
   */
  it('marcar como revisado publica la ficha ya actualizada', async () => {
    const revisada = ficha({ verificado: true });
    const marcaVerificado = vi.fn().mockResolvedValue(exito(revisada));
    const { vista, cambiada } = await monta({ marcaVerificado });

    await userEvent.click(vista.container.querySelector<HTMLElement>('input[type=checkbox]')!);
    await vista.fixture.whenStable();

    expect(marcaVerificado).toHaveBeenCalledWith('p1', true);
    expect(cambiada).toHaveBeenCalledWith(revisada);
  });

  it('un fallo al guardar se cuenta', async () => {
    const marcaVerificado = vi.fn().mockResolvedValue(fallo(creaError('sin-permiso', 'no puedes')));
    const { vista, cambiada } = await monta({ marcaVerificado });
    await userEvent.click(vista.container.querySelector<HTMLElement>('input[type=checkbox]')!);
    await vista.fixture.whenStable();
    expect(cambiada).not.toHaveBeenCalled();
    expect(vista.fixture.debugElement.injector.get(AvisosStore).avisos()[0].tipo).toBe('error');
  });

  /**
   * El enlace se pide en un FORMULARIO y no en una cadena de preguntas sueltas: hay que poder revisar
   * lo pegado antes de guardar. El dominio lo valida el backend, que es quien manda.
   */
  it('editar el enlace de origen guarda lo que se teclea', async () => {
    const guardaUrlDeOrigen = vi.fn().mockResolvedValue(exito(undefined));
    const { vista, cambiada } = await monta({ guardaUrlDeOrigen });
    const dialogo = vista.fixture.debugElement.injector.get(DialogoStore);
    const botones = [...vista.container.querySelectorAll<HTMLElement>('button')];
    await userEvent.click(botones[0]);
    expect(dialogo.actual()?.clase).toBe('form');
    dialogo.cierra({ sourceUrl: 'https://detail.1688.com/offer/9.html' });
    await new Promise((sigue) => setTimeout(sigue, 0));
    await vista.fixture.whenStable();
    expect(guardaUrlDeOrigen).toHaveBeenCalledWith('p1', 'https://detail.1688.com/offer/9.html');
    expect(cambiada).toHaveBeenCalled();
  });

  /** Un guardado que no guarda nada solo gasta una petición y enseña una confirmación vacía. */
  it('sin cambio, no se llama al servidor', async () => {
    const guardaUrlDeOrigen = vi.fn();
    const { vista } = await monta(
      { guardaUrlDeOrigen },
      ficha({ urlDeOrigen: 'https://detail.1688.com/offer/1.html' }),
    );
    const dialogo = vista.fixture.debugElement.injector.get(DialogoStore);
    const botones = [...vista.container.querySelectorAll<HTMLElement>('button')];
    await userEvent.click(botones.find((b) => b.classList.contains('btn-ghost'))!);
    dialogo.cierra({ sourceUrl: 'https://detail.1688.com/offer/1.html' });
    await new Promise((sigue) => setTimeout(sigue, 0));
    await vista.fixture.whenStable();
    expect(guardaUrlDeOrigen).not.toHaveBeenCalled();
  });

  /** Borrar un producto entero no puede pasar por un descuido. */
  it('borrar el producto exige confirmación', async () => {
    const borraProducto = vi.fn().mockResolvedValue(exito(undefined));
    const { vista, borrada } = await monta({ borraProducto });
    const dialogo = vista.fixture.debugElement.injector.get(DialogoStore);
    const botones = [...vista.container.querySelectorAll<HTMLElement>('button')];
    await userEvent.click(botones.at(-1)!);
    expect(dialogo.actual()).not.toBeNull();
    dialogo.cierra(true);
    // La confirmación se resuelve por promesa: hay que dejar correr la cola antes de comprobar.
    await new Promise((sigue) => setTimeout(sigue, 0));
    await vista.fixture.whenStable();
    expect(borraProducto).toHaveBeenCalledWith('p1');
    expect(borrada).toHaveBeenCalled();
  });
});

describe('PaisesEditables', () => {
  async function monta(respuesta: unknown = exito(ficha({ paisesConStock: ['CN', 'ES'] }))) {
    document.cookie = 'nx036-locale=es';
    const guardaPaises = vi.fn().mockResolvedValue(respuesta);
    const cambiada = vi.fn();
    const vista = await render(PaisesEditables, {
      inputs: { ficha: ficha({ paisesConStock: ['CN'] }) },
      on: { cambiada },
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        { provide: EDICION_DE_FICHA_PORT, useValue: { guardaPaises } },
      ],
    });
    const boton = (texto: string) => screen.getByText(texto, { selector: 'button' });
    return {
      guardaPaises,
      cambiada,
      boton,
      guarda: () => boton('Guardar'),
      espana: () => vista.container.querySelector<HTMLInputElement>('input[value=ES]')!,
    };
  }

  it('guarda los que quedan marcados y devuelve la ficha para pintarla sin recargar', async () => {
    const { guardaPaises, cambiada, guarda, espana } = await monta();
    expect(guarda()).toBeDisabled();
    await userEvent.click(espana());
    await userEvent.click(guarda());
    expect(guardaPaises).toHaveBeenCalledWith('p1', ['CN', 'ES']);
    expect(cambiada).toHaveBeenCalledWith(expect.objectContaining({ paisesConStock: ['CN', 'ES'] }));
  });

  it('todos y ninguno también se guardan', async () => {
    const { guardaPaises, guarda, boton } = await monta();
    await userEvent.click(boton('Marcar todos'));
    await userEvent.click(guarda());
    expect(guardaPaises.mock.lastCall![1]).toHaveLength(249);
    await userEvent.click(boton('Quitar todos'));
    await userEvent.click(guarda());
    expect(guardaPaises).toHaveBeenLastCalledWith('p1', []);
  });

  it('si falla no da el cambio por hecho', async () => {
    const { cambiada, guarda, espana } = await monta(fallo(creaError('conflicto', 'No se pudo')));
    await userEvent.click(espana());
    await userEvent.click(guarda());
    expect(cambiada).not.toHaveBeenCalled();
    expect(guarda()).toBeEnabled();
  });
});

describe('DesgloseEditable', () => {
  /** Lo que ahora devuelve el backend: la ficha ya recalculada, que es lo que evita recargar. */
  const FICHA_RECALCULADA = ficha({ precio: { formateado: '99,00 €' } });

  async function monta(
    guarda = vi.fn().mockResolvedValue(exito(FICHA_RECALCULADA)),
    hereda = vi.fn().mockResolvedValue(exito(FICHA_RECALCULADA)),
  ) {
    const cambiado = vi.fn();
    const vista = await render(DesgloseEditable, {
      inputs: {
        idDelProducto: 'p1',
        total: '12,00 €',
        desglose: {
          baseFormateado: '8,00 €',
          margenInternoFormateado: '2,00 €',
          margenInternoPct: 39,
          recargoFormateado: '1,00 €',
          recargoPct: 7.5,
          subsidioDeEnvioFormateado: '1,00 €',
          subsidioDeEnvioCny: 7,
          precioBaseFormateado: '12,00 €',
          margenDeGananciaFormateado: '3,60 €',
          gananciaFormateada: '6,60 €',
          // Etiquetado con valor PROPIO; el reempaquetado hereda el global (valor propio nulo).
          etiquetadoFormateado: '0,07 €',
          etiquetadoCny: 0.5,
          reempaquetadoFormateado: '0,28 €',
          reempaquetadoCny: null,
        },
      },
      on: { cambiado },
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        {
          provide: EDICION_DE_FICHA_PORT,
          useValue: { guardaImporte: guarda, heredaServicioDeAlmacen: hereda },
        },
      ],
    });
    return { vista, guarda, hereda, cambiado };
  }

  /** La fila por su ROTULO: el orden de los importes cambia y buscar por posición se rompe solo. */
  function filaDe(vista: { container: HTMLElement }, rotulo: string): HTMLElement {
    const fila = [...vista.container.querySelectorAll<HTMLElement>('.cursor-pointer')].find((f) =>
      f.textContent?.trim().startsWith(rotulo),
    );
    expect(fila, `no hay fila editable rotulada «${rotulo}»`).toBeTruthy();
    return fila!;
  }

  /**
   * Los servicios de almacén: «(global)» solo en el que hereda, y «Heredar global» solo en el que tiene
   * valor propio. El editable sale en CNY como los subsidios y manda solo su campo.
   */
  it('etiquetado y reempaquetado: marca el heredado y deja volver a heredar', async () => {
    document.cookie = 'nx036-locale=es; Path=/';
    const { vista, guarda, hereda, cambiado } = await monta();
    const etiquetado = filaDe(vista, 'Etiquetado');
    const reempaquetado = filaDe(vista, 'Reempaquetado');
    expect(etiquetado.textContent).toContain('0,07 €');
    expect(etiquetado.textContent).not.toContain('(global)');
    expect(reempaquetado.textContent).toContain('0,28 €');
    expect(reempaquetado.textContent).toContain('(global)');
    expect(reempaquetado.querySelector('[data-testid=servicio-hereda]')).toBeNull();

    await userEvent.dblClick(etiquetado);
    vista.fixture.detectChanges();
    const campo = vista.container.querySelector<HTMLInputElement>('input[type=number]')!;
    expect(campo.value).toBe('0.5');
    await userEvent.clear(campo);
    await userEvent.type(campo, '1.5{enter}');
    await vista.fixture.whenStable();
    expect(guarda).toHaveBeenCalledWith('p1', 'etiquetadoCny', 1.5);

    vista.fixture.detectChanges();
    await userEvent.click(
      filaDe(vista, 'Etiquetado').querySelector<HTMLElement>('[data-testid=servicio-hereda]')!,
    );
    await vista.fixture.whenStable();
    expect(hereda).toHaveBeenCalledWith('p1', 'etiquetado');
    expect(cambiado).toHaveBeenCalledTimes(2);
  });

  it('si volver a heredar falla, avisa y no emite la ficha', async () => {
    document.cookie = 'nx036-locale=es; Path=/';
    const hereda = vi.fn().mockResolvedValue(fallo(creaError('sin-conexion', 'no se pudo')));
    const { vista, cambiado } = await monta(undefined, hereda);
    await userEvent.click(
      filaDe(vista, 'Etiquetado').querySelector<HTMLElement>('[data-testid=servicio-hereda]')!,
    );
    await vista.fixture.whenStable();
    expect(hereda).toHaveBeenCalled();
    expect(cambiado).not.toHaveBeenCalled();
  });

  it('enseña los conceptos y el total', async () => {
    const { vista } = await monta();
    expect(vista.container.textContent).toContain('8,00 €');
    expect(vista.container.textContent).toContain('12,00 €');
  });

  /**
   * EL PRECIO BASE Y EL MARGEN DE GANANCIA, que son las dos cifras con las que se decide una campaña.
   *
   * <p>El precio base es el suelo: una campaña puede comerse el margen entero y de ahí no baja. Sin
   * las dos a la vista, quien configura una promoción no sabe cuánto recorrido tiene en esta ficha —y
   * hasta el 27-sep-2026 el margen ni siquiera se veía: venía sumado dentro de la línea «Base»—.
   *
   * <p>Los dos los compone el BACKEND. Aquí se comprueba que se pintan, no que se sumen: sumar
   * importes ya redondeados en el cliente es como se acaba enseñando un total que no es el cobrado.
   */
  it('enseña el precio base y el margen de ganancia', async () => {
    const { vista } = await monta();

    expect(vista.container.textContent).toContain('12,00 €');
    expect(vista.container.textContent).toContain('3,60 €');
    expect(vista.container.textContent).toContain('6,60 €');
  });

  /** Se manda SOLO el campo que se toca: enviar los tres pisaría la otra bolsa de subsidio. */
  it('el doble clic edita un importe y guarda solo ese campo', async () => {
    document.cookie = 'nx036-locale=es; Path=/';
    const { vista, guarda, cambiado } = await monta();
    await userEvent.dblClick(filaDe(vista, 'Recargo'));
    vista.fixture.detectChanges();
    const campo = vista.container.querySelector<HTMLInputElement>('input[type=number]')!;
    await userEvent.clear(campo);
    await userEvent.type(campo, '9.5{enter}');
    await vista.fixture.whenStable();
    expect(guarda).toHaveBeenCalledWith('p1', 'surchargePct', 9.5);
    expect(cambiado).toHaveBeenCalled();
  });

  /**
   * El IVA, editable desde la ficha (23-sep-2026).
   *
   * <p>Salía como línea fija, de solo lectura, y era el único importe del desglose que no se podía
   * corregir aquí; hasta entonces la única salida era reenviar la ficha entera por el importador.
   *
   * <p>Desde el 25-sep-2026 esta fila es el MARGEN INTERNO y se guarda en porcentaje. Antes decía
   * «IVA» y guardaba un importe en yuanes que nunca fue el IVA de China —ese es el 13 %—: valía el
   * 50 % exacto de la base en todo el catálogo, o sea margen nuestro con otro nombre.
   */
  it('el margen interno también se edita, y se guarda como porcentaje', async () => {
    document.cookie = 'nx036-locale=es; Path=/';
    const { vista, guarda } = await monta();
    await userEvent.dblClick(filaDe(vista, 'Margen interno'));
    vista.fixture.detectChanges();

    const campo = vista.container.querySelector<HTMLInputElement>('input[type=number]')!;
    // Arranca con el valor CRUDO —el porcentaje—, no con el importe formateado: es lo que se guarda.
    expect(campo.value).toBe('39');
    await userEvent.clear(campo);
    await userEvent.type(campo, '5.25{enter}');
    await vista.fixture.whenStable();

    expect(guarda).toHaveBeenCalledWith('p1', 'margenInternoPct', 5.25);
  });

  /**
   * El equivalente TÁCTIL del doble clic.
   *
   * <p>Estos tres importes deciden el precio de venta, y hasta ahora solo se podían tocar con un doble
   * clic. En una pantalla táctil ese gesto no existe —el doble toque lo interpreta el navegador como
   * ampliar—, así que desde el móvil o una tableta no había manera de corregir un recargo. El lápiz lo
   * arregla y, de paso, deja la edición al alcance del teclado: un div con doble clic no lo estaba.
   */
  it('el lápiz abre el mismo campo, sin doble clic', async () => {
    // El rótulo del botón sale del diccionario, así que se fija el idioma: sin cookie, el navegador de
    // pruebas pide inglés y la búsqueda dependería de la máquina donde se ejecute.
    document.cookie = 'nx036-locale=es; Path=/';
    const { vista, guarda } = await monta();

    const lapiz = vista.container.querySelector<HTMLElement>(
      'button[aria-label="Editar: Recargo"]',
    );
    expect(lapiz, 'no hay botón de editar en la fila del recargo').not.toBeNull();
    await userEvent.click(lapiz!);
    vista.fixture.detectChanges();

    const campo = vista.container.querySelector<HTMLInputElement>('input[type=number]')!;
    await userEvent.clear(campo);
    await userEvent.type(campo, '4{enter}');
    await vista.fixture.whenStable();

    expect(guarda).toHaveBeenCalledWith('p1', 'surchargePct', 4);
  });

  /**
   * Lo que sustituye a la recarga.
   *
   * <p>Antes esto avisaba «algo cambió» y la pantalla respondía volviendo a pedir la ficha ENTERA: se
   * repintaban la galería, las variantes, las reseñas y el desglose para enterarse de un número, y la
   * página daba un salto. El backend ya contestaba con el producto recalculado —el total cambia al
   * tocar el recargo o una subvención— y aquí se descartaba.
   */
  it('al guardar sale la ficha recalculada, no un simple aviso', async () => {
    // El rótulo del lápiz sale del diccionario: sin cookie, el navegador de pruebas pide inglés.
    document.cookie = 'nx036-locale=es; Path=/';
    const { vista, cambiado } = await monta();

    const lapices = [
      ...vista.container.querySelectorAll<HTMLElement>('button[aria-label^="Editar"]'),
    ];
    await userEvent.click(lapices[0]);
    vista.fixture.detectChanges();
    const campo = vista.container.querySelector<HTMLInputElement>('input[type=number]')!;
    await userEvent.clear(campo);
    await userEvent.type(campo, '4{enter}');
    await vista.fixture.whenStable();

    expect(cambiado).toHaveBeenCalledWith(FICHA_RECALCULADA);
  });

  /** Un subsidio en negativo cobraría de más: no se manda. */
  it('un importe imposible no llega al servidor', async () => {
    const { vista, guarda } = await monta();
    const filas = [...vista.container.querySelectorAll<HTMLElement>('.cursor-pointer')];
    await userEvent.dblClick(filas[0]);
    vista.fixture.detectChanges();
    const campo = vista.container.querySelector<HTMLInputElement>('input[type=number]')!;
    await userEvent.clear(campo);
    await userEvent.type(campo, '-3{enter}');
    await vista.fixture.whenStable();
    expect(guarda).not.toHaveBeenCalled();
  });
});

describe('FotosDeVariante', () => {
  const conColores = ficha({
    imagenes: [{ id: 'i1', direccion: 'https://cdn/O1CN01aaa.jpg', posicion: 0, papel: 'MAIN' }],
    ejesDeVariante: [
      {
        id: 'color',
        nombreZh: '颜色',
        nombre: 'Color',
        posicion: 0,
        valores: [
          {
            id: 'v1',
            valorZh: '黑色',
            valor: 'Negro',
            imagen: 'https://cdn/O1CN01aaa.cib.jpg',
            posicion: 0,
          },
          {
            id: 'v2',
            valorZh: '红色',
            valor: 'Rojo',
            imagen: 'https://cdn/O1CN01bbb.jpg',
            posicion: 1,
          },
        ],
      },
    ],
  });

  /** Solo las que FALTAN: ofrecer una que ya está solo lleva a duplicarla. */
  it('ofrece únicamente las fotos que no están ya en la galería', async () => {
    const vista = await render(FotosDeVariante, { inputs: { ficha: conColores } });
    const fotos = vista.container.querySelectorAll('img');
    expect(fotos).toHaveLength(1);
    expect(fotos[0]).toHaveAttribute('src', 'https://cdn/O1CN01bbb.jpg');
  });

  it('sin fotos pendientes no ocupa sitio', async () => {
    const vista = await render(FotosDeVariante, { inputs: { ficha: ficha() } });
    expect(vista.container.textContent?.trim()).toBe('');
  });
});

describe('AccionesDeAdmin', () => {
  /** Cada gesto sigue el mismo guion: confirmar, ejecutar, avisar y recargar. */
  it('sin confirmar no se borra nada', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        AccionesDeAdmin,
        { provide: EDICION_DE_FICHA_PORT, useValue: {} },
      ],
    });
    const acciones = TestBed.inject(AccionesDeAdmin);
    const alTerminar = vi.fn();
    const gesto = acciones.borraImagen('i1', alTerminar);
    await new Promise((sigue) => setTimeout(sigue, 0));
    TestBed.inject(DialogoStore).cierra(false);
    await gesto;
    expect(alTerminar).not.toHaveBeenCalled();
  });

  it('al confirmar, borra y recarga', async () => {
    const borraImagen = vi.fn().mockResolvedValue(exito(undefined));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        AccionesDeAdmin,
        { provide: EDICION_DE_FICHA_PORT, useValue: { borraImagen } },
      ],
    });
    const acciones = TestBed.inject(AccionesDeAdmin);
    const alTerminar = vi.fn();
    const gesto = acciones.borraImagen('i1', alTerminar);
    await new Promise((sigue) => setTimeout(sigue, 0));
    TestBed.inject(DialogoStore).cierra(true);
    await gesto;
    expect(borraImagen).toHaveBeenCalledWith('i1');
    expect(alTerminar).toHaveBeenCalled();
  });

  it('reordenar no pide confirmación: se ve al vuelo', async () => {
    const reordenaImagenes = vi.fn().mockResolvedValue(exito(undefined));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        AccionesDeAdmin,
        { provide: EDICION_DE_FICHA_PORT, useValue: { reordenaImagenes } },
      ],
    });
    const alTerminar = vi.fn();
    await TestBed.inject(AccionesDeAdmin).reordena('p1', ['b', 'a'], alTerminar);
    expect(reordenaImagenes).toHaveBeenCalledWith('p1', ['b', 'a']);
    expect(alTerminar).toHaveBeenCalled();
  });

  it('copiar una foto de variante avisa del resultado', async () => {
    const anadeImagen = vi.fn().mockResolvedValue(fallo(creaError('conflicto', 'ya está')));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        AccionesDeAdmin,
        { provide: EDICION_DE_FICHA_PORT, useValue: { anadeImagen } },
      ],
    });
    const alTerminar = vi.fn();
    await TestBed.inject(AccionesDeAdmin).copiaFotoDeVariante('p1', 'foto.jpg', alTerminar);
    expect(alTerminar).not.toHaveBeenCalled();
    expect(TestBed.inject(AvisosStore).avisos()[0].tipo).toBe('error');
  });

  it('quitar el vídeo y borrar una variante también piden confirmación', async () => {
    const borraVideo = vi.fn().mockResolvedValue(exito(undefined));
    const borraValorDeVariante = vi.fn().mockResolvedValue(exito(undefined));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        AccionesDeAdmin,
        { provide: EDICION_DE_FICHA_PORT, useValue: { borraVideo, borraValorDeVariante } },
      ],
    });
    const acciones = TestBed.inject(AccionesDeAdmin);
    const dialogo = TestBed.inject(DialogoStore);
    const alTerminar = vi.fn();

    const quitarVideo = acciones.borraVideo('p1', alTerminar);
    await new Promise((sigue) => setTimeout(sigue, 0));
    dialogo.cierra(true);
    await quitarVideo;

    const quitarVariante = acciones.borraVariante('vv1', alTerminar);
    await new Promise((sigue) => setTimeout(sigue, 0));
    dialogo.cierra(true);
    await quitarVariante;

    expect(borraVideo).toHaveBeenCalledWith('p1');
    expect(borraValorDeVariante).toHaveBeenCalledWith('vv1');
    expect(alTerminar).toHaveBeenCalledTimes(2);
  });

  /**
   * Marcar cuatro cosas y pulsar «eliminar seleccionadas» tiene que preguntar UNA vez, no dos —una por
   * las fotos y otra por el vídeo—. Y el vídeo va al final, para que un fallo suyo no impida quitar
   * las fotos.
   */
  it('quita las fotos y el vídeo con una sola pregunta', async () => {
    const borraImagenes = vi.fn().mockResolvedValue(exito(['i1', 'i2']));
    const borraVideo = vi.fn().mockResolvedValue(exito(undefined));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        AccionesDeAdmin,
        { provide: EDICION_DE_FICHA_PORT, useValue: { borraImagenes, borraVideo } },
      ],
    });
    const acciones = TestBed.inject(AccionesDeAdmin);
    const fotosFuera = vi.fn();
    const videoFuera = vi.fn();

    const gesto = acciones.borraSeleccion('p1', ['i1', 'i2'], true, fotosFuera, videoFuera);
    await new Promise((sigue) => setTimeout(sigue, 0));
    TestBed.inject(DialogoStore).cierra(true);
    await gesto;

    // UNA petición con las dos, no una por foto: cada borrado individual reindexa el producto
    // entero, y por eso vaciar una tira de doce imágenes tardaba.
    expect(borraImagenes).toHaveBeenCalledTimes(1);
    expect(borraImagenes).toHaveBeenCalledWith('p1', ['i1', 'i2']);
    expect(borraVideo).toHaveBeenCalledWith('p1');
    expect(fotosFuera).toHaveBeenCalledWith(['i1', 'i2']);
    expect(videoFuera).toHaveBeenCalled();
  });

  /** Sin vídeo marcado no se toca el vídeo: es el camino de siempre. */
  it('sin el vídeo marcado no lo borra', async () => {
    const borraImagenes = vi.fn().mockResolvedValue(exito(['i1']));
    const borraVideo = vi.fn();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ...APLICACION_DEL_CATALOGO,
        CESTA_DE_OTRO_CONTEXTO,
        AccionesDeAdmin,
        { provide: EDICION_DE_FICHA_PORT, useValue: { borraImagenes, borraVideo } },
      ],
    });
    const acciones = TestBed.inject(AccionesDeAdmin);

    const gesto = acciones.borraSeleccion('p1', ['i1'], false, vi.fn(), vi.fn());
    await new Promise((sigue) => setTimeout(sigue, 0));
    TestBed.inject(DialogoStore).cierra(true);
    await gesto;

    expect(borraVideo).not.toHaveBeenCalled();
  });
});
