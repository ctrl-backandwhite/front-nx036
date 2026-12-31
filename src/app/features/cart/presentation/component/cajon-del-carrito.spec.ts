import { Component } from '@angular/core';
import { DeferBlockState, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { ALMACEN_LOCAL } from '@core/storage/almacen.port';
import { AlmacenMemoriaAdapter } from '@core/storage/almacen-memoria.adapter';
import { exito } from '@shared/result/result';
import { SesionActual } from '@core/auth/sesion-actual';
import { LineaDeCarrito } from '../../domain/model/linea-de-carrito';
import { PaqueteDelCarrito } from '../../domain/model/paquete-del-carrito';
import { CARRITO_GUARDADO_PORT, CARRITO_REMOTO_PORT } from '../../domain/port/carrito.port';
import { COTIZACION_DE_CARRITO_PORT } from '../../domain/port/cotizacion-de-carrito.port';
import { PAQUETE_DEL_CARRITO_PORT } from '../../domain/port/paquete-del-carrito.port';
import { FICHA_PARA_ANADIR_PORT } from '../../domain/port/ficha-para-anadir.port';
import { AnadeAlCarrito } from '../../application/use-case/anade-al-carrito.use-case';
import { PesaElPaquete } from '../../application/use-case/pesa-el-paquete.use-case';
import { CarritoStore } from '../../application/state/carrito.store';
import { SincronizadorDelCarrito } from '../../application/state/sincronizador-del-carrito';
import { CambiaLaCantidad } from '../../application/use-case/cambia-la-cantidad.use-case';
import { QuitaDelCarrito } from '../../application/use-case/quita-del-carrito.use-case';
import { VaciaElCarrito } from '../../application/use-case/vacia-el-carrito.use-case';
import { ApartaParaMasTarde } from '../../application/use-case/aparta-para-mas-tarde.use-case';
import { DevuelveAlCarrito } from '../../application/use-case/devuelve-al-carrito.use-case';
import { EliminaLoGuardado } from '../../application/use-case/elimina-lo-guardado.use-case';
import { CotizaElCarrito } from '../../application/use-case/cotiza-el-carrito.use-case';
import { CajonDelCarrito } from './cajon-del-carrito';

@Component({ selector: 'nx-vacia', template: '' })
class Vacia {}

function linea(parcial: Partial<LineaDeCarrito> = {}): LineaDeCarrito {
  return {
    productId: 'p1',
    slug: 'gorro',
    titulo: 'Gorro de lana',
    precioUnitarioOrigen: 10,
    divisaDeOrigen: 'CNY',
    cantidad: 1,
    ...parcial,
  };
}

const PUERTO_QUE_CALLA = {
  consulta: async () => exito<readonly LineaDeCarrito[]>([]),
  guarda: async () => exito<readonly LineaDeCarrito[]>([]),
  quita: async () => exito<readonly LineaDeCarrito[]>([]),
  fusiona: async () => exito<readonly LineaDeCarrito[]>([]),
  vacia: async () => exito<readonly LineaDeCarrito[]>([]),
};

/** Lo que contesta el servidor con sesión: el peso va encima de la lista y las sugerencias debajo. */
const PESADA: PaqueteDelCarrito = {
  paquete: { pesoGramos: 2117, capacidadGramos: 2000, envioGratis: true, envio: '0,00 €' },
  caben: [
    {
      id: 's1',
      slug: 'bufanda',
      titulo: 'Bufanda sugerida',
      pesoGramos: 90,
      conVariantes: false,
      efecto: 'SIGUE_GRATIS',
      sinArancelExtra: false,
    },
  ],
};

/** `antes` aparece antes que `despues` en el documento. */
function vaAntes(antes: Element, despues: Element): boolean {
  return (antes.compareDocumentPosition(despues) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

async function monta(
  lineas: LineaDeCarrito[] = [],
  cotiza: () => Promise<unknown> = async () =>
    exito({
      lineas: [{ productId: 'p1', totalDeLineaFormateado: '29,80 €' }],
      subtotalFormateado: '29,80 €',
    }),
  pesa?: () => Promise<unknown>,
) {
  const vista = await render(CajonDelCarrito, {
    providers: [
      provideRouter([{ path: '**', component: Vacia }]),
      { provide: ALMACEN_LOCAL, useClass: AlmacenMemoriaAdapter },
      { provide: CARRITO_REMOTO_PORT, useValue: PUERTO_QUE_CALLA },
      { provide: CARRITO_GUARDADO_PORT, useValue: PUERTO_QUE_CALLA },
      {
        provide: COTIZACION_DE_CARRITO_PORT,
        useValue: { cotiza },
      },
      SincronizadorDelCarrito,
      CambiaLaCantidad,
      QuitaDelCarrito,
      VaciaElCarrito,
      ApartaParaMasTarde,
      DevuelveAlCarrito,
      EliminaLoGuardado,
      CotizaElCarrito,
      // Sin sesión el bloque del paquete no pregunta nada: tiene su propia prueba en peso-del-paquete.spec.
      { provide: PAQUETE_DEL_CARRITO_PORT, useValue: { consulta: pesa ?? (async () => exito(null)) } },
      { provide: FICHA_PARA_ANADIR_PORT, useValue: { consulta: async () => exito(null) } },
      AnadeAlCarrito,
      PesaElPaquete,
    ],
  });
  if (pesa) {
    TestBed.inject(SesionActual).publica({ id: 'u1', nombreVisible: 'Ana', rol: 'USER', pais: 'ES' });
  }
  const estado = TestBed.inject(CarritoStore);
  for (const l of lineas) {
    estado.anade(l);
  }
  vista.fixture.detectChanges();
  await vista.fixture.whenStable();
  vista.fixture.detectChanges();
  return { vista, estado };
}

describe('CajonDelCarrito', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  /** Una cotización cuyo importe cambia entre llamadas: el catálogo subió el precio con la cesta intacta. */
  function cotizacionQueCambia() {
    const importes = ['10,00 €', '12,50 €', '13,00 €'];
    const peticiones = { n: 0 };
    const cotiza = async () => {
      const importe = importes[Math.min(peticiones.n++, importes.length - 1)];
      return exito({
        lineas: [{ productId: 'p1', totalDeLineaFormateado: importe }],
        subtotalFormateado: importe,
      });
    };
    return { cotiza, peticiones };
  }

  async function abre(vista: Awaited<ReturnType<typeof monta>>['vista'], estado: CarritoStore) {
    estado.abreCajon();
    vista.fixture.detectChanges();
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();
  }

  it('al abrirlo otra vez con la misma cesta pide una cotización nueva y enseña el precio nuevo', async () => {
    const { cotiza, peticiones } = cotizacionQueCambia();
    const { estado, vista } = await monta([linea()], cotiza);

    await abre(vista, estado);
    const trasLaPrimera = peticiones.n;
    // La apertura ya pide el precio de ahora, así que el importe visible es el de la última petición.
    const primero = screen.getAllByText(/\d+,\d{2} €/)[0].textContent;

    estado.cierraCajon();
    vista.fixture.detectChanges();
    await abre(vista, estado);

    expect(peticiones.n).toBeGreaterThan(trasLaPrimera);
    expect(screen.getAllByText(/\d+,\d{2} €/)[0].textContent).not.toBe(primero);
  });

  it('con el cajón abierto, volver a la pestaña vuelve a cotizar', async () => {
    const { cotiza, peticiones } = cotizacionQueCambia();
    const { estado, vista } = await monta([linea()], cotiza);
    await abre(vista, estado);
    const antes = peticiones.n;

    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
    await vista.fixture.whenStable();

    expect(peticiones.n).toBeGreaterThan(antes);
  });

  it('con el cajón cerrado, volver a la pestaña no cotiza', async () => {
    const { cotiza, peticiones } = cotizacionQueCambia();
    const { vista } = await monta([linea()], cotiza);
    await vista.fixture.whenStable();
    const antes = peticiones.n;

    document.dispatchEvent(new Event('visibilitychange'));
    await vista.fixture.whenStable();

    expect(peticiones.n).toBe(antes);
  });

  it('cerrado no pinta nada: no puede tapar la página', async () => {
    await monta([linea()]);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('abierto es un diálogo con nombre, y enseña la cesta', async () => {
    const { estado, vista } = await monta([linea({ cantidad: 2 })]);

    estado.abreCajon();
    vista.fixture.detectChanges();
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();

    expect(screen.getByRole('dialog', { name: 'Tu carrito' })).toBeInTheDocument();
    expect(screen.getByText('Gorro de lana')).toBeInTheDocument();
    expect(screen.getAllByText('29,80 €').length).toBeGreaterThan(0);
  });

  it('con la cesta vacía invita a mirar el catálogo', async () => {
    const { estado, vista } = await monta();

    estado.abreCajon();
    vista.fixture.detectChanges();

    expect(screen.getByRole('link', { name: /catálogo|productos|Ver/i })).toBeInTheDocument();
  });

  /** Sin bloquear el desplazamiento, arrastrar dentro del panel mueve la página de detrás. */
  it('mientras está abierto bloquea el desplazamiento del documento, y lo devuelve al cerrar', async () => {
    const { estado, vista } = await monta([linea()]);

    estado.abreCajon();
    vista.fixture.detectChanges();
    expect(document.body.style.overflow).toBe('hidden');

    estado.cierraCajon();
    vista.fixture.detectChanges();
    expect(document.body.style.overflow).toBe('');
  });

  it('el botón de cerrar tiene nombre accesible y cierra', async () => {
    const { estado, vista } = await monta([linea()]);
    estado.abreCajon();
    vista.fixture.detectChanges();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar carrito' }));
    vista.fixture.detectChanges();

    expect(estado.cajonAbierto()).toBe(false);
  });

  it('apartar una línea la manda a guardados', async () => {
    const { estado, vista } = await monta([linea({ cantidad: 2 })]);
    estado.abreCajon();
    vista.fixture.detectChanges();
    await vista.fixture.whenStable();
    vista.fixture.detectChanges();

    await userEvent.click(screen.getByRole('button', { name: /Guardar para más tarde/ }));
    vista.fixture.detectChanges();

    expect(estado.cuantasGuardadas()).toBe(1);
    expect(estado.lineas()).toHaveLength(0);
  });

  it('el peso va encima de los productos y las sugerencias debajo, con una sola consulta y solo abierto', async () => {
    let consultas = 0;
    const { estado, vista } = await monta([linea()], undefined, async () => {
      consultas++;
      return exito(PESADA);
    });
    expect(consultas, 'cerrado no se pesa nada').toBe(0);

    await abre(vista, estado);
    const [diferido] = await vista.fixture.getDeferBlocks();
    await diferido.render(DeferBlockState.Complete);
    const sugerencias = screen.getByTestId('sugerencias-del-carrito');

    const producto = screen.getByText('Gorro de lana');
    expect(screen.getByRole('status').textContent).toMatch(/Envío gratis\.\s*Tu pedido pesa 2\.117 g/);
    expect(vaAntes(screen.getByTestId('peso-del-paquete'), producto)).toBe(true);
    expect(vaAntes(producto, sugerencias)).toBe(true);
    expect(screen.getByRole('dialog').textContent).not.toMatch(/caben|paquetes/i);
    expect(consultas).toBe(1);
  });
});
