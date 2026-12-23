import { PartialMatchRouteSnapshot, UrlSegment } from '@angular/router';
import { coincideSiEmpiezaPor } from './seccion.guard';

describe('coincideSiEmpiezaPor', () => {
  const admite = (camino: string, ...comienzos: string[]) =>
    coincideSiEmpiezaPor(...comienzos)(
      {},
      camino.split('/').filter(Boolean).map((t) => new UrlSegment(t, {})),
      {} as PartialMatchRouteSnapshot,
    );

  it('admite el camino y lo que cuelga de él', () => {
    expect(admite('orders', 'orders')).toBe(true);
    expect(admite('orders/42', 'orders')).toBe(true);
    expect(admite('admin/support', 'support', 'admin/support')).toBe(true);
  });

  it('no confunde un camino con otro que empieza por las mismas letras', () => {
    expect(admite('orders-old', 'orders')).toBe(false);
    expect(admite('admin/orders', 'admin/support')).toBe(false);
    expect(admite('admin', 'admin/support')).toBe(false);
  });

  it('la cadena vacía es solo la raíz', () => {
    expect(admite('', '')).toBe(true);
    expect(admite('orders', '')).toBe(false);
    expect(admite('', 'orders')).toBe(false);
  });
});
