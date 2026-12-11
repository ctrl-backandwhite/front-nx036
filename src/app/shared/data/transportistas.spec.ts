import { identificaTransportista } from './transportistas';

describe('identificaTransportista', () => {
  it.each([
    ['YunExpress', 'YUNEXPRESS'],
    ['YUNEXPRESS', 'YUNEXPRESS'],
    // Lo que el backend guarda en el pedido cuando lo lleva YunExpress.
    ['Standard Shipping', 'YUNEXPRESS'],
    ['4PX', 'FOURPX'],
    ['FOURPX', 'FOURPX'],
    [' cainiao ', 'FOURPX'],
  ])('reconoce «%s»', (nombre, id) => {
    expect(identificaTransportista(nombre)).toBe(id);
  });

  it.each([undefined, '', 'Otra Empresa'])('de «%s» no dice nada, en vez de soltar el nombre', (nombre) => {
    expect(identificaTransportista(nombre)).toBeUndefined();
  });
});
