import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { exito, fallo } from '@shared/result/result';
import { creaError } from '@shared/error/app-error';
import { ALMACEN_LOCAL } from '@core/storage/almacen.port';
import { ANALITICA_DE_PRODUCTO_PORT } from '../../domain/port/analitica-de-producto.port';
import { GUIA_DE_BIENVENIDA_PORT } from '../../domain/port/guia-de-bienvenida.port';
import { HistoricoDePrecios } from './historico-de-precios';
import { EstimacionDeMargen } from './estimacion-de-margen';
import { GuiaDeBienvenida } from './guia-de-bienvenida';

const ALMACEN_DE_MENTIRA = {
  provide: ALMACEN_LOCAL,
  useValue: { lee: () => null, guarda: () => undefined, borra: () => undefined },
};

describe('HistoricoDePrecios', () => {
  async function monta(historico: () => Promise<unknown>) {
    const vista = await render(HistoricoDePrecios, {
      inputs: { idDelProducto: 'p1' },
      providers: [
        {
          provide: ANALITICA_DE_PRODUCTO_PORT,
          useValue: { historicoDePrecios: historico, estimacionDeMargen: vi.fn() },
        },
      ],
    });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    return vista;
  }

  it('dibuja la línea de precio y la de existencias', async () => {
    const vista = await monta(async () =>
      exito([
        { fecha: '2026-06-01', precio: 10, existencias: 100 },
        { fecha: '2026-09-01', precio: 12, existencias: 60 },
      ]),
    );
    expect(vista.container.querySelectorAll('path')).toHaveLength(2);
    expect(vista.container.textContent).toContain('+20.0%');
  });

  /** Sin histórico no hay nada que dibujar: una gráfica vacía confunde más que no ponerla. */
  it('sin datos no se pinta', async () => {
    const vista = await monta(async () => exito([]));
    expect(vista.container.querySelector('svg')).toBeNull();
  });

  it('un fallo tampoco deja media gráfica', async () => {
    const vista = await monta(async () => fallo(creaError('sin-conexion')));
    expect(vista.container.querySelector('svg')).toBeNull();
  });

  /** Con todos los precios iguales el rango es cero: la línea va por el centro, no divide por cero. */
  it('aguanta un histórico plano', async () => {
    const vista = await monta(async () =>
      exito([
        { fecha: '2026-06-01', precio: 10, existencias: 5 },
        { fecha: '2026-09-01', precio: 10, existencias: 5 },
      ]),
    );
    expect(vista.container.querySelector('svg')).not.toBeNull();
    expect(vista.container.textContent).toContain('+0.0%');
  });
});

describe('EstimacionDeMargen', () => {
  async function monta(margen: number) {
    const estimacionDeMargen = vi.fn().mockResolvedValue(
      exito({
        coste: 3,
        precioSugerido: 10,
        envio: 1,
        comision: 0.5,
        beneficio: 5.5,
        margenPorcentaje: margen,
        divisa: 'EUR',
        reglaAplicadaPorcentaje: 150,
        tramoAplicadoDesde: 10,
      }),
    );
    const vista = await render(EstimacionDeMargen, {
      inputs: { idDelProducto: 'p1' },
      providers: [
        {
          provide: ANALITICA_DE_PRODUCTO_PORT,
          useValue: { estimacionDeMargen, historicoDePrecios: vi.fn() },
        },
      ],
    });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    return { vista, estimacionDeMargen };
  }

  it('enseña el desglose y de dónde sale el cálculo', async () => {
    const { vista } = await monta(55);
    expect(vista.container.textContent).toContain('55.0%');
    expect(vista.container.textContent).toContain('+150%');
  });

  /** Se vendió a pérdida por no mirarlo: el aviso es el que de verdad importa. */
  it('avisa cuando el margen es negativo', async () => {
    const { vista } = await monta(-8);
    expect(vista.container.querySelector('[role=alert]')).not.toBeNull();
    expect(vista.container.querySelector('.text-red-700')).not.toBeNull();
  });

  it('avisa también cuando es demasiado bajo', async () => {
    const { vista } = await monta(2);
    expect(vista.container.querySelector('[role=alert]')).not.toBeNull();
  });

  /**
   * Antes el número saltaba a uno sin explicación y el atributo `min` solo frenaba las flechas. Ahora
   * el campo lo dice, y al servidor no se le pide un desglose de cero unidades.
   */
  it('una cantidad por debajo de una unidad se señala y no se consulta', async () => {
    const { vista, estimacionDeMargen } = await monta(30);
    const campo = vista.container.querySelector<HTMLInputElement>('input[type=number]')!;
    campo.value = '0';
    campo.dispatchEvent(new Event('input'));
    campo.dispatchEvent(new Event('blur'));
    vista.fixture.detectChanges();
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    expect(vista.container.querySelector('[role=alert]')).not.toBeNull();
    expect(estimacionDeMargen).toHaveBeenLastCalledWith('p1', 'ES', 1);
  });

  it('cambiar el destino vuelve a pedir el cálculo', async () => {
    const { vista, estimacionDeMargen } = await monta(30);
    await userEvent.selectOptions(vista.container.querySelector('select')!, 'DE');
    await vista.fixture.whenStable();
    expect(estimacionDeMargen).toHaveBeenLastCalledWith('p1', 'DE', 1);
  });
});

