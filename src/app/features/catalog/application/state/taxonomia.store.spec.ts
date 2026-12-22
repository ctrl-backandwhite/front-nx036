import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { APP_CONFIG } from '@core/config/app-config';
import { exito } from '@shared/result/result';
import { fallo } from '@shared/result/result';
import { TAXONOMIA_PORT } from '../../domain/port/catalogo.port';
import { TaxonomiaStore } from './taxonomia.store';

function monta(paises: ReturnType<typeof vi.fn>, filtroPorPais = true) {
  TestBed.configureTestingModule({
    providers: [
      TaxonomiaStore,
      { provide: APP_CONFIG, useValue: { filtroPorPais } },
      {
        provide: TAXONOMIA_PORT,
        useValue: {
          arbolDeCategorias: async () => exito([]),
          proveedores: async () => exito([]),
          paisesConStock: paises,
        },
      },
    ],
  });
  return TestBed.inject(TaxonomiaStore);
}

describe('TaxonomiaStore: países con producto', () => {
  it('los pide una sola vez por visita', async () => {
    const puerto = vi.fn(async () => exito([{ codigo: 'ES', cuantos: 2 }]));
    const almacen = monta(puerto);
    await almacen.asegura();
    await almacen.asegura();
    expect(almacen.paises()).toEqual([{ codigo: 'ES', cuantos: 2 }]);
    expect(puerto).toHaveBeenCalledTimes(1);
  });

  it('con el filtro apagado ni siquiera los pide', async () => {
    const puerto = vi.fn(async () => exito([{ codigo: 'ES', cuantos: 2 }]));
    const almacen = monta(puerto, false);
    await almacen.asegura();
    expect(puerto).not.toHaveBeenCalled();
    expect(almacen.paises()).toBeNull();
  });

  it('un fallo no se guarda: el siguiente intento vuelve a pedirlos', async () => {
    const puerto = vi
      .fn()
      .mockResolvedValueOnce(fallo({ tipo: 'red', mensaje: 'x' } as never))
      .mockResolvedValueOnce(exito([{ codigo: 'CN', cuantos: 1 }]));
    const almacen = monta(puerto);
    await almacen.asegura();
    expect(almacen.paises()).toBeNull();
    await almacen.asegura();
    expect(almacen.paises()).toEqual([{ codigo: 'CN', cuantos: 1 }]);
  });
});
