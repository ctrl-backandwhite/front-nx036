import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { Component } from '@angular/core';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import { creaError } from '@shared/error/app-error';
import { exito, fallo } from '@shared/result/result';
import {
  BAJA_DE_CUENTA_PORT,
  FIN_DE_SESION_PORT,
} from '../../domain/port/perfil.port';
import { CuentaStore } from '../../application/state/cuenta.store';
import { ZonaDePeligro } from './zona-de-peligro';
import { APLICACION_DE_ACCOUNT } from '../../account.providers';

@Component({ selector: 'nx-vacia', template: '' })
class Vacia {}

describe('ZonaDePeligro', () => {
  const solicita = vi.fn();
  const confirma = vi.fn();
  const termina = vi.fn();

  async function monta() {
    solicita.mockReset().mockResolvedValue(exito(undefined));
    confirma.mockReset().mockResolvedValue(exito(undefined));
    termina.mockReset().mockResolvedValue(undefined);
    return render(ZonaDePeligro, {
      providers: [
        ...APLICACION_DE_ACCOUNT,
        provideRouter([{ path: '**', component: Vacia }]),
        { provide: BAJA_DE_CUENTA_PORT, useValue: { solicita, confirma } },
        { provide: FIN_DE_SESION_PORT, useValue: { termina } },
      ],
    });
  }

  /** Sin descarga de datos (18-dic-2026): la copia se pide por correo, como dice la política de privacidad. */
  it('no ofrece descargar los datos', async () => {
    await monta();
    const t = TestBed.inject(TraduccionService).t;

    expect(screen.queryByText(/JSON/)).toBeNull();
    expect(screen.getByRole('button', { name: new RegExp(t('profile.delete.button')) })).toBeInTheDocument();
  });

  it('cerrar la cuenta pide confirmación antes de mandar el código', async () => {
    const usuario = userEvent.setup({ delay: null });
    await monta();
    const t = TestBed.inject(TraduccionService).t;

    await usuario.click(
      screen.getByRole('button', { name: new RegExp(t('profile.delete.button')) }),
    );
    expect(solicita).not.toHaveBeenCalled();

    TestBed.inject(DialogoStore).cierra(false);
    await waitFor(() => expect(solicita).not.toHaveBeenCalled());
  });

  it('al confirmar, pide el código y enseña el campo para escribirlo', async () => {
    const usuario = userEvent.setup({ delay: null });
    const vista = await monta();
    const t = TestBed.inject(TraduccionService).t;

    await usuario.click(
      screen.getByRole('button', { name: new RegExp(t('profile.delete.button')) }),
    );
    TestBed.inject(DialogoStore).cierra(true);

    await waitFor(() => {
      vista.fixture.detectChanges();
      expect(screen.getByLabelText(t('profile.delete.code_label'))).toBeInTheDocument();
    });
  });

  /**
   * Cerrar la cuenta NO borra nada: el servidor anonimiza y apunta la fecha. Lo que sí ocurre es que la
   * sesión de este equipo se cierra, porque quien acaba de darse de baja no puede seguir dentro.
   */
  it('con el código correcto cierra la sesión y saca de la pantalla', async () => {
    const usuario = userEvent.setup({ delay: null });
    const vista = await monta();
    const t = TestBed.inject(TraduccionService).t;
    TestBed.inject(CuentaStore).fija(null);

    await usuario.click(
      screen.getByRole('button', { name: new RegExp(t('profile.delete.button')) }),
    );
    TestBed.inject(DialogoStore).cierra(true);
    await waitFor(() => {
      vista.fixture.detectChanges();
      expect(screen.getByLabelText(t('profile.delete.code_label'))).toBeInTheDocument();
    });

    await usuario.type(screen.getByLabelText(t('profile.delete.code_label')), '123456');
    await usuario.click(
      screen.getByRole('button', { name: new RegExp(t('profile.delete.confirm_btn')) }),
    );

    await waitFor(() => expect(confirma).toHaveBeenCalledWith('123456'));
    expect(termina).toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('un código erróneo se cuenta sin cerrar la sesión', async () => {
    const usuario = userEvent.setup({ delay: null });
    const vista = await monta();
    confirma.mockResolvedValue(fallo(creaError('peticion-invalida', 'Código no válido')));
    const t = TestBed.inject(TraduccionService).t;

    await usuario.click(
      screen.getByRole('button', { name: new RegExp(t('profile.delete.button')) }),
    );
    TestBed.inject(DialogoStore).cierra(true);
    await waitFor(() => {
      vista.fixture.detectChanges();
      expect(screen.getByLabelText(t('profile.delete.code_label'))).toBeInTheDocument();
    });

    await usuario.type(screen.getByLabelText(t('profile.delete.code_label')), '000000');
    await usuario.click(
      screen.getByRole('button', { name: new RegExp(t('profile.delete.confirm_btn')) }),
    );

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Código no válido'));
    expect(termina).not.toHaveBeenCalled();
  });
});