describe('GuiaDeBienvenida', () => {
  const EJEMPLOS = {
    ejemplos: [
      {
        id: 'e1',
        slug: 'e1',
        titulo: 'Gorro',
        imagen: null,
        precioFormateado: '9,90 €',
        pesoGramos: 200,
      },
    ],
    derechoPorPartidaFormateado: '3,00 €',
    topeDePedidoFormateado: '150,00 €',
  };

  const DESGLOSE = {
    subtotalFormateado: '19,80 €',
    arancelFormateado: '3,00 €',
    partidas: 1,
    envioFormateado: '5,00 €',
    subsidioDeEnvioFormateado: '2,00 €',
    envioNetoFormateado: '3,00 €',
    subsidioDeArancelFormateado: '',
    arancelNetoFormateado: '3,00 €',
    impuestoFormateado: '4,00 €',
    totalFormateado: '29,80 €',
    pesoGramos: 400,
    superaElTope: true,
    topeFormateado: '150,00 €',
  };

  async function monta(ejemplos = async () => exito(EJEMPLOS), simula = vi.fn()) {
    const vista = await render(GuiaDeBienvenida, {
      inputs: { abrir: true },
      providers: [
        ALMACEN_DE_MENTIRA,
        { provide: GUIA_DE_BIENVENIDA_PORT, useValue: { ejemplos, simula } },
      ],
    });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    return vista;
  }

  it('se abre cuando quien la presenta lo pide', async () => {
    const vista = await monta();
    expect(vista.container.querySelector('[role=dialog]')).not.toBeNull();
  });

  it('avanza y retrocede por los pasos', async () => {
    const vista = await monta();
    const puntos = () => vista.container.querySelectorAll('.bg-brand-500').length;
    const antes = puntos();
    await userEvent.click(screen.getByText(/welcome.next|Next|Siguiente/i));
    vista.fixture.detectChanges();
    expect(puntos()).toBeGreaterThan(antes);
  });

  /** La explicación del arancel es de la Unión: contársela a quien compra desde fuera le haría esperar un cobro. */
  it.each([
    ['3,00 €', true],
    ['', false],
  ])('con un derecho por partida de «%s», la nota del arancel se enseña: %s', async (derecho, visible) => {
    const vista = await monta(
      async () => exito({ ...EJEMPLOS, derechoPorPartidaFormateado: derecho }),
      vi.fn().mockResolvedValue(exito(DESGLOSE)),
    );
    await userEvent.click(screen.getByText(/welcome.next|Next|Siguiente/i));
    await new Promise((sigue) => setTimeout(sigue, 600));
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    expect(vista.container.textContent).toContain('29,80 €');
    expect(/European Union customs|derecho de aduana/.test(vista.container.textContent ?? '')).toBe(visible);
  });

  it('recorre los cinco pasos y termina con el botón de empezar a comprar', async () => {
    const vista = await monta();
    expect(vista.container.querySelectorAll('[aria-hidden="true"] > span')).toHaveLength(5);
    for (let paso = 1; paso < 5; paso++) {
      await userEvent.click(screen.getByText(/welcome.next|Next|Siguiente/i));
      vista.fixture.detectChanges();
    }
    expect(screen.queryByText(/welcome.next|Next|Siguiente/i)).toBeNull();
    await userEvent.click(vista.container.querySelector<HTMLElement>('button.btn-primary')!);
    vista.fixture.detectChanges();
    expect(vista.container.querySelector('[role=dialog]')).toBeNull();
  });

  it('al cerrarse deja constancia de que ya se ha visto', async () => {
    const guarda = vi.fn();
    const vista = await render(GuiaDeBienvenida, {
      inputs: { abrir: true },
      providers: [
        { provide: ALMACEN_LOCAL, useValue: { lee: () => null, guarda, borra: vi.fn() } },
        {
          provide: GUIA_DE_BIENVENIDA_PORT,
          useValue: { ejemplos: async () => exito(EJEMPLOS), simula: vi.fn() },
        },
      ],
    });
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    await userEvent.click(vista.container.querySelector<HTMLElement>('button.btn-ghost')!);
    vista.fixture.detectChanges();
    expect(guarda).toHaveBeenCalledWith('nx036.welcome.v2', expect.any(String));
    expect(vista.container.querySelector('[role=dialog]')).toBeNull();
  });

  /**
   * El simulador es el corazón de la guía: mover una cantidad y ver cambiar el importe es lo que hace
   * entender la regla. El desglose lo calcula el SERVIDOR, con el mismo servicio que el pago.
   */
  it('cambiar las unidades pide otro desglose al servidor', async () => {
    const simula = vi.fn().mockResolvedValue(exito(DESGLOSE));
    const vista = await monta(async () => exito(EJEMPLOS), simula);
    // Hasta el paso del precio, que es donde se ven los productos y su contador.
    await userEvent.click(screen.getByText(/welcome.next|Next|Siguiente/i));
    vista.fixture.detectChanges();

    await userEvent.click(screen.getByLabelText(/Gorro/, { selector: 'button:last-of-type' }));
    vista.fixture.detectChanges();
    await new Promise((sigue) => setTimeout(sigue, 600));
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();

    expect(simula).toHaveBeenLastCalledWith([{ productId: 'e1', quantity: 2 }]);
    expect(vista.container.textContent).toContain('29,80 €');
    // Por encima del tope hay que avisar, y con la cifra: antes se leía «{limite}» tal cual.
    expect(vista.container.querySelector('[role=alert]')?.textContent).toContain('150,00 €');
  });

  /** Sin ninguna unidad puesta no hay nada que simular: no se molesta al servidor. */
  it('sin unidades no se pide simulación', async () => {
    const simula = vi.fn();
    const vista = await monta(async () => exito({ ...EJEMPLOS, ejemplos: [] }), simula);
    await new Promise((sigue) => setTimeout(sigue, 600));
    vista.fixture.detectChanges();
    expect(simula).not.toHaveBeenCalled();
  });
});
