import { render, screen } from '@testing-library/angular';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import { AppError, creaError } from '@shared/error/app-error';
import { Result, exito, fallo } from '@shared/result/result';
import {
  EstadoDeRegistro,
  PaginaDeRegistros,
  RegistroDeAlmacen,
  RegistroDeLaBandeja,
} from '../../../domain/logistica/model/registro-almacen';
import {
  CancelaRegistroDeAlmacen,
  ConsultaRegistrosDeAlmacen,
  EnviaRegistroDeAlmacen,
  RedetectaRegistroDeAlmacen,
} from '../../../application/logistica/use-case/gestiona-registro-almacen.use-case';
import { BandejaDeAlmacen } from './bandeja-de-almacen';

function registro(parcial: Partial<RegistroDeLaBandeja> = {}): RegistroDeLaBandeja {
  return {
    pedidoId: 'o1',
    numeroDePedido: 'NX-2001',
    estado: 'PENDING',
    tipoDeServicio: '更换包装',
    numeroYt: 'YT123',
    numerosNacionales: ['SF1', 'SF2'],
    borrador: false,
    intentos: 0,
    requiereAtencion: false,
    diasPendiente: 1,
    ...parcial,
  };
}

interface Opciones {
  registros?: readonly RegistroDeLaBandeja[];
  /** Respuesta de la carga; si falta, la bandeja carga `registros`. */
  carga?: Result<PaginaDeRegistros, AppError>;
  activa?: boolean;
  envio?: Result<RegistroDeAlmacen, AppError>;
  cancelacion?: Result<RegistroDeAlmacen, AppError>;
}

async function monta(opciones: Opciones = {}) {
  const consulta = {
    bandeja: vi.fn(async (): Promise<Result<PaginaDeRegistros, AppError>> => {
      if (opciones.carga) {
        return opciones.carga;
      }
      const items = opciones.registros ?? [registro()];
      return exito({ items, pagina: 0, tamano: 20, total: items.length, totalPaginas: 1 });
    }),
  };
  const envio = { ejecuta: vi.fn(async (_id: string) => opciones.envio ?? exito(registro({ estado: 'REGISTERED' }))) };
  const cancelacion = {
    ejecuta: vi.fn(
      async (_id: string, _motivo: string) =>
        opciones.cancelacion ?? exito(registro({ estado: 'CANCELLED' })),
    ),
  };
  const redeteccion = { ejecuta: vi.fn(async (_id: string) => exito(undefined)) };
  const cambia = vi.fn();

  const vista = await render(BandejaDeAlmacen, {
    inputs: { activa: opciones.activa ?? true },
    on: { cambia },
    providers: [
      AvisosStore,
      DialogoStore,
      { provide: ConsultaRegistrosDeAlmacen, useValue: consulta },
      { provide: EnviaRegistroDeAlmacen, useValue: envio },
      { provide: CancelaRegistroDeAlmacen, useValue: cancelacion },
      { provide: RedetectaRegistroDeAlmacen, useValue: redeteccion },
    ],
  });
  const asienta = async () => {
    await new Promise((sigue) => setTimeout(sigue, 0));
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
  };
  await asienta();

  const pantalla = vista.fixture.componentInstance as unknown as Record<
    string,
    (...args: never[]) => Promise<void> | void
  >;
  return {
    vista,
    asienta,
    pantalla,
    consulta,
    envio,
    cancelacion,
    redeteccion,
    cambia,
    avisos: vista.fixture.debugElement.injector.get(AvisosStore),
    dialogo: vista.fixture.debugElement.injector.get(DialogoStore),
  };
}

