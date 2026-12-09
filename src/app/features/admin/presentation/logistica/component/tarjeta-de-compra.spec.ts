import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CompraAProveedor } from '../../../domain/logistica/model/compra';
import { TarjetaDeCompra } from './tarjeta-de-compra';

/**
 * La tarjeta de una compra a proveedor en el tablero de compras.
 *
 * <p>Es una tarjeta de solo lectura salvo por un botón: el que la empuja al siguiente paso. Y ese botón
 * es lo que hay que fijar, porque **cuál toca depende del estado** y equivocarse salta un paso del flujo
 * —marcar «recibido» algo que aún no se ha comprado— sin que nada lo impida después.
 *
 * <p>Lo otro es el aviso de los días en almacén: a los treinta el almacén DESTRUYE la mercancía, así que
 * a partir del vigésimo la cifra se pinta en rojo. No es decoración: es la única señal de que queda poco
 * para perder el pedido.
 */
function compra(parcial: Partial<CompraAProveedor> = {}): CompraAProveedor {
  return {
    id: 'cp1',
    pedidoId: 'o1',
    numeroDePedido: 'NX-1024',
    estado: 'PENDING',
    proveedor: 'Yiwu Textiles',
    lineas: [],
    ...parcial,
  };
}

async function monta(datos: CompraAProveedor, ocupado = false) {
  const pedidos: string[] = [];
  const copiado = vi.fn();

  const vista = await render(TarjetaDeCompra, {
    inputs: { compra: datos, ocupado },
    on: { pide: (paso: string) => pedidos.push(paso), copia: copiado },
  });
  await vista.fixture.whenStable();
  vista.fixture.detectChanges();

  return { vista, pedidos, copiado };
}

