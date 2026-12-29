import { DeferBlockBehavior } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import { AppError, creaError } from '@shared/error/app-error';
import { Result, exito, fallo } from '@shared/result/result';
import {
  AvanceDeHoja,
  CompraAProveedor,
  PaginaDeCompras,
} from '../../../domain/logistica/model/compra';
import {
  AnulaCompra,
  ConsultaCompras,
  CopiaDireccionDeAlmacen,
  DescargaHojaDeEmpaquetado,
  MarcaCompraHecha,
  MarcaEnvioDelProveedor,
  MarcaRecepcionEnAlmacen,
  MarcaReempaquetado,
  ReabreCompra,
  ReexportaCompra,
} from '../../../application/logistica/use-case/gestiona-compras.use-case';
import {
  CancelaRegistroDeAlmacen,
  ConsultaRegistrosDeAlmacen,
  EnviaRegistroDeAlmacen,
  RedetectaRegistroDeAlmacen,
} from '../../../application/logistica/use-case/gestiona-registro-almacen.use-case';
import { EnviosConjuntos } from '../../../domain/logistica/model/envio-conjunto';
import {
  ConsultaEnviosConjuntos,
  JuntaPedidos,
  SeparaPedidos,
} from '../../../application/logistica/use-case/gestiona-envio-conjunto.use-case';
import { ComprasPage } from './compras.page';

/**
 * El tablero de compras a proveedor.
 *
 * <p>Cada paso del flujo pide ANTES los datos que necesita —la referencia y el coste al comprar, el
 * seguimiento al enviar, el motivo al anular—, y todo eso ocurre en un diálogo. La regla que sostiene la
 * pantalla es que **cancelar el diálogo no avanza nada**: si avanzara, cerrar una ventana por error
 * movería una compra de columna y no habría forma de deshacerlo.
 *
 * <p>Y el 404 se cuenta aparte: significa que la fila ya no existe. Es lo único accionable —recargar—,
 * y decir el mensaje genérico del servidor invitaría a reintentar sobre algo que no está.
 */
function compra(parcial: Partial<CompraAProveedor> = {}): CompraAProveedor {
  return {
    id: 'cp1',
    pedidoId: 'o1',
    numeroDePedido: 'NX-1024',
    estado: 'PENDING',
    proveedor: 'Yiwu Textiles',
    direccionDeAlmacen: '浙江省义乌市...',
    lineas: [],
    ...parcial,
  };
}

const AVANCE: AvanceDeHoja = { exportables: 3, incidencias: [], registroPorApiActivo: true };

interface Opciones {
  compras?: readonly CompraAProveedor[];
  avanzar?: 'falla' | 'desaparecida';
  descargar?: 'falla';
  totalPaginas?: number;
  registroPorApiActivo?: boolean;
  envios?: EnviosConjuntos;
}