describe('BandejaDeAlmacen', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('entra filtrada por PENDING y pinta pedido, servicio con coste, YT y números nacionales', async () => {
    const { consulta } = await monta();

    expect(consulta.bandeja).toHaveBeenCalledWith(
      expect.objectContaining({ estado: 'PENDING', pagina: 0 }),
    );
    expect(screen.getByText('NX-2001')).toBeInTheDocument();
    expect(screen.getByText(/Un bulto \(reempaquetado\) · 2 CNY/)).toBeInTheDocument();
    expect(screen.getByText('YT123')).toBeInTheDocument();
    expect(screen.getByText('SF1, SF2')).toBeInTheDocument();
  });

  /* En PRE (6-dic-2026) la API respondía 500 y la bandeja se pintaba vacía, «No hay pedidos del almacén en
   * este estado», con el primer pedido real esperando a que alguien pulsara Enviar. Un fallo no es vacío. */
  it('si la carga falla lo dice, en vez de aparentar que no hay pedidos', async () => {
    const { avisos } = await monta({ carga: fallo(creaError('error-del-servidor', 'Error interno')) });

    expect(avisos.avisos().at(-1)).toMatchObject({ tipo: 'error' });
    expect(screen.queryByText(/No hay pedidos del almacén en este estado/)).toBeNull();
    expect(screen.getByText(/No se pudo cargar|Could not load/)).toBeInTheDocument();
  });

  it('la consolidación cuesta 5 CNY', async () => {
    await monta({ registros: [registro({ tipoDeServicio: '多个快递一个YT单' })] });
    expect(screen.getByText(/Consolidación de varios paquetes · 5 CNY/)).toBeInTheDocument();
  });

  describe('botones por estado', () => {
    const casos: [EstadoDeRegistro, string[]][] = [
      ['PENDING', ['Enviar', 'Cancelar']],
      ['FAILED', ['Reintentar', 'Cancelar']],
      ['DRAFT', ['Cancelar']],
      ['REGISTERED', ['Cancelar']],
      ['CANCELLED', ['Volver a detectar']],
    ];
    it.each(casos)('%s ofrece %j', async (estado, nombres) => {
      await monta({ registros: [registro({ estado })] });
      const fila = screen.getByText('NX-2001').closest('tr') as HTMLElement;
      const botones = Array.from(fila.querySelectorAll('button')).map((b) => b.textContent?.trim());
      expect(botones).toEqual(nombres);
    });

    it.each(['SUBMITTING', 'UNCERTAIN'] as EstadoDeRegistro[])(
      '%s no tiene botones y dice que está en curso',
      async (estado) => {
        await monta({ registros: [registro({ estado })] });
        const fila = screen.getByText('NX-2001').closest('tr') as HTMLElement;
        expect(fila.querySelectorAll('button')).toHaveLength(0);
        expect(screen.getByText('En curso / comprobando')).toBeInTheDocument();
      },
    );
  });

  it('con la API apagada lo dice y oculta TODOS los botones de acción', async () => {
    await monta({ activa: false, registros: [registro(), registro({ pedidoId: 'o2', estado: 'CANCELLED' })] });

    expect(screen.getByRole('status')).toHaveTextContent(/apagado/);
    expect(screen.queryByRole('button', { name: 'Enviar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Volver a detectar' })).toBeNull();
  });

  it('resalta el pedido que requiere atención y el que no, no', async () => {
    await monta({
      registros: [
        registro({ requiereAtencion: true, diasPendiente: 5 }),
        registro({ pedidoId: 'o2', numeroDePedido: 'NX-2002', diasPendiente: 1 }),
      ],
    });
    const rojo = screen.getByText(/5 días/);
    expect(rojo.className).toContain('text-error');
    expect(screen.getByText(/1 días/).className).not.toContain('text-error');
  });

  it('muestra el último error y el motivo de cancelación', async () => {
    await monta({
      registros: [
        registro({ estado: 'FAILED', error: 'YT duplicado' }),
        registro({ pedidoId: 'o2', numeroDePedido: 'NX-2002', estado: 'CANCELLED', motivoDeCancelacion: 'Pedido repetido' }),
      ],
    });
    expect(screen.getByText('YT duplicado')).toBeInTheDocument();
    expect(screen.getByText('Pedido repetido')).toBeInTheDocument();
  });

  it('filtrar por estado recarga desde la primera página', async () => {
    const { pantalla, consulta, asienta } = await monta();
    consulta.bandeja.mockClear();

    pantalla['filtra']('FAILED' as never);
    await asienta();

    expect(consulta.bandeja).toHaveBeenCalledWith(
      expect.objectContaining({ estado: 'FAILED', pagina: 0 }),
    );
  });

  describe('enviar', () => {
    it('pide confirmación con el diálogo propio y NO envía si se rechaza', async () => {
      const { pantalla, envio, dialogo, asienta } = await monta();

      const enCurso = pantalla['pulsa'](registro() as never, 'send' as never);
      await asienta();
      expect(dialogo.actual()?.clase).toBe('confirm');
      expect(dialogo.actual()?.mensaje).toContain('NX-2001');
      dialogo.cierra(false);
      await enCurso;

      expect(envio.ejecuta).not.toHaveBeenCalled();
    });

    it('confirmado, envía, avisa y recarga la bandeja y la página', async () => {
      const { pantalla, envio, dialogo, consulta, cambia, avisos, asienta } = await monta();
      consulta.bandeja.mockClear();

      const enCurso = pantalla['pulsa'](registro() as never, 'send' as never);
      await asienta();
      dialogo.cierra(true);
      await enCurso;

      expect(envio.ejecuta).toHaveBeenCalledWith('o1');
      expect(avisos.avisos().at(-1)).toMatchObject({ tipo: 'success', mensaje: 'Orden registrada en el almacén.' });
      expect(consulta.bandeja).toHaveBeenCalled();
      expect(cambia).toHaveBeenCalled();
    });

    it('un borrador se anuncia como borrador', async () => {
      const { pantalla, dialogo, avisos, asienta } = await monta({
        envio: exito(registro({ estado: 'DRAFT', borrador: true })),
      });
      const enCurso = pantalla['pulsa'](registro() as never, 'send' as never);
      await asienta();
      dialogo.cierra(true);
      await enCurso;
      expect(avisos.avisos().at(-1)?.mensaje).toBe('Orden creada como borrador en el almacén.');
    });

    /** Un rechazo del almacén NO es un error HTTP: llega como registro FAILED. */
    it('un FAILED devuelto se enseña como error con el motivo del almacén', async () => {
      const { pantalla, dialogo, avisos, asienta } = await monta({
        envio: exito(registro({ estado: 'FAILED', error: 'YT duplicado' })),
      });
      const enCurso = pantalla['pulsa'](registro() as never, 'send' as never);
      await asienta();
      dialogo.cierra(true);
      await enCurso;
      expect(avisos.avisos().at(-1)).toMatchObject({
        tipo: 'error',
        mensaje: 'El almacén rechazó la orden: YT duplicado',
      });
    });

    it('un 422 con texto del servidor enseña ese texto', async () => {
      const { pantalla, dialogo, avisos, asienta } = await monta({
        envio: fallo(creaError('peticion-invalida', 'Ya no está pendiente', { codigo: 'PACK_ORDER_NOT_PENDING' })),
      });
      const enCurso = pantalla['pulsa'](registro() as never, 'send' as never);
      await asienta();
      dialogo.cierra(true);
      await enCurso;
      expect(avisos.avisos().at(-1)?.mensaje).toBe('Ya no está pendiente');
    });

    it('un 422 sin texto se explica por su código, y uno desconocido con el genérico', async () => {
      const { pantalla, dialogo, avisos, asienta } = await monta({
        envio: fallo(creaError('peticion-invalida', '', { codigo: 'PACK_ORDER_API_DISABLED' })),
      });
      const enCurso = pantalla['pulsa'](registro() as never, 'send' as never);
      await asienta();
      dialogo.cierra(true);
      await enCurso;
      expect(avisos.avisos().at(-1)?.mensaje).toBe('El registro por API está apagado.');
    });

    it('un código desconocido cae en el mensaje genérico', async () => {
      const otra = await monta({ envio: fallo(creaError('error-del-servidor', '', { codigo: 'RARO' })) });
      const enCurso2 = otra.pantalla['pulsa'](registro() as never, 'send' as never);
      await otra.asienta();
      otra.dialogo.cierra(true);
      await enCurso2;
      expect(otra.avisos.avisos().at(-1)?.mensaje).toBe(
        'No se pudo completar la operación con el almacén.',
      );
    });
  });

  describe('cancelar', () => {
    it('cerrar el diálogo del motivo no cancela nada', async () => {
      const { pantalla, cancelacion, dialogo, asienta } = await monta();
      const enCurso = pantalla['pulsa'](registro() as never, 'cancel' as never);
      await asienta();
      dialogo.cierra(null);
      await enCurso;
      expect(cancelacion.ejecuta).not.toHaveBeenCalled();
    });

    it('el motivo es obligatorio y entre 3 y 200: uno corto se vuelve a pedir conservando lo escrito', async () => {
      const { pantalla, cancelacion, dialogo, avisos, asienta } = await monta();

      const enCurso = pantalla['pulsa'](registro() as never, 'cancel' as never);
      await asienta();
      expect(dialogo.actual()?.campos?.[0].obligatorio).toBe(true);
      dialogo.cierra({ motivo: 'ab' });
      await asienta();

      expect(cancelacion.ejecuta).not.toHaveBeenCalled();
      expect(avisos.avisos().at(-1)?.mensaje).toBe('El motivo debe tener entre 3 y 200 caracteres.');
      expect(dialogo.actual()?.campos?.[0].valorInicial).toBe('ab');

      dialogo.cierra({ motivo: '  Pedido repetido  ' });
      await enCurso;
      expect(cancelacion.ejecuta).toHaveBeenCalledWith('o1', 'Pedido repetido');
    });

    it('un motivo de más de 200 caracteres tampoco pasa', async () => {
      const { pantalla, cancelacion, dialogo, asienta } = await monta();
      const enCurso = pantalla['pulsa'](registro() as never, 'cancel' as never);
      await asienta();
      dialogo.cierra({ motivo: 'x'.repeat(201) });
      await asienta();
      expect(cancelacion.ejecuta).not.toHaveBeenCalled();
      dialogo.cierra(null);
      await enCurso;
    });

    it('DRAFT/REGISTERED avisan de que se anula también en el almacén; PENDING, no', async () => {
      const { pantalla, dialogo, asienta } = await monta();

      const a = pantalla['pulsa'](registro({ estado: 'REGISTERED' }) as never, 'cancel' as never);
      await asienta();
      expect(dialogo.actual()?.mensaje).toBe('Esta orden ya está en el almacén: se anulará también allí.');
      dialogo.cierra(null);
      await a;

      const b = pantalla['pulsa'](registro({ estado: 'PENDING' }) as never, 'cancel' as never);
      await asienta();
      expect(dialogo.actual()?.mensaje).toBe('Se descartará en el panel. Nada se ha enviado al almacén.');
      dialogo.cierra(null);
      await b;
    });

    it('el rechazo del almacén (PACK_ORDER_CANCEL_REJECTED) se enseña como error', async () => {
      const { pantalla, dialogo, avisos, cambia, asienta } = await monta({
        cancelacion: fallo(creaError('peticion-invalida', '', { codigo: 'PACK_ORDER_CANCEL_REJECTED' })),
      });
      const enCurso = pantalla['pulsa'](registro({ estado: 'REGISTERED' }) as never, 'cancel' as never);
      await asienta();
      dialogo.cierra({ motivo: 'Duplicado' });
      await enCurso;
      expect(avisos.avisos().at(-1)).toMatchObject({ tipo: 'error' });
      expect(avisos.avisos().at(-1)?.mensaje).toContain('El almacén no deja anular');
      expect(cambia).toHaveBeenCalled();
    });

    it('cancelado con éxito, avisa y recarga', async () => {
      const { pantalla, dialogo, avisos, cambia, asienta } = await monta();
      const enCurso = pantalla['pulsa'](registro() as never, 'cancel' as never);
      await asienta();
      dialogo.cierra({ motivo: 'Duplicado' });
      await enCurso;
      expect(avisos.avisos().at(-1)).toMatchObject({ tipo: 'success', mensaje: 'Registro cancelado.' });
      expect(cambia).toHaveBeenCalled();
    });
  });

  describe('volver a detectar', () => {
    it('confirma y borra el registro cancelado', async () => {
      const { pantalla, redeteccion, dialogo, avisos, asienta } = await monta();
      const enCurso = pantalla['pulsa'](registro({ estado: 'CANCELLED' }) as never, 'reset' as never);
      await asienta();
      dialogo.cierra(true);
      await enCurso;
      expect(redeteccion.ejecuta).toHaveBeenCalledWith('o1');
      expect(avisos.avisos().at(-1)?.tipo).toBe('success');
    });

    it('sin confirmar no hace nada', async () => {
      const { pantalla, redeteccion, dialogo, asienta } = await monta();
      const enCurso = pantalla['pulsa'](registro({ estado: 'CANCELLED' }) as never, 'reset' as never);
      await asienta();
      dialogo.cierra(false);
      await enCurso;
      expect(redeteccion.ejecuta).not.toHaveBeenCalled();
    });
  });

  it('con la API apagada, pulsar no ejecuta nada aunque se fuerce', async () => {
    const { pantalla, envio, dialogo } = await monta({ activa: false });
    await pantalla['pulsa'](registro() as never, 'send' as never);
    expect(dialogo.actual()).toBeNull();
    expect(envio.ejecuta).not.toHaveBeenCalled();
  });

  it('pagina en servidor', async () => {
    const { vista, pantalla, consulta, asienta } = await monta();
    consulta.bandeja.mockResolvedValue(
      exito({ items: [registro()], pagina: 0, tamano: 20, total: 40, totalPaginas: 2 }),
    );
    await (pantalla['recarga'] as () => Promise<void>)();
    vista.fixture.detectChanges();
    consulta.bandeja.mockClear();

    pantalla['mueve'](1 as never);
    await asienta();

    expect(consulta.bandeja).toHaveBeenCalledWith(expect.objectContaining({ pagina: 1 }));
  });

  describe('el estado del almacén en la bandeja', () => {
    it('cada fila enseña lo que el almacén dice, con el aviso de sin respuesta', async () => {
      await monta({
        registros: [
          registro({
            estado: 'REGISTERED',
            estadoDeAlmacen: 'PENDIENTE_DE_ENVIO',
            llegados: 1,
            esperados: 2,
            sinRespuestaDesde: '2026-12-09T07:00:00Z',
            errorDeConsulta: 'timeout',
          }),
        ],
      });
      expect(screen.getByText('Pendiente de envío')).toBeInTheDocument();
      expect(screen.getByText('Llegados 1/2')).toBeInTheDocument();
      expect(screen.getByText(/Almacén sin respuesta desde/).getAttribute('title')).toBe('timeout');
    });

    it('una fila sin datos del almacén no pinta el bloque', async () => {
      await monta({ registros: [registro()] });
      expect(screen.queryByTestId('estado-del-almacen')).toBeNull();
    });
  });
});
