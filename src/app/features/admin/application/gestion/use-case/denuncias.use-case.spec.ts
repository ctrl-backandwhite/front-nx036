import { exito } from '@shared/result/result';
import { paginaVacia } from '../../../domain/gestion/model/pagina';
import { DenunciasPort } from '../../../domain/gestion/port/denuncias.port';
import { BuscaDenuncias, ResuelveDenuncia } from './denuncias.use-case';
import { TestBed } from '@angular/core/testing';
import { DENUNCIAS_PORT } from '../../../domain/gestion/port/denuncias.port';

describe('casos de uso de denuncias', () => {
  const puerto = { busca: vi.fn(), resuelve: vi.fn() } satisfies DenunciasPort;

  beforeEach(() => {
    vi.resetAllMocks();
    puerto.busca.mockResolvedValue(exito(paginaVacia()));
    puerto.resuelve.mockResolvedValue(exito(undefined));
    TestBed.configureTestingModule({
      providers: [BuscaDenuncias, ResuelveDenuncia, { provide: DENUNCIAS_PORT, useValue: puerto }],
    });
  });

  it('busca por estado y página', async () => {
    await TestBed.inject(BuscaDenuncias).ejecuta('OPEN', 1, 20);
    expect(puerto.busca).toHaveBeenCalledWith('OPEN', 1, 20);
  });

  it('recorta la nota y no manda una nota en blanco', async () => {
    const caso = TestBed.inject(ResuelveDenuncia);
    await caso.ejecuta('d1', 'HIDE_REVIEW', '  ofensiva  ');
    expect(puerto.resuelve).toHaveBeenLastCalledWith('d1', 'HIDE_REVIEW', 'ofensiva');
    await caso.ejecuta('d1', 'DISMISS', '   ');
    expect(puerto.resuelve).toHaveBeenLastCalledWith('d1', 'DISMISS', undefined);
  });
});
