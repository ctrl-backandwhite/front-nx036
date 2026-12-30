import { Component, Injector, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { ALMACEN_LOCAL } from '@core/storage/almacen.port';
import { AlmacenMemoriaAdapter } from '@core/storage/almacen-memoria.adapter';
import { SesionActual } from '@core/auth/sesion-actual';
import { AppError } from '@shared/error/app-error';
import { Result, exito, fallo } from '@shared/result/result';
import { LineaDeCarrito } from '../../domain/model/linea-de-carrito';
import { Paquete, PaqueteDelCarrito, ProductoQueCabe } from '../../domain/model/paquete-del-carrito';
import { PAQUETE_DEL_CARRITO_PORT } from '../../domain/port/paquete-del-carrito.port';
import { CarritoStore } from '../../application/state/carrito.store';
import { AnadeAlCarrito } from '../../application/use-case/anade-al-carrito.use-case';
import { PesaElPaquete } from '../../application/use-case/pesa-el-paquete.use-case';
import { PesoDelPaquete } from './peso-del-paquete';
import { SugerenciasDelCarrito } from './sugerencias-del-carrito';

/** Los dos bloques como los monta la cesta: una sola consulta, el peso arriba y las sugerencias debajo. */
@Component({
  selector: 'nx-cesta-de-prueba',
  imports: [PesoDelPaquete, SugerenciasDelCarrito],
  template: `
    <nx-peso-del-paquete
      [paquete]="pesada.datos()?.paquete ?? null"
      [pesando]="pesada.pesando()"
      [gramosDeLosProductos]="gramos"
    />
    <nx-sugerencias-del-carrito [productos]="pesada.datos()?.caben ?? []" />
  `,
})
class CestaDePrueba {
  static gramos: number | null = null;
  readonly gramos = CestaDePrueba.gramos;
  readonly pesada = inject(PesaElPaquete).para(inject(CarritoStore).lineas, inject(Injector));
}

type Respuesta = Result<PaqueteDelCarrito | null, AppError>;

const LINEA: LineaDeCarrito = {
  productId: 'p1',
  slug: 'camiseta',
  titulo: 'Camiseta',
  precioUnitarioOrigen: 10,
  divisaDeOrigen: 'CNY',
  cantidad: 1,
};

function datos(paquete: Partial<Paquete> = {}, ...caben: Partial<ProductoQueCabe>[]): Respuesta {
  return exito({
    paquete: {
      pesoGramos: 70,
      capacidadGramos: 2000,
      envioGratis: false,
      envio: '3,31 €',
      ...paquete,
    },
    caben: caben.map((c, i) => ({
      id: `s${i}`,
      slug: `gorro-${i}`,
      titulo: `Gorro ${i}`,
      pesoGramos: 30,
      conVariantes: false,
      efecto: 'SIGUE_GRATIS' as const,
      sinArancelExtra: false,
      ...c,
    })),
  });
}

async function monta(
  consulta: () => Promise<Respuesta>,
  { conSesion = true, estadoAlAnadir = 'anadido', gramosDeLosProductos = null as number | null, espera = true } = {},
) {
  const anadidos: string[] = [];
  const peticiones = { n: 0 };
  CestaDePrueba.gramos = gramosDeLosProductos;
  const vista = await render(CestaDePrueba, {
    configureTestBed: (banco) => {
      banco.inject(CarritoStore).anade(LINEA);
      if (conSesion) {
        banco.inject(SesionActual).publica({ id: 'u1', nombreVisible: 'Ana', rol: 'USER', pais: 'ES' });
      }
    },
    providers: [
      { provide: ALMACEN_LOCAL, useClass: AlmacenMemoriaAdapter },
      {
        provide: PAQUETE_DEL_CARRITO_PORT,
        useValue: {
          consulta: () => {
            peticiones.n++;
            return consulta();
          },
        },
      },
      {
        provide: AnadeAlCarrito,
        useValue: {
          ejecuta: async (producto: { id: string }) => {
            anadidos.push(producto.id);
            return { estado: estadoAlAnadir, sugiereAhorroDeEnvio: false };
          },
        },
      },
      PesaElPaquete,
    ],
  });
  if (espera) {
    await vista.fixture.whenStable();
  }
  vista.fixture.detectChanges();
  return { vista, anadidos, peticiones, estado: TestBed.inject(CarritoStore) };
}

describe('PesoDelPaquete', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('con el envío cubierto lo dice, con el peso y sin cuentas de cuánto falta', async () => {
    await monta(async () => datos({ envioGratis: true, envio: '0,00 €' }));

    expect(screen.getByRole('status').textContent).toMatch(/Envío gratis\.\s*Tu pedido pesa 70 g/);
    expect(screen.getByTestId('peso-del-paquete').textContent).not.toMatch(/caben|añade hasta/i);
  });

  it('si paga el envío, dice cuánto', async () => {
    await monta(async () => datos());

    expect(screen.getByRole('status').textContent).toMatch(/Tu pedido pesa 70 g\s*·\s*envío 3,31 €/);
    expect(screen.queryByText('Envío gratis.')).toBeNull();
  });

  it('un pedido que sale en varias cajas se cuenta como uno: su peso y la barra llena, sin decir cuántas', async () => {
    await monta(async () => datos({ pesoGramos: 3000 }));

    expect(screen.getByRole('status').textContent).toContain('Tu pedido pesa 3.000 g');
    expect(screen.getByTestId('peso-del-paquete').textContent).not.toMatch(/paquetes|en uno de ellos/i);
    expect(screen.getByRole('progressbar').getAttribute('value')).toBe('100');
  });

  it('si el transporte cuenta más de lo que pesan los productos, lo dice y explica por qué', async () => {
    await monta(async () => datos({ pesoGramos: 800 }), { gramosDeLosProductos: 310 });

    expect(screen.getByRole('status').textContent).toContain('Tu pedido cuenta como 800 g para el envío');
    expect(screen.getByText(/por el peso o por el volumen/)).toBeTruthy();
  });

  it('si cuenta lo que pesan los productos, no hay nada que explicar', async () => {
    await monta(async () => datos(), { gramosDeLosProductos: 70 });

    expect(screen.getByRole('status').textContent).toContain('Tu pedido pesa 70 g');
    expect(screen.queryByText(/por el volumen/)).toBeNull();
  });

  it('solo pinta de verde lo que no cuesta más, ni de envío ni de arancel', async () => {
    await monta(async () =>
      datos({}, { efecto: 'BAJA', diferencia: '1,34 €', arancelExtra: '5,00 €' }, { efecto: 'BAJA', diferencia: '1,34 €' }),
    );

    expect(screen.getByText(/1,34 € · /).classList.contains('text-success')).toBe(false);
    expect(screen.getByText('tu envío baja 1,34 €').classList.contains('text-success')).toBe(true);
  });

  it('cada producto dice lo que hará con el envío y con el arancel', async () => {
    await monta(async () =>
      datos(
        {},
        { efecto: 'SIGUE_GRATIS', sinArancelExtra: true },
        { efecto: 'SUBE', diferencia: '0,34 €', arancelExtra: '5,00 €' },
        { efecto: 'BAJA', diferencia: '0,80 €' },
        { efecto: 'IGUAL' },
        { efecto: 'QUEDA_GRATIS' },
      ),
    );

    const textos = screen.getAllByTestId('producto-que-cabe').map((e) => e.textContent ?? '');
    expect(textos[0]).toContain('sigue con envío gratis · sin arancel extra');
    expect(textos[1]).toContain('+0,34 € de envío · +5,00 € de arancel');
    expect(textos[2]).toContain('tu envío baja 0,80 €');
    expect(textos[3]).toContain('sin pagar más envío');
    expect(textos[4]).toContain('tu envío pasa a ser gratis');
  });

  it('sin nada que sugerir enseña solo el peso', async () => {
    await monta(async () => datos());

    expect(screen.getByTestId('peso-del-paquete')).toBeTruthy();
    expect(screen.queryByText('Cabe en tu pedido')).toBeNull();
  });

  it.each([
    ['falla el servicio', async () => fallo({ tipo: 'red' } as unknown as AppError)],
    ['no se puede cotizar', async () => exito(null)],
  ])('si %s, no pinta nada', async (_caso, consulta) => {
    await monta(consulta as () => Promise<Respuesta>);

    expect(screen.queryByTestId('peso-del-paquete')).toBeNull();
    expect(screen.queryByTestId('sugerencias-del-carrito')).toBeNull();
  });

  it('sin sesión ni pregunta: el servidor respondería 401', async () => {
    const { peticiones } = await monta(async () => datos(), { conSesion: false });

    expect(peticiones.n).toBe(0);
    expect(screen.queryByTestId('peso-del-paquete')).toBeNull();
  });

  it('un producto sin variantes se añade de un toque', async () => {
    const { anadidos, estado } = await monta(async () => datos({}, {}));

    await userEvent.click(screen.getByRole('button', { name: 'Añadir al carrito: Gorro 0' }));

    expect(anadidos).toEqual(['s0']);
    expect(estado.fichaPedida()).toBeNull();
  });

  it('con tallas o colores abre la ficha: elegir por quien compra acaba en la talla equivocada', async () => {
    const { anadidos, estado } = await monta(async () => datos({}, { conVariantes: true }));

    await userEvent.click(screen.getByRole('button', { name: 'Elegir opciones: Gorro 0' }));

    expect(anadidos).toEqual([]);
    expect(estado.fichaPedida()).toBe('gorro-0');
  });

  it('si al añadirlo resulta que no quedan, abre la ficha en vez de callarse', async () => {
    const { estado } = await monta(async () => datos({}, {}), { estadoAlAnadir: 'sin-existencias' });

    await userEvent.click(screen.getByRole('button', { name: 'Añadir al carrito: Gorro 0' }));

    expect(estado.fichaPedida()).toBe('gorro-0');
  });

  it('mientras se pesa por primera vez guarda el sitio, y si al final falla lo suelta', async () => {
    let contesta: (r: Respuesta) => void = () => undefined;
    const { vista } = await monta(() => new Promise<Respuesta>((r) => (contesta = r)), { espera: false });

    expect(screen.getByTestId('peso-en-espera').getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByRole('status')).toBeNull();

    contesta(fallo({ tipo: 'red' } as unknown as AppError));
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
    expect(screen.queryByTestId('peso-en-espera')).toBeNull();
    expect(screen.queryByTestId('peso-del-paquete')).toBeNull();
  });

  it('una respuesta atrasada no pisa a la nueva, y mientras tanto se conserva la anterior', async () => {
    const sueltas: ((r: Respuesta) => void)[] = [];
    let primera = true;
    const { vista, estado } = await monta(() => {
      if (primera) {
        primera = false;
        return Promise.resolve(datos({ pesoGramos: 70 }));
      }
      return new Promise<Respuesta>((r) => sueltas.push(r));
    });

    estado.fijaCantidad(LINEA, 2);
    vista.fixture.detectChanges();
    await vi.waitFor(() => expect(sueltas).toHaveLength(1));
    expect(screen.getByRole('status').textContent, 'no parpadea').toContain('70 g');

    estado.fijaCantidad(LINEA, 3);
    vista.fixture.detectChanges();
    await vi.waitFor(() => expect(sueltas).toHaveLength(2));
    sueltas[1](datos({ pesoGramos: 210 }));
    sueltas[0](datos({ pesoGramos: 140 }));
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();

    expect(screen.getByRole('status').textContent).toContain('210 g');
  });

  it('pulsar «+» varias veces seguidas es una sola consulta más', async () => {
    const { vista, estado, peticiones } = await monta(async () => datos());

    for (const cantidad of [2, 3, 4, 5]) {
      estado.fijaCantidad(LINEA, cantidad);
      vista.fixture.detectChanges();
      await Promise.resolve();
    }
    await vista.fixture.whenStable();

    expect(peticiones.n).toBe(2);
  });

  it('al vaciar la cesta el bloque desaparece', async () => {
    const { vista, estado } = await monta(async () => datos());

    estado.vacia();
    vista.fixture.detectChanges();
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();

    expect(screen.queryByTestId('peso-del-paquete')).toBeNull();
  });
});
