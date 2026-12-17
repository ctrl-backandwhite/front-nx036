import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exito } from '@shared/result/result';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import { VERSION_DE_LA_APP_PORT } from '../../../domain/gestion/port/version-de-la-app.port';
import {
  AvisaDeLaVersionDeLaApp, ConsultaLaVersionDeLaApp, GuardaLaVersionDeLaApp,
} from '../../../application/gestion/use-case/version-de-la-app.use-case';
import { VersionDeLaAppPage } from './version-de-la-app.page';

vi.setConfig({ testTimeout: 30_000 });

const actual = {
  plataforma: 'android', ultima: 8, minima: 2, enlace: 'https://play.google.com/store/apps/details?id=x',
};

describe('VersionDeLaAppPage', () => {
  const puerto = { consulta: vi.fn(), guarda: vi.fn(), anuncia: vi.fn() };
  const dialogo = { confirma: vi.fn(), alerta: vi.fn(), pregunta: vi.fn() };
  const avisos = { exito: vi.fn(), error: vi.fn(), muestra: vi.fn() };

  const monta = () =>
    render(VersionDeLaAppPage, {
      providers: [
        { provide: VERSION_DE_LA_APP_PORT, useValue: puerto },
        { provide: DialogoStore, useValue: dialogo },
        { provide: AvisosStore, useValue: avisos },
        ConsultaLaVersionDeLaApp, GuardaLaVersionDeLaApp, AvisaDeLaVersionDeLaApp,
      ],
    });

  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
    vi.resetAllMocks();
    puerto.consulta.mockResolvedValue(exito(actual));
    puerto.guarda.mockResolvedValue(exito(undefined));
  });

  it('carga los valores guardados y explica qué hace cada número', async () => {
    await monta();
    expect(await screen.findByLabelText('Última versión (código)')).toHaveValue(8);
    expect(screen.getByLabelText('Versión mínima (código)')).toHaveValue(2);
    expect(screen.getByLabelText('Enlace a Google Play')).toHaveValue(actual.enlace);
    expect(screen.getByText(/solo AVISA/)).toBeTruthy();
    expect(screen.getByText(/OBLIGA/)).toBeTruthy();
  });

  it('no deja guardar con la mínima mayor que la última y lo dice junto al campo', async () => {
    await monta();
    const minima = await screen.findByLabelText('Versión mínima (código)');
    await userEvent.clear(minima);
    await userEvent.type(minima, '9');
    await userEvent.tab();
    expect(await screen.findByText('La mínima no puede ser mayor que la última.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Guardar/ })).toBeDisabled();
    expect(puerto.guarda).not.toHaveBeenCalled();
  });

  it('rechaza un enlace que no es https', async () => {
    await monta();
    const enlace = await screen.findByLabelText('Enlace a Google Play');
    await userEvent.clear(enlace);
    await userEvent.type(enlace, 'http://x.com');
    await userEvent.tab();
    expect(await screen.findByText('El enlace tiene que empezar por https://.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Guardar/ })).toBeDisabled();
  });

  it('guarda los valores', async () => {
    await monta();
    const ultima = await screen.findByLabelText('Última versión (código)');
    await userEvent.clear(ultima);
    await userEvent.type(ultima, '9');
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    expect(puerto.guarda).toHaveBeenCalledWith({ ...actual, ultima: 9 });
    expect(avisos.exito).toHaveBeenCalled();
  });

  it('el anuncio pide confirmación y enseña cuántos se avisaron', async () => {
    dialogo.confirma.mockResolvedValue(true);
    puerto.anuncia.mockResolvedValue(exito(12));
    await monta();
    await userEvent.click(await screen.findByRole('button', { name: /Avisar a quien tenga/ }));
    expect(dialogo.confirma).toHaveBeenCalled();
    expect(puerto.anuncia).toHaveBeenCalledWith('android');
    expect(await screen.findByText('Avisados: 12')).toBeTruthy();
  });

  it('si se cancela la confirmación no avisa a nadie', async () => {
    dialogo.confirma.mockResolvedValue(false);
    await monta();
    await userEvent.click(await screen.findByRole('button', { name: /Avisar a quien tenga/ }));
    expect(puerto.anuncia).not.toHaveBeenCalled();
    expect(screen.queryByText(/Avisados:/)).toBeNull();
  });
});
