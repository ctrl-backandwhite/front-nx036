import { TestBed } from '@angular/core/testing';
import { exito } from '@shared/result/result';
import { REGISTRO_ALMACEN_PORT } from '../../../domain/logistica/port/registro-almacen.port';
import {
  CancelaRegistroDeAlmacen,
  ConsultaRegistrosDeAlmacen,
  EnviaRegistroDeAlmacen,
  RedetectaRegistroDeAlmacen,
} from './gestiona-registro-almacen.use-case';

describe('registro en el almacén (casos de uso)', () => {
  const puerto = {
    bandeja: vi.fn().mockResolvedValue(exito({ items: [] })),
    envia: vi.fn().mockResolvedValue(exito({})),
    cancela: vi.fn().mockResolvedValue(exito({})),
    redetecta: vi.fn().mockResolvedValue(exito(undefined)),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        ConsultaRegistrosDeAlmacen,
        EnviaRegistroDeAlmacen,
        CancelaRegistroDeAlmacen,
        RedetectaRegistroDeAlmacen,
        { provide: REGISTRO_ALMACEN_PORT, useValue: puerto },
      ],
    });
  });

  it('consulta, envía y redetecta delegan en el puerto', async () => {
    await TestBed.inject(ConsultaRegistrosDeAlmacen).bandeja({ estado: 'PENDING' });
    await TestBed.inject(EnviaRegistroDeAlmacen).ejecuta('o1');
    await TestBed.inject(RedetectaRegistroDeAlmacen).ejecuta('o1');
    expect(puerto.bandeja).toHaveBeenCalledWith({ estado: 'PENDING' });
    expect(puerto.envia).toHaveBeenCalledWith('o1');
    expect(puerto.redetecta).toHaveBeenCalledWith('o1');
  });

  it('cancelar recorta el motivo y lo manda', async () => {
    await TestBed.inject(CancelaRegistroDeAlmacen).ejecuta('o1', '  Duplicado  ');
    expect(puerto.cancela).toHaveBeenCalledWith('o1', 'Duplicado');
  });

  it('un motivo que no vale NO llega al puerto', async () => {
    const corto = await TestBed.inject(CancelaRegistroDeAlmacen).ejecuta('o1', 'ab');
    const largo = await TestBed.inject(CancelaRegistroDeAlmacen).ejecuta('o1', 'a'.repeat(201));
    expect(corto.ok).toBe(false);
    expect(largo.ok).toBe(false);
    expect(puerto.cancela).not.toHaveBeenCalled();
  });
});
