import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PreferenciasService } from '@core/preferences/preferencias';
import { exito } from '@shared/result/result';
import { ItemDelPedido } from '../../domain/model/pedido';
import { COTIZACION_DE_LA_COMPRA_PORT } from '../../domain/port/cotizacion-de-la-compra.port';
import { ValoraLaCompra, VistaDeValoracion } from './valora-la-compra.use-case';

const ITEM = { productId: 'p1', variantId: 'v1', cantidad: 2 } as unknown as ItemDelPedido;

@Component({ selector: 'nx-anfitrion', template: '' })
class Anfitrion {
  readonly vista: VistaDeValoracion = TestBed.inject(ValoraLaCompra).para(signal([ITEM]));
}

describe('ValoraLaCompra', () => {
  it('al cambiar la divisa activa vuelve a valorar las líneas', async () => {
    const peticiones = { n: 0 };
    TestBed.configureTestingModule({
      providers: [
        ValoraLaCompra,
        {
          provide: COTIZACION_DE_LA_COMPRA_PORT,
          useValue: {
            valora: async () => {
              peticiones.n++;
              return exito({ lineas: [], subtotalFormateado: `v${peticiones.n}` });
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    expect(peticiones.n).toBe(1);

    TestBed.inject(PreferenciasService).cambiaMoneda('GBP');
    await fixture.whenStable();

    expect(peticiones.n).toBe(2);
    expect(fixture.componentInstance.vista.subtotal()).toBe('v2');
  });
});
