import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { PaqueteDelCarritoHttpAdapter } from './paquete-del-carrito-http.adapter';

const PAQUETE = {
  weightGrams: 70,
  parcels: 1,
  freeGrams: 1930,
  capacityGrams: 2000,
  freeShipping: false,
  shippingFormatted: '3,31 €',
  sameCostGrams: null,
};

function monta() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), PaqueteDelCarritoHttpAdapter],
  });
  const http = TestBed.inject(HttpTestingController);
  const respuesta = TestBed.inject(PaqueteDelCarritoHttpAdapter).consulta(
    [{ productId: 'p1', variantId: '', cantidad: 2 }],
    'fr',
  );
  return { respuesta, peticion: http.expectOne((r) => r.url.endsWith('/api/catalog/cart-suggestions')) };
}

describe('PaqueteDelCarritoHttpAdapter', () => {
  it('manda qué, cuánto y el idioma, y traduce la respuesta sin tocar los importes', async () => {
    const { respuesta, peticion } = monta();
    expect(peticion.request.body).toEqual({
      items: [{ productId: 'p1', variantId: undefined, quantity: 2 }],
      lang: 'fr',
    });
    peticion.flush({
      parcel: PAQUETE,
      items: [
        {
          id: 'g', slug: 'gorro', title: 'Gorro', image: null, weightGrams: 30, hasVariants: true,
          shippingEffect: 'SUBE', shippingDeltaFormatted: '0,34 €', motivo: 'DUTY',
        },
        { id: 'viejo', slug: 'viejo', title: 'De un backend sin efecto' },
      ],
    });

    const resultado = await respuesta;
    expect(resultado.ok && resultado.valor?.paquete).toEqual({
      pesoGramos: 70, paquetes: 1, gramosLibres: 1930, capacidadGramos: 2000, envioGratis: false,
      envio: '3,31 €', gramosSinPagarMas: null,
    });
    expect(resultado.ok && resultado.valor?.caben, 'sin efecto comprobado no se promete nada').toEqual([
      {
        id: 'g', slug: 'gorro', titulo: 'Gorro', imagen: undefined, pesoGramos: 30, conVariantes: true,
        efecto: 'SUBE', diferencia: '0,34 €', sinArancelExtra: true, arancelExtra: undefined,
      },
    ]);
  });

  it('sin paquete —no se puede enviar, o un backend anterior— devuelve nulo', async () => {
    const { respuesta, peticion } = monta();
    peticion.flush({ items: [] });

    const resultado = await respuesta;
    expect(resultado.ok && resultado.valor).toBeNull();
  });
});
