import { Component, Injector, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { exito } from '@shared/result/result';
import { CotizacionDeCarrito } from '../../domain/model/cotizacion-de-carrito';
import { LineaDeCarrito } from '../../domain/model/linea-de-carrito';
import { COTIZACION_DE_CARRITO_PORT } from '../../domain/port/cotizacion-de-carrito.port';
import { CotizaElCarrito, VistaDeCotizacion } from './cotiza-el-carrito.use-case';

const LINEA: LineaDeCarrito = {
  productId: 'p1',
  slug: 'gorro',
  titulo: 'Gorro',
  precioUnitarioOrigen: 10,
  divisaDeOrigen: 'CNY',
  cantidad: 1,
};

@Component({ selector: 'nx-anfitrion', template: '' })
class Anfitrion {
  readonly vista: VistaDeCotizacion;
  constructor() {
    this.vista = TestBed.inject(CotizaElCarrito).para(signal([LINEA]), TestBed.inject(Injector));
  }
}

function prepara(peso: Partial<CotizacionDeCarrito> = {}) {
  const peticiones = { n: 0 };
  TestBed.configureTestingModule({
    providers: [
      CotizaElCarrito,
      {
        provide: COTIZACION_DE_CARRITO_PORT,
        useValue: {
          cotiza: async () => {
            peticiones.n++;
            return exito({
              lineas: [{ productId: 'p1', totalDeLineaFormateado: `${peticiones.n},00 €` }],
              subtotalFormateado: `${peticiones.n},00 €`,
              ...peso,
            });
          },
        },
      },
    ],
  });
  return peticiones;
}

describe('CotizaElCarrito', () => {
  it('recarga() vuelve a pedir con el mismo contenido y pinta el importe nuevo', async () => {
    const peticiones = prepara();
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    expect(fixture.componentInstance.vista.subtotal()).toBe('1,00 €');

    fixture.componentInstance.vista.recarga();
    await fixture.whenStable();

    expect(peticiones.n).toBe(2);
    expect(fixture.componentInstance.vista.subtotal()).toBe('2,00 €');
  });

  /** Con el inyector raíz el recurso sobrevivía al componente: dos por cada visita a la cesta. */
  it('el recurso muere con el componente que lo pidió: destruido, recarga() ya no cotiza', async () => {
    const peticiones = prepara();
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const vista = fixture.componentInstance.vista;

    fixture.destroy();
    vista.recarga();
    await Promise.resolve();

    expect(peticiones.n).toBe(1);
  });

  it.each([
    [{ pesoTotalGramos: 310 }, 310],
    [{ pesoTotalGramos: 310, pesoIncompleto: true }, null],
    [{}, null],
  ])('los gramos totales solo se dan si se conocen todos: %o', async (peso, esperado) => {
    prepara(peso);
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();

    expect(fixture.componentInstance.vista.gramosTotales()).toBe(esperado);
  });
});