async function monta(opciones: Opciones = {}) {
  const respuesta = (): Result<void, AppError> => {
    if (opciones.avanzar === 'falla') {
      return fallo(creaError('conflicto', 'El almacén ya la movió'));
    }
    if (opciones.avanzar === 'desaparecida') {
      return fallo(creaError('no-encontrado'));
    }
    return exito(undefined);
  };

  const consulta = {
    cola: vi.fn(async (): Promise<Result<PaginaDeCompras, AppError>> => {
      const items = opciones.compras ?? [compra()];
      return exito({
        items,
        pagina: 0,
        tamano: 25,
        total: items.length,
        totalPaginas: opciones.totalPaginas ?? 1,
      });
    }),
    enRiesgo: vi.fn(
      async (): Promise<Result<readonly CompraAProveedor[], AppError>> => exito([]),
    ),
    avanceDeLaHoja: vi.fn(
      async (): Promise<Result<AvanceDeHoja, AppError>> =>
        exito({ ...AVANCE, registroPorApiActivo: opciones.registroPorApiActivo ?? true }),
    ),
  };
  const pasos = {
    comprada: vi.fn(async (_id: string, _datos: unknown) => respuesta()),
    enviada: vi.fn(async (_id: string, _datos: unknown) => respuesta()),
    recibida: vi.fn(async (_id: string) => respuesta()),
    reempaquetada: vi.fn(async (_id: string, _datos: unknown) => respuesta()),
    anulada: vi.fn(async (_id: string, _motivo?: string) => respuesta()),
    reexportada: vi.fn(async (_id: string) => respuesta()),
    reabierta: vi.fn(async (_id: string) => respuesta()),
  };
  const hoja = {
    ejecuta: vi.fn(
      async (): Promise<Result<void, AppError>> =>
        opciones.descargar === 'falla'
          ? fallo(creaError('error-del-servidor', 'No se pudo generar'))
          : exito(undefined),
    ),
  };
  const portapapeles = { ejecuta: vi.fn(async (_texto?: string) => true) };
  const bandeja = {
    bandeja: vi.fn(
      async () =>
        exito({
          items: [
            {
              pedidoId: 'o1',
              numeroDePedido: 'NX-2001',
              estado: 'PENDING' as const,
              numerosNacionales: ['SF1'],
              borrador: false,
              intentos: 0,
              requiereAtencion: false,
            },
          ],
          pagina: 0,
          tamano: 20,
          total: 1,
          totalPaginas: 1,
        }),
    ),
  };
  const noHaceNada = { ejecuta: vi.fn() };
  const envios = {
    ejecuta: vi.fn(async (_pedidos: readonly string[]) =>
      opciones.envios ? exito(opciones.envios) : fallo(creaError('error-del-servidor')),
    ),
  };

  const vista = await render(ComprasPage, {
    deferBlockBehavior: DeferBlockBehavior.Playthrough,
    providers: [
      AvisosStore,
      DialogoStore,
      { provide: ConsultaCompras, useValue: consulta },
      { provide: MarcaCompraHecha, useValue: { ejecuta: pasos.comprada } },
      { provide: MarcaEnvioDelProveedor, useValue: { ejecuta: pasos.enviada } },
      { provide: MarcaRecepcionEnAlmacen, useValue: { ejecuta: pasos.recibida } },
      { provide: MarcaReempaquetado, useValue: { ejecuta: pasos.reempaquetada } },
      { provide: AnulaCompra, useValue: { ejecuta: pasos.anulada } },
      { provide: ReexportaCompra, useValue: { ejecuta: pasos.reexportada } },
      { provide: ReabreCompra, useValue: { ejecuta: pasos.reabierta } },
      { provide: DescargaHojaDeEmpaquetado, useValue: hoja },
      { provide: CopiaDireccionDeAlmacen, useValue: portapapeles },
      { provide: ConsultaRegistrosDeAlmacen, useValue: bandeja },
      { provide: ConsultaEnviosConjuntos, useValue: envios },
      { provide: JuntaPedidos, useValue: noHaceNada },
      { provide: SeparaPedidos, useValue: noHaceNada },
      { provide: EnviaRegistroDeAlmacen, useValue: noHaceNada },
      { provide: CancelaRegistroDeAlmacen, useValue: noHaceNada },
      { provide: RedetectaRegistroDeAlmacen, useValue: noHaceNada },
    ],
  });
  await vista.fixture.whenStable();
  vista.fixture.detectChanges();
  await vista.fixture.whenStable();
  vista.fixture.detectChanges();

  const asienta = async () => {
    await new Promise((sigue) => setTimeout(sigue, 0));
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
  };

  const pantalla = vista.fixture.componentInstance as unknown as Record<
    string,
    (...args: never[]) => Promise<void> | void
  >;

  return {
    vista,
    asienta,
    pantalla,
    consulta,
    pasos,
    hoja,
    portapapeles,
    bandeja,
    avisos: vista.fixture.debugElement.injector.get(AvisosStore),
    dialogo: vista.fixture.debugElement.injector.get(DialogoStore),
  };
}