describe('TarjetaDeCompra', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  describe('la línea a comprar', () => {
    /* La variante traducida no aparece en la ficha de 1688. En PRE (5-dic-2026) había que adivinar a
     * mano qué fila china era «Caja de acero, esfera verde»; elegir la de al lado es servir otro artículo. */
    it('enseña la variante con el texto de 1688 y su SKU, junto a la traducida', async () => {
      await monta(
        compra({
          lineas: [
            {
              lineaDePedidoId: 'l1',
              titulo: 'Reloj de cuarzo',
              variante: 'Caja de acero, esfera verde',
              varianteZh: 'A56银刚绿面【仿机械】',
              skuDelProveedor: '5484012574012',
              cantidad: 1,
            },
          ],
        }),
      );

      expect(screen.getByText(/Caja de acero, esfera verde/)).toBeInTheDocument();
      expect(screen.getByText('A56银刚绿面【仿机械】')).toBeInTheDocument();
      expect(screen.getByText('5484012574012')).toBeInTheDocument();
      expect(screen.getByText(/En 1688|On 1688/)).toBeInTheDocument();
    });

    it('sin datos del proveedor no pinta la fila de 1688 vacía', async () => {
      await monta(
        compra({ lineas: [{ lineaDePedidoId: 'l1', titulo: 'Gorro', variante: 'Negro', cantidad: 1 }] }),
      );

      expect(screen.queryByText(/En 1688|On 1688/)).toBeNull();
    });
  });

  describe('los datos de la compra', () => {
    /* El titular registraba la compra y la tarjeta solo enseñaba catálogo, total y un «+¥3,00» que parecía
     * un sobrecoste: no se veía el pedido de 1688, ni la mercancía y el envío por separado (PRE, 6-dic-2026). */
    it('enseña el pedido de 1688, la mercancía, el envío, el total y la diferencia', async () => {
      await monta(
        compra({
          estado: 'PURCHASED',
          numeroEn1688: '3316615862170045179',
          compradaEl: '2026-12-05T23:31:49Z',
          mercanciaFormateada: '¥13.00',
          costeEsperadoFormateado: '¥15.00',
          desviacionFormateada: '−¥2.00',
          fueraDePresupuesto: false,
          envioNacionalFormateado: '¥5.00',
          costeRealFormateado: '¥18.00',
          margenRealFormateado: '$1.95',
          margenRealPorcentaje: 42,
        }),
      );

      expect(screen.getByText('3316615862170045179')).toBeInTheDocument();
      expect(screen.getByText(/¥13\.00/)).toBeInTheDocument();
      expect(screen.getByText(/¥15\.00/)).toBeInTheDocument();
      expect(screen.getByText(/−¥2\.00/)).toHaveClass('text-emerald-600');
      expect(screen.getByText('¥5.00')).toBeInTheDocument();
      expect(screen.getByText('¥18.00')).toBeInTheDocument();
      expect(screen.getByText(/Comprado|Purchased/)).toBeInTheDocument();
      const enlace = screen.getByRole('link', { name: /Abrir el pedido en 1688|Open the order on 1688/ });
      expect(enlace.getAttribute('href')).toContain('orderId=3316615862170045179');
    });

    it('una compra sin nada registrado no pinta un bloque vacío', async () => {
      await monta(compra({ estado: 'PENDING' }));

      expect(screen.queryByText(/Datos de la compra|Purchase details/)).toBeNull();
    });

    it('con el envío del proveedor enseña la mensajería y el número de seguimiento', async () => {
      await monta(
        compra({
          estado: 'IN_TRANSIT',
          numeroEn1688: '3316615862170045179',
          seguimientoDomestico: 'YT1234567890',
          mensajeriaNacional: '中通',
          enviadaEl: '2026-12-06T10:00:00Z',
        }),
      );

      expect(screen.getByText('YT1234567890')).toBeInTheDocument();
      expect(screen.getByText('中通')).toBeInTheDocument();
      expect(screen.getByText(/Seguimiento nacional|Domestic tracking/)).toBeInTheDocument();
    });
  });

  describe('una compra cancelada', () => {
    /* Cancelada, lo único que cabe es reabrirla: volver a cancelarla no cambia nada, y sin reabrir el
     * pedido se quedaba cobrado y sin compras, porque el backend no las vuelve a generar. */
    it('enseña el motivo y no ofrece cancelar ni ningún paso del flujo', async () => {
      await monta(compra({ estado: 'CANCELLED', motivoDeCancelacion: 'El proveedor no tiene stock' }));

      expect(screen.getByText(/El proveedor no tiene stock/)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Cancelar pedido y reembolsar|Cancel order and refund/ })).toBeNull();
      expect(screen.queryByRole('button', { name: /Marcar|Registrar/ })).toBeNull();
    });

    it('sin motivo escrito, lo dice en vez de dejar el hueco', async () => {
      await monta(compra({ estado: 'CANCELLED' }));

      expect(screen.getByText(/sin motivo/)).toBeInTheDocument();
    });

    /* Hasta el 5-dic-2026 cancelar una compra no tocaba el pedido, y quedaron pedidos cobrados con su
     * compra cancelada (PRE, 4-dic). La tarjeta lo avisa y ofrece cerrarlos con el mismo diálogo. */
    it('con el pedido aún pagado lo avisa y ofrece cancelarlo y reembolsarlo', async () => {
      const { pedidos } = await monta(compra({ estado: 'CANCELLED', estadoDelPedido: 'PAID' }));

      expect(screen.getByText(/El pedido sigue pagado/)).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /Cancelar pedido y reembolsar|Cancel order and refund/ }));

      expect(pedidos).toEqual(['cancel']);
    });

    it('con el pedido ya cancelado no avisa ni ofrece cancelarlo otra vez', async () => {
      await monta(compra({ estado: 'CANCELLED', estadoDelPedido: 'CANCELLED' }));

      expect(screen.queryByText(/El pedido sigue pagado/)).toBeNull();
      expect(screen.queryByRole('button', { name: /Cancelar pedido y reembolsar|Cancel order and refund/ })).toBeNull();
    });

    it('ofrece Reabrir y lo comunica hacia arriba', async () => {
      const { pedidos } = await monta(compra({ estado: 'CANCELLED' }));

      await userEvent.click(screen.getByRole('button', { name: /Reabrir compra/ }));

      expect(pedidos).toEqual(['reopen']);
    });

    it('no ofrece volver a exportar aunque llegara a exportarse', async () => {
      await monta(compra({ estado: 'CANCELLED', exportadoEl: '2026-12-01' }));

      expect(screen.queryByRole('button', { name: /Volver a exportar/ })).toBeNull();
    });

    it('una compra viva sí ofrece cancelar y no ofrece reabrir', async () => {
      await monta(compra({ estado: 'PENDING' }));

      expect(screen.getByRole('button', { name: /Cancelar pedido y reembolsar|Cancel order and refund/ })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Reabrir compra/ })).toBeNull();
    });
  });

  describe('el paso que toca', () => {
    /* Cada estado ofrece SU paso, y solo ese: el rótulo cambia porque la acción es distinta —comprar,
     * registrar el envío del proveedor, recibir en almacén, re-empaquetar—. */
    it.each([
      ['PENDING', 'Marcar comprado'],
      ['PURCHASED', 'Registrar envío del proveedor'],
      ['IN_TRANSIT', 'Marcar recibido en almacén'],
      ['AT_WAREHOUSE', 'Registrar re-empaquetado'],
    ] as const)('con estado %s se ofrece «%s»', async (estado, rotulo) => {
      await monta(compra({ estado: estado as CompraAProveedor['estado'] }));

      expect(screen.getByRole('button', { name: rotulo })).toBeInTheDocument();
    });

    /** Empaquetado es el final del flujo: no hay siguiente paso que ofrecer. */
    it('una compra ya empaquetada no ofrece ningún paso más', async () => {
      await monta(compra({ estado: 'PACKED' }));

      expect(screen.queryByRole('button', { name: /Marcar|Registrar/ })).toBeNull();
    });

    it('el paso pedido se comunica hacia arriba, que es quien lo ejecuta', async () => {
      const { pedidos } = await monta(compra({ estado: 'PENDING' }));

      await userEvent.click(screen.getByRole('button', { name: 'Marcar comprado' }));

      expect(pedidos).toEqual(['bought']);
    });

    it('mientras hay algo en curso, el botón no se puede volver a pulsar', async () => {
      await monta(compra({ estado: 'PENDING' }), true);

      /* Pulsar dos veces avanzaría el flujo dos pasos de golpe. */
      expect(screen.getByRole('button', { name: 'Marcar comprado' })).toBeDisabled();
    });
  });

  it('cancelar la compra se comunica hacia arriba', async () => {
    const { pedidos } = await monta(compra());

    await userEvent.click(screen.getByRole('button', { name: /Cancelar pedido y reembolsar|Cancel order and refund/ }));

    expect(pedidos).toEqual(['cancel']);
  });

  describe('la dirección del almacén', () => {
    /** Se copia porque hay que pegarla en 1688: teclear una dirección china a mano es un error seguro. */
    it('se ofrece copiar cuando la compra está pendiente y hay dirección', async () => {
      const { copiado } = await monta(
        compra({ estado: 'PENDING', direccionDeAlmacen: '浙江省义乌市...' }),
      );

      await userEvent.click(screen.getByRole('button', { name: /Copiar dirección/ }));

      expect(copiado).toHaveBeenCalled();
    });

    it('y no se ofrece cuando la compra ya salió de ese punto', async () => {
      await monta(compra({ estado: 'PURCHASED', direccionDeAlmacen: '浙江省义乌市...' }));

      expect(screen.queryByRole('button', { name: /Copiar dirección/ })).toBeNull();
    });
  });

  describe('re-exportar la hoja', () => {
    it('se ofrece cuando ya se exportó y todavía no está empaquetada', async () => {
      await monta(compra({ estado: 'PURCHASED', exportadoEl: '2026-09-01' }));

      expect(screen.getByRole('button', { name: /Volver a exportar/ })).toBeInTheDocument();
    });

    /** Empaquetada, la hoja ya cumplió: reexportarla solo confundiría al almacén. */
    it('pero NO cuando ya está empaquetada', async () => {
      await monta(compra({ estado: 'PACKED', exportadoEl: '2026-09-01' }));

      expect(screen.queryByRole('button', { name: /Volver a exportar/ })).toBeNull();
    });

    it('ni antes de haberla exportado nunca', async () => {
      await monta(compra({ estado: 'PURCHASED' }));

      expect(screen.queryByRole('button', { name: /Volver a exportar/ })).toBeNull();
    });
  });

  describe('los días en almacén', () => {
    /** A los treinta el almacén destruye la mercancía: el rojo es la única señal de que queda poco. */
    it('a partir del aviso, la cifra se pinta en rojo', async () => {
      const { vista } = await monta(compra({ diasEnAlmacen: 22 }));

      expect(vista.fixture.nativeElement.querySelector('.text-red-600')).not.toBeNull();
    });

    it('y con margen de sobra, no', async () => {
      const { vista } = await monta(compra({ diasEnAlmacen: 3 }));

      expect(vista.fixture.nativeElement.querySelector('.text-red-600')).toBeNull();
    });

    /** Sin dato no se pinta un «0 / 30», que se leería como recién llegada. */
    it('sin dato de días no se pinta ninguna cuenta', async () => {
      await monta(compra());

      expect(screen.queryByText(/\/ 30/)).toBeNull();
    });
  });

  it('enseña los importes que manda el servidor, sin recomponerlos', async () => {
    await monta(
      compra({
        mercanciaFormateada: '125,00 €',
        costeEsperadoFormateado: '123,00 €',
        envioNacionalFormateado: '5,00 €',
        costeRealFormateado: '130,00 €',
        desviacionFormateada: '+2,00 €',
        fueraDePresupuesto: true,
      }),
    );

    /* Se enseñan los del servidor para que coincidan exactamente con lo que se liquida. */
    expect(screen.getByText(/125,00 €/)).toBeInTheDocument();
    expect(screen.getByText(/123,00 €/)).toBeInTheDocument();
    expect(screen.getByText('130,00 €')).toBeInTheDocument();
    /* Pagar de más se pinta en ámbar: es lo que hay que mirar. */
    expect(screen.getByText(/\+2,00 €/)).toHaveClass('text-amber-600');
  });

  /**
   * El «·» de la desviación iba pegado al importe del catálogo: «(Catálogo 123,00 €· +2,00 €)». Angular
   * se come el salto de línea entre las dos etiquetas, así que el espacio tiene que estar DENTRO del texto.
   */
  it('la desviación va separada del importe del catálogo por un espacio antes del punto', async () => {
    await monta(
      compra({
        mercanciaFormateada: '125,00 €',
        costeEsperadoFormateado: '123,00 €',
        envioNacionalFormateado: '5,00 €',
        costeRealFormateado: '130,00 €',
        desviacionFormateada: '+2,00 €',
      }),
    );

    const importe = screen.getByText(/125,00 €/).closest('dd');
    expect(importe?.textContent?.replace(/\s+/g, ' ')).toContain('123,00 € · +2,00 €');
  });

  describe('el estado del almacén', () => {
    const registro = {
      pedidoId: 'o1',
      estado: 'REGISTERED' as const,
      numerosNacionales: [],
      borrador: false,
      intentos: 0,
      requiereAtencion: false,
    };

    it('se ve bajo el registro cuando el backend lo manda', async () => {
      await monta(compra({ registroAlmacen: { ...registro, estadoDeAlmacen: 'ENVIADA', llegados: 3, esperados: 3 } }));
      expect(screen.getByText('Enviada')).toBeInTheDocument();
      expect(screen.getByText('Llegados 3/3')).toBeInTheDocument();
    });

    it('un registro viejo no pinta bloque de almacén', async () => {
      await monta(compra({ registroAlmacen: registro }));
      expect(screen.queryByTestId('estado-del-almacen')).toBeNull();
    });
  });
});
