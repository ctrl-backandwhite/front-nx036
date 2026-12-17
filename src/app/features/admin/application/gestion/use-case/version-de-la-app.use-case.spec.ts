import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exito } from '@shared/result/result';
import { VERSION_DE_LA_APP_PORT } from '../../../domain/gestion/port/version-de-la-app.port';
import {
  AvisaDeLaVersionDeLaApp, ConsultaLaVersionDeLaApp, GuardaLaVersionDeLaApp,
} from './version-de-la-app.use-case';

const version = {
  plataforma: 'android', ultima: 8, minima: 2, enlace: 'https://play.google.com/store/apps/details?id=x',
};

describe('casos de uso de la versión de la app', () => {
  const puerto = { consulta: vi.fn(), guarda: vi.fn(), anuncia: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: VERSION_DE_LA_APP_PORT, useValue: puerto },
        ConsultaLaVersionDeLaApp, GuardaLaVersionDeLaApp, AvisaDeLaVersionDeLaApp,
      ],
    });
  });

  it('consulta la versión de la plataforma', async () => {
    puerto.consulta.mockResolvedValue(exito(version));
    const r = await TestBed.inject(ConsultaLaVersionDeLaApp).ejecuta('android');
    expect(puerto.consulta).toHaveBeenCalledWith('android');
    expect(r).toEqual(exito(version));
  });

  it('guarda con el enlace recortado', async () => {
    puerto.guarda.mockResolvedValue(exito(undefined));
    await TestBed.inject(GuardaLaVersionDeLaApp).ejecuta({ ...version, enlace: `  ${version.enlace} ` });
    expect(puerto.guarda).toHaveBeenCalledWith(version);
  });

  it('no llama al puerto con una mínima mayor que la última', async () => {
    const r = await TestBed.inject(GuardaLaVersionDeLaApp).ejecuta({ ...version, minima: 9 });
    expect(r.ok).toBe(false);
    expect(puerto.guarda).not.toHaveBeenCalled();
  });

  it('anuncia y devuelve a cuántos avisó', async () => {
    puerto.anuncia.mockResolvedValue(exito(12));
    const r = await TestBed.inject(AvisaDeLaVersionDeLaApp).ejecuta('android');
    expect(puerto.anuncia).toHaveBeenCalledWith('android');
    expect(r).toEqual(exito(12));
  });
});