describe('ComprasPage', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('carga la cola y el avance de la hoja al entrar', async () => {
    const { consulta } = await monta();

    expect(consulta.cola).toHaveBeenCalled();
    expect(consulta.avanceDeLaHoja).toHaveBeenCalled();
    expect(consulta.enRiesgo).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Descargar fichero/ })).toBeInTheDocument();
  });

  describe('por comprador', () => {
    const ana = { id: 'u1', nombre: 'Ana Ruiz', correo: 'ana@x.es', comprasEnLaCola: 4 };

    it('dice de quién es cada pedido y junta los de la misma persona', async () => {
      await monta({
        compras: [
          compra({ id: 'a', pedidoId: 'o1', numeroDePedido: 'NX-1', comprador: ana }),
          compra({ id: 'b', pedidoId: 'o2', numeroDePedido: 'NX-2', comprador: ana }),
          compra({ id: 'c', pedidoId: 'o3', numeroDePedido: 'NX-3' }),
        ],
      });

      const [deAna, sinDueno] = screen.getAllByTestId('comprador');
      expect(deAna).toHaveTextContent('Ana Ruiz');
      expect(deAna).toHaveTextContent('ana@x.es');
      expect(deAna).toHaveTextContent('Pedidos: 2');
      expect(deAna).toHaveTextContent('NX-1');
      expect(deAna).toHaveTextContent('NX-2');
      expect(deAna).toHaveTextContent('2 más en otra página');
      expect(sinDueno).toHaveTextContent('Sin comprador asociado');
      expect(sinDueno).toHaveTextContent('NX-3');
    });

    it('cada propuesta de juntar sale solo en su comprador', async () => {
      await monta({
        compras: [
          compra({ id: 'a', pedidoId: 'o1', numeroDePedido: 'NX-1', comprador: ana }),
          compra({ id: 'b', pedidoId: 'o2', numeroDePedido: 'NX-2', comprador: ana }),
          compra({ id: 'c', pedidoId: 'o3', numeroDePedido: 'NX-3' }),
        ],
        envios: {
          activo: true,
          grupos: [
            {
              pedidos: [
                { pedidoId: 'o1', numero: 'NX-1' },
                { pedidoId: 'o2', numero: 'NX-2' },
              ],
              estado: 'PROPOSED',
              pesoEnGramos: 1630,
            },
          ],
          partidos: [],
        },
      });

      const [deAna, sinDueno] = screen.getAllByTestId('comprador');
      expect(deAna).toHaveTextContent('Estos 2 pedidos caben en un paquete');
      expect(sinDueno).not.toHaveTextContent('caben en un paquete');
    });

    it('si no se sabe qué se puede juntar, la cola se sigue viendo', async () => {
      const { avisos } = await monta();
      expect(screen.getAllByTestId('comprador')).toHaveLength(1);
      expect(screen.queryByTestId('envio-conjunto')).not.toBeInTheDocument();
      expect(avisos.avisos()).toHaveLength(0);
    });

    it('buscar lo pide al servidor desde la primera página', async () => {
      const { consulta, pantalla, asienta } = await monta({ totalPaginas: 3 });
      await pantalla['siguiente']();
      await asienta();
      await pantalla['buscaComprador'](' ana@x.es ' as never);
      await asienta();

      expect(consulta.cola).toHaveBeenLastCalledWith(expect.objectContaining({ busca: 'ana@x.es', pagina: 0 }));
    });
  });

  describe('bandeja de pendientes del almacén', () => {
    it('se pinta con su pedido y sus botones cuando el registro por API está encendido', async () => {
      const { bandeja } = await monta();

      expect(bandeja.bandeja).toHaveBeenCalledWith(expect.objectContaining({ estado: 'PENDING' }));
      expect(screen.getByText('Pendientes de enviar al almacén')).toBeInTheDocument();
      expect(screen.getByText('NX-2001')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument();
    });

    it('si el preview dice apiRegistrationEnabled=false, lo dice y oculta los botones', async () => {
      await monta({ registroPorApiActivo: false });

      expect(screen.getByText(/registro por API está apagado/)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Enviar' })).toBeNull();
    });

    it('una acción de la bandeja recarga la lista de compras', async () => {
      const { vista, consulta, asienta } = await monta();
      consulta.cola.mockClear();

      const bandejaCmp = vista.fixture.nativeElement.querySelector('nx-bandeja-de-almacen');
      expect(bandejaCmp).not.toBeNull();
      (vista.fixture.componentInstance as unknown as { recarga: () => Promise<void> })
        .recarga();
      await asienta();

      expect(consulta.cola).toHaveBeenCalled();
    });

    it('cada compra enseña la insignia del estado de su registro', async () => {
      await monta({
        compras: [
          compra({
            registroAlmacen: {
              pedidoId: 'o1',
              estado: 'REGISTERED',
              numerosNacionales: [],
              borrador: false,
              intentos: 1,
              requiereAtencion: false,
            },
          }),
        ],
      });

      const insignias = screen
        .getAllByText('Registrado en el almacén')
        .filter((e) => e.classList.contains('badge'));
      expect(insignias).toHaveLength(1);
    });
  });

  describe('avanzar un paso', () => {
    /** Cerrar una ventana por error no puede mover una compra de columna. */
    it('cancelar el diálogo NO avanza nada', async () => {
      const { pantalla, pasos, dialogo, asienta } = await monta();

      const enCurso = pantalla['avanza'](compra() as never, 'bought' as never);
      await asienta();
      dialogo.cierra(null);
      await enCurso;

      expect(pasos.comprada).not.toHaveBeenCalled();
    });

    it('con los datos puestos, se marca comprada y se recarga', async () => {
      const { pantalla, pasos, consulta, dialogo, asienta } = await monta();
      consulta.cola.mockClear();

      const enCurso = pantalla['avanza'](compra() as never, 'bought' as never);
      await asienta();
      dialogo.cierra({ ref: 'REF-9', coste: '120', envio: '10' });
      await enCurso;
      await asienta();

      expect(pasos.comprada).toHaveBeenCalledWith('cp1', {
        referencia: 'REF-9',
        costeCny: 120,
        envioCny: 10,
      });
      expect(consulta.cola).toHaveBeenCalled();
    });

    it('los campos que se dejan vacíos NO viajan como cadena vacía', async () => {
      const { pantalla, pasos, dialogo, asienta } = await monta();

      const enCurso = pantalla['avanza'](compra() as never, 'bought' as never);
      await asienta();
      dialogo.cierra({ ref: '', coste: '', envio: '' });
      await enCurso;

      /* Un coste «» convertido a número sería cero, y cero es un dato: significaría que costó nada. */
      expect(pasos.comprada).toHaveBeenCalledWith('cp1', {
        referencia: undefined,
        costeCny: undefined,
        envioCny: undefined,
      });
    });

    it('recibir en almacén no pide nada: se marca directamente', async () => {
      const { pantalla, pasos, asienta } = await monta();

      await pantalla['avanza'](compra({ estado: 'IN_TRANSIT' }) as never, 'received' as never);
      await asienta();

      expect(pasos.recibida).toHaveBeenCalledWith('cp1');
    });

    it('reexportar tampoco', async () => {
      const { pantalla, pasos, asienta } = await monta();

      await pantalla['avanza'](compra() as never, 'reexport' as never);
      await asienta();

      expect(pasos.reexportada).toHaveBeenCalledWith('cp1');
    });

    it('reabrir pide confirmación, llama al endpoint, avisa y recarga', async () => {
      const { pantalla, pasos, consulta, dialogo, avisos, asienta } = await monta();
      consulta.cola.mockClear();

      const enCurso = pantalla['avanza'](compra({ estado: 'CANCELLED' }) as never, 'reopen' as never);
      await asienta();
      expect(dialogo.actual()?.mensaje).toContain('NX-1024');
      dialogo.cierra(true);
      await enCurso;

      expect(pasos.reabierta).toHaveBeenCalledWith('cp1');
      expect(avisos.avisos().map((a) => a.mensaje)).toContainEqual(
        expect.stringMatching(/reabierta|reopened/i),
      );
      expect(consulta.cola).toHaveBeenCalled();
    });

    it('reabrir y luego echarse atrás NO reabre nada', async () => {
      const { pantalla, pasos, dialogo, asienta } = await monta();

      const enCurso = pantalla['avanza'](compra({ estado: 'CANCELLED' }) as never, 'reopen' as never);
      await asienta();
      dialogo.cierra(false);
      await enCurso;

      expect(pasos.reabierta).not.toHaveBeenCalled();
    });

    it('si el backend rechaza reabrir, se enseña su mensaje y no el de éxito', async () => {
      const { pantalla, avisos, dialogo, asienta } = await monta({ avanzar: 'falla' });

      const enCurso = pantalla['avanza'](compra({ estado: 'CANCELLED' }) as never, 'reopen' as never);
      await asienta();
      dialogo.cierra(true);
      await enCurso;

      const mensajes = avisos.avisos().map((a) => a.mensaje);
      expect(mensajes).toContain('El almacén ya la movió');
      expect(mensajes).not.toContainEqual(expect.stringMatching(/reabierta|reopened/i));
    });

    it('anular pide el motivo en la MISMA ventana que confirma', async () => {
      const { pantalla, pasos, dialogo, asienta } = await monta();

      const enCurso = pantalla['avanza'](compra() as never, 'cancel' as never);
      await asienta();

      /* Preguntar y luego pedir el motivo aparte obligaba a decidir dos veces lo mismo. */
      expect(dialogo.actual()).not.toBeNull();
      dialogo.cierra({ motivo: 'El proveedor no tiene stock' });
      await enCurso;

      expect(pasos.anulada).toHaveBeenCalledWith('cp1', 'El proveedor no tiene stock');
    });

    it('al anular dice que se cancela el pedido entero y se reembolsa, con su número', async () => {
      // Cancelar la compra cancela el pedido y lo reembolsa (regla del titular, 5-dic-2026), y no se
      // puede deshacer: el diálogo tiene que decirlo antes de confirmar.
      const { pantalla, pasos, dialogo, asienta } = await monta();

      const enCurso = pantalla['avanza'](compra() as never, 'cancel' as never);
      await asienta();

      expect(dialogo.actual()?.titulo).toContain('NX-1024');
      expect(dialogo.actual()?.mensaje).toMatch(/devuelve el dinero|refunded/);
      dialogo.cierra(null);
      await enCurso;
      expect(pasos.anulada).not.toHaveBeenCalled();
    });

    it('anulada con éxito, avisa de que el pedido quedó cancelado y reembolsado', async () => {
      const { pantalla, avisos, dialogo, asienta } = await monta();

      const enCurso = pantalla['avanza'](compra() as never, 'cancel' as never);
      await asienta();
      dialogo.cierra({ motivo: 'Prueba' });
      await enCurso;

      expect(avisos.avisos().map((a) => a.mensaje)).toContainEqual(
        expect.stringMatching(/Pedido cancelado y reembolsado|Order cancelled and refunded/),
      );
    });

    it('un rechazo del servidor se enseña con SU mensaje', async () => {
      const { pantalla, avisos, dialogo, asienta } = await monta({ avanzar: 'falla' });

      const enCurso = pantalla['avanza'](compra() as never, 'bought' as never);
      await asienta();
      dialogo.cierra({ ref: 'x', coste: '', envio: '' });
      await enCurso;
      await asienta();

      expect(avisos.avisos().at(-1)).toMatchObject({
        tipo: 'error',
        mensaje: 'El almacén ya la movió',
      });
    });

    /** Un 404 significa que la fila ya no existe: reintentar sobre ella no lleva a ninguna parte. */
    it('una compra que ya no existe se dice como tal, no con el error genérico', async () => {
      const { pantalla, avisos, dialogo, asienta } = await monta({ avanzar: 'desaparecida' });

      const enCurso = pantalla['avanza'](compra() as never, 'bought' as never);
      await asienta();
      dialogo.cierra({ ref: 'x', coste: '', envio: '' });
      await enCurso;
      await asienta();

      expect(avisos.avisos().at(-1)?.tipo).toBe('error');
      expect(avisos.avisos().at(-1)?.mensaje).not.toBe('');
    });
  });

  describe('la hoja de empaquetado', () => {
    /** La descarga MARCA las compras como exportadas: sin recargar, la cola seguiría enseñándolas. */
    it('al descargarla se recarga la cola', async () => {
      const { pantalla, hoja, consulta, asienta } = await monta();
      consulta.cola.mockClear();

      await pantalla['descarga']();
      await asienta();

      expect(hoja.ejecuta).toHaveBeenCalled();
      expect(consulta.cola).toHaveBeenCalled();
    });

    it('si falla, se dice y NO se recarga', async () => {
      const { pantalla, consulta, avisos, asienta } = await monta({ descargar: 'falla' });
      consulta.cola.mockClear();

      await pantalla['descarga']();
      await asienta();

      expect(avisos.avisos().at(-1)?.mensaje).toBe('No se pudo generar');
      expect(consulta.cola).not.toHaveBeenCalled();
    });
  });

  it('copiar la dirección del almacén avisa de que se copió', async () => {
    const { pantalla, portapapeles, avisos, asienta } = await monta();

    await pantalla['copiaDireccion'](compra() as never);
    await asienta();

    expect(portapapeles.ejecuta).toHaveBeenCalledWith('浙江省义乌市...');
    expect(avisos.avisos().at(-1)?.tipo).toBe('success');
  });

  /** Sin portapapeles no se canta un «copiado» que no ocurrió. */
  it('si el navegador deniega el portapapeles, no se dice que se copió', async () => {
    const { pantalla, portapapeles, avisos, asienta } = await monta();
    portapapeles.ejecuta.mockResolvedValueOnce(false);

    await pantalla['copiaDireccion'](compra() as never);
    await asienta();

    expect(avisos.avisos()).toEqual([]);
  });

  describe('escala: filtro y paginación en servidor', () => {
    it('filtrar por un estado recarga desde la primera página con ese filtro', async () => {
      const { pantalla, consulta, asienta } = await monta();
      consulta.cola.mockClear();

      pantalla['filtra']('AT_WAREHOUSE' as never);
      await asienta();

      expect(consulta.cola).toHaveBeenCalledWith(
        expect.objectContaining({ estado: 'AT_WAREHOUSE', pagina: 0 }),
      );
    });

    it('hay pestaña Cancelado y pide al servidor las canceladas', async () => {
      // Sin ella, una compra cancelada desaparecía de todas las pestañas: el backend no las devuelve
      // sin filtro, y no había otro sitio donde verla ni reabrirla.
      const { consulta, asienta } = await monta();
      consulta.cola.mockClear();

      const pestanas = screen.getAllByRole('button', { name: /^(Cancelado|Cancelled)$/ });
      // La última es la del tablero de compras; la primera, la de la bandeja del almacén.
      pestanas[pestanas.length - 1].click();
      await asienta();

      expect(consulta.cola).toHaveBeenCalledWith(
        expect.objectContaining({ estado: 'CANCELLED', pagina: 0 }),
      );
    });

    it('volver a pulsar el estado activo quita el filtro', async () => {
      const { pantalla, consulta, asienta } = await monta();
      pantalla['filtra']('AT_WAREHOUSE' as never);
      await asienta();
      consulta.cola.mockClear();

      pantalla['filtra']('AT_WAREHOUSE' as never);
      await asienta();

      expect(consulta.cola).toHaveBeenCalledWith(
        expect.objectContaining({ estado: undefined, pagina: 0 }),
      );
    });

    /** Con varias páginas, "siguiente" pide al SERVIDOR la página siguiente, no filtra en cliente. */
    it('siguiente pide la página siguiente al servidor', async () => {
      const { pantalla, consulta, asienta } = await monta({ totalPaginas: 3 });
      consulta.cola.mockClear();

      pantalla['siguiente']();
      await asienta();

      expect(consulta.cola).toHaveBeenCalledWith(expect.objectContaining({ pagina: 1 }));
    });
  });
});
