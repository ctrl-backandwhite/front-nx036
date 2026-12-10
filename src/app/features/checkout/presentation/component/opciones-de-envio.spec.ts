import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { EleccionDeEnvio, OpcionDeEnvio } from '../../domain/model/cotizacion-de-envio';
import { OpcionesDeEnvio } from './opciones-de-envio';

function opcion(codigo: string, importe: number, diasMaximos = 15): OpcionDeEnvio {
  return {
    codigo,
    importeParaComparar: importe,
    importeFormateado: `${(importe / 100).toFixed(2)} €`,
    transportista: 'YunExpress',
    diasMinimos: 5,
    diasMaximos,
  };
}

async function monta(opciones: OpcionDeEnvio[], seleccionada?: string) {
  return render(OpcionesDeEnvio, { inputs: { opciones, seleccionada } });
}

describe('OpcionesDeEnvio', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('es un grupo de opciones con nombre, no una lista suelta de botones', async () => {
    await monta([opcion('A', 705), opcion('B', 900)]);

    expect(screen.getByRole('radiogroup')).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  /** Decisión del titular (10-dic-2026): a cero, «Envío gratis»; con precio, el precio. */
  it('la opción a cero dice «Envío gratis» y la que cuesta enseña su precio', async () => {
    await monta([
      { ...opcion('A', 705), importeFormateado: '0,00 €' },
      { ...opcion('B', 900), importeFormateado: '5,14 €' },
    ]);

    expect(screen.getAllByText(/env[íi]o gratis|free shipping/i)).toHaveLength(1);
    expect(screen.queryByText('0,00 €')).toBeNull();
    expect(screen.getByText('5,14 €')).toBeInTheDocument();
  });

  /** «FZZXR» no le dice nada a nadie: se elige por plazo y precio. */
  it('NO enseña el código del canal del transportista', async () => {
    await monta([opcion('FZZXR', 705), opcion('OTRO', 900)]);

    expect(screen.queryByText(/FZZXR/)).toBeNull();
    expect(screen.getAllByText(/YunExpress/).length).toBe(2);
  });

  it('marca la más barata y la más rápida con su insignia', async () => {
    await monta([opcion('BARATA', 705, 20), opcion('RAPIDA', 1500, 5)]);

    // Las insignias rotulan el ENVÍO, así que el diccionario las escribe en masculino («El más barato»,
    // «El más rápido»). El patrón admite los dos géneros para que un retoque de redacción no vuelva a
    // tumbar la prueba sin que haya cambiado el comportamiento.
    expect(screen.getByText(/m[áa]s barat[oa]|cheapest/i)).toBeInTheDocument();
    expect(screen.getByText(/m[áa]s r[áa]pid[oa]|fastest/i)).toBeInTheDocument();
  });

  it('al elegir avisa con el código, que es lo que viaja de vuelta', async () => {
    const vista = await monta([opcion('A', 705), opcion('B', 900)]);
    const elegido: string[] = [];
    vista.fixture.componentInstance.elige.subscribe((c: EleccionDeEnvio) => elegido.push(c.codigo));

    await userEvent.click(screen.getAllByRole('radio')[1]);

    expect(elegido).toEqual(['B']);
  });

  it('al elegir avisa tambien del transportista, porque dos canales pueden compartir codigo', async () => {
    const vista = await monta([
      { ...opcion('S1', 705), idDeTransportista: 'YUNEXPRESS' },
      { ...opcion('S1', 900), idDeTransportista: 'FOURPX' },
    ]);
    const elegido: EleccionDeEnvio[] = [];
    vista.fixture.componentInstance.elige.subscribe((c: EleccionDeEnvio) => elegido.push(c));

    await userEvent.click(screen.getAllByRole('radio')[1]);

    expect(elegido).toEqual([{ codigo: 'S1', idDeTransportista: 'FOURPX' }]);
  });

  it('con el mismo codigo en dos transportistas solo se marca el que se cotizo', async () => {
    await render(OpcionesDeEnvio, {
      inputs: {
        opciones: [
          { ...opcion('S1', 705), idDeTransportista: 'YUNEXPRESS' },
          { ...opcion('S1', 900), idDeTransportista: 'FOURPX' },
        ],
        seleccionada: 'S1',
        transportistaSeleccionado: 'FOURPX',
      },
    });

    const [a, b] = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(a.checked).toBe(false);
    expect(b.checked).toBe(true);
  });

  it('dice la clase de linea y el transportista, sin el codigo del canal', async () => {
    await monta([
      { ...opcion('FZZXR', 705), tipoDeLinea: 'ropa' },
      { ...opcion('QC', 900), tipoDeLinea: 'general', transportista: '4PX' },
    ]);

    const rotulos = screen.getAllByTestId('opcion-canal').map((e) => e.textContent?.trim());
    expect(rotulos).toEqual(['Línea de ropa · YunExpress', 'Mercancía general · 4PX']);
    expect(screen.queryByText(/FZZXR|QC/)).toBeNull();
  });

  it('una linea desconocida se calla y deja solo al transportista', async () => {
    await monta([{ ...opcion('A', 705), tipoDeLinea: 'desconocida' }]);

    expect(screen.getByTestId('opcion-canal').textContent?.trim()).toBe('YunExpress');
  });

  /** Cinco tarjetas abiertas empujan el botón de pagar fuera de la pantalla en un móvil. */
  it('enseña tres y ofrece desplegar el resto diciendo cuántas faltan', async () => {
    const vista = await monta([
      opcion('A', 700),
      opcion('B', 800),
      opcion('C', 900),
      opcion('D', 1000),
      opcion('E', 1100),
    ]);

    expect(screen.getAllByRole('radio')).toHaveLength(3);

    await userEvent.click(screen.getByRole('button'));
    vista.fixture.detectChanges();

    expect(screen.getAllByRole('radio')).toHaveLength(5);
  });

  /**
   * El servidor recotiza al confirmar y puede quedarse con un canal que no está entre los tres primeros:
   * plegado, la lista no enseñaría ninguna opción marcada.
   */
  it('si el canal cotizado está plegado, la lista nace abierta y sin botón para plegarla', async () => {
    await monta(
      [opcion('A', 700), opcion('B', 800), opcion('C', 900), opcion('D', 1000)],
      'D',
    );

    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('con una sola opción no hay insignias ni comparación', async () => {
    await monta([opcion('A', 705)]);

    expect(screen.queryByText(/m[áa]s barat[oa]|cheapest/i)).toBeNull();
    // Y tampoco hay botón que elegir: una opción no es una elección.
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('con una sola opción SÍ se ve quién lleva el paquete', async () => {
    // Lo que se rompía: en un destino que solo cubre un transportista —Serbia con 4PX— el comprador
    // no veía su nombre en ninguna parte, y el transportista decide si los impuestos van incluidos.
    await monta([{ ...opcion('QC', 1819), transportista: '4PX' }]);

    expect(screen.getByText('4PX')).toBeInTheDocument();
  });

  it('sin transportista la fila se pinta igual, sin un hueco raro', async () => {
    await monta([
      { ...opcion('A', 705), transportista: undefined },
      { ...opcion('B', 800), transportista: undefined },
    ]);

    expect(screen.queryByText(/YunExpress/)).toBeNull();
    // Dos opciones, para que haya botón: con una sola la fila es informativa y no lo lleva.
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });
});
