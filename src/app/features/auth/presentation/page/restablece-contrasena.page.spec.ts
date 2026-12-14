import { Component } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { creaError } from '@shared/error/app-error';
import { exito, fallo } from '@shared/result/result';
import { RestableceContrasena } from '../../application/use-case/restablece-contrasena.use-case';
import { RestableceContrasenaPage } from './restablece-contrasena.page';

/**
 * Recuperar la contraseña. La misma pantalla hace dos cosas según traiga testigo o no: pedir el enlace,
 * o fijar la contraseña nueva. Es donde se cuela el fallo de enseñar el formulario equivocado.
 *
 * <p>Y como en la activación, la respuesta al pedir el enlace es la MISMA exista la cuenta o no: si
 * distinguiera, valdría para averiguar qué direcciones están dadas de alta.
 */
@Component({ selector: 'nx-vacia', template: '' })
class Vacia {}

const VALIDA = 'Contrasena-1';

interface Opciones {
  token?: string;
  enlace?: Awaited<ReturnType<RestableceContrasena['solicitaElEnlace']>>;
  guardado?: Awaited<ReturnType<RestableceContrasena['fijaLaNueva']>>;
  conCodigo?: Awaited<ReturnType<RestableceContrasena['fijaLaNuevaConCodigo']>>;
}

async function monta(opciones: Opciones = {}) {
  const restablece = {
    solicitaElEnlace: vi.fn(async (_email: string) => opciones.enlace ?? exito(undefined)),
    fijaLaNueva: vi.fn(
      async (_testigo: string, _nueva: string) => opciones.guardado ?? exito(undefined),
    ),
    fijaLaNuevaConCodigo: vi.fn(
      async (_email: string, _codigo: string, _nueva: string) => opciones.conCodigo ?? exito(undefined),
    ),
  };

  const vista = await render(RestableceContrasenaPage, {
    inputs: { token: opciones.token ?? '' },
    providers: [
      provideRouter([{ path: '**', component: Vacia }]),
      { provide: RestableceContrasena, useValue: restablece },
    ],
  });
  await vista.fixture.whenStable();
  vista.fixture.detectChanges();

  return { vista, restablece, router: vista.fixture.debugElement.injector.get(Router) };
}

describe('RestableceContrasenaPage', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  describe('sin testigo: pedir el enlace', () => {
    it('pide la dirección, no una contraseña nueva', async () => {
      await monta();

      expect(document.querySelector('#reset-email')).not.toBeNull();
      expect(document.querySelector('#reset-nueva')).toBeNull();
    });

    it('con la dirección puesta se pide el enlace', async () => {
      const { restablece } = await monta();

      await userEvent.type(document.querySelector('#reset-email')!, '  ana@nx036.com  ');
      await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));

      /* Los espacios de sobra vienen casi siempre de pegar la dirección desde otro sitio: recortarlos
       * aquí evita un «no existe esa cuenta» que no es verdad. */
      expect(restablece.solicitaElEnlace).toHaveBeenCalledWith('ana@nx036.com');
    });

    it('sin dirección no se manda nada', async () => {
      const { restablece } = await monta();

      await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));

      expect(restablece.solicitaElEnlace).not.toHaveBeenCalled();
    });

    /** Si la respuesta cambiara según exista la cuenta, esto sería un buscador de cuentas. */
    it('contesta lo mismo exista la cuenta o no', async () => {
      const { vista } = await monta();

      await userEvent.type(document.querySelector('#reset-email')!, 'ana@nx036.com');
      await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));
      await vista.fixture.whenStable();

      expect(screen.getByText(/Si esa dirección tiene cuenta/)).toBeInTheDocument();
    });
  });

  describe('sin testigo: el código de 6 cifras', () => {
    async function abreElCodigo(opciones: Opciones = {}) {
      const montado = await monta(opciones);
      await userEvent.click(screen.getByRole('button', { name: 'Ya tengo un código' }));
      return montado;
    }

    it('tras pedir el enlace dice que llegan enlace y código, y ofrece escribir el código', async () => {
      const { vista } = await monta();

      await userEvent.type(document.querySelector('#reset-email')!, 'ana@nx036.com');
      await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));
      await vista.fixture.whenStable();

      expect(screen.getByText(/un enlace y un código de 6 cifras/)).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Introducir el código' }));
      // El correo que se acababa de escribir pasa al formulario del código.
      expect((document.querySelector('#reset-codigo-email') as HTMLInputElement).value).toBe('ana@nx036.com');
    });

    it('muestra el formulario de correo, código y contraseña en vez de un error', async () => {
      await abreElCodigo();

      expect(document.querySelector('#reset-codigo-email')).not.toBeNull();
      expect(document.querySelector('#reset-codigo')).not.toBeNull();
      expect(document.querySelector('#reset-codigo-nueva')).not.toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('un código que no son seis cifras no se envía', async () => {
      const { restablece } = await abreElCodigo();

      await userEvent.type(document.querySelector('#reset-codigo-email')!, 'ana@nx036.com');
      await userEvent.type(document.querySelector('#reset-codigo')!, '12ab');
      await userEvent.type(document.querySelector('#reset-codigo-nueva')!, VALIDA);
      await userEvent.type(document.querySelector('#reset-codigo-repite')!, VALIDA);
      await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

      expect(restablece.fijaLaNuevaConCodigo).not.toHaveBeenCalled();
      expect(screen.getByText('El código tiene 6 cifras.')).toBeInTheDocument();
    });

    it('con todo en regla manda correo, código y contraseña', async () => {
      const { restablece } = await abreElCodigo();

      await userEvent.type(document.querySelector('#reset-codigo-email')!, 'ana@nx036.com');
      await userEvent.type(document.querySelector('#reset-codigo')!, '123456');
      await userEvent.type(document.querySelector('#reset-codigo-nueva')!, VALIDA);
      await userEvent.type(document.querySelector('#reset-codigo-repite')!, VALIDA);
      await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

      expect(restablece.fijaLaNuevaConCodigo).toHaveBeenCalledWith('ana@nx036.com', '123456', VALIDA);
      expect(screen.getByText('Contraseña actualizada')).toBeInTheDocument();
    });

    it('dos contraseñas distintas no se envían', async () => {
      const { restablece } = await abreElCodigo();

      await userEvent.type(document.querySelector('#reset-codigo-email')!, 'ana@nx036.com');
      await userEvent.type(document.querySelector('#reset-codigo')!, '123456');
      await userEvent.type(document.querySelector('#reset-codigo-nueva')!, VALIDA);
      await userEvent.type(document.querySelector('#reset-codigo-repite')!, 'Contrasena-2');
      // El aviso sale cuando el campo se ha TOCADO: al salir de él.
      await userEvent.tab();

      expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument();
      expect(restablece.fijaLaNuevaConCodigo).not.toHaveBeenCalled();
    });

    it('un código rechazado por el servidor enseña su mensaje', async () => {
      await abreElCodigo({ conCodigo: fallo(creaError('peticion-invalida', 'Código incorrecto')) });

      await userEvent.type(document.querySelector('#reset-codigo-email')!, 'ana@nx036.com');
      await userEvent.type(document.querySelector('#reset-codigo')!, '123456');
      await userEvent.type(document.querySelector('#reset-codigo-nueva')!, VALIDA);
      await userEvent.type(document.querySelector('#reset-codigo-repite')!, VALIDA);
      await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

      expect(await screen.findByText('Código incorrecto')).toBeInTheDocument();
    });

    it('se puede volver a pedir el enlace', async () => {
      await abreElCodigo();

      await userEvent.click(screen.getByRole('button', { name: 'Pedir otro enlace' }));

      expect(document.querySelector('#reset-email')).not.toBeNull();
    });
  });

  describe('con testigo: fijar la nueva', () => {
    it('pide la contraseña nueva, no la dirección', async () => {
      await monta({ token: 't-1' });

      expect(document.querySelector('#reset-nueva')).not.toBeNull();
      expect(document.querySelector('#reset-email')).toBeNull();
    });

    it('una contraseña que no cumple la política no se puede guardar', async () => {
      const { restablece } = await monta({ token: 't-1' });

      await userEvent.type(document.querySelector('#reset-nueva')!, 'corta');
      await userEvent.type(document.querySelector('#reset-repite')!, 'corta');
      await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

      /* La política es la MISMA que aplica el backend. Dejarlo pasar aquí solo cambia dónde se entera
       * quien la escribe: después de enviarla, y con un error del servidor. */
      expect(restablece.fijaLaNueva).not.toHaveBeenCalled();
    });

    it('dos contraseñas distintas se avisan y no se guardan', async () => {
      const { restablece } = await monta({ token: 't-1' });

      await userEvent.type(document.querySelector('#reset-nueva')!, VALIDA);
      await userEvent.type(document.querySelector('#reset-repite')!, 'Contrasena-2');

      expect(screen.getByText('Las contraseñas no coinciden')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
      expect(restablece.fijaLaNueva).not.toHaveBeenCalled();
    });

    it('con todo en regla se guarda CON EL TESTIGO del enlace', async () => {
      const { restablece } = await monta({ token: 't-1' });

      await userEvent.type(document.querySelector('#reset-nueva')!, VALIDA);
      await userEvent.type(document.querySelector('#reset-repite')!, VALIDA);
      await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

      expect(restablece.fijaLaNueva).toHaveBeenCalledWith('t-1', VALIDA);
      expect(screen.getByText('Contraseña actualizada')).toBeInTheDocument();
    });

    it('un testigo caducado se dice y no se salta a ninguna parte', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        const { router } = await monta({
          token: 't-vieja',
          guardado: fallo(creaError('peticion-invalida', 'El enlace ha caducado')),
        });
        const navega = vi.spyOn(router, 'navigateByUrl');

        await userEvent.type(document.querySelector('#reset-nueva')!, VALIDA);
        await userEvent.type(document.querySelector('#reset-repite')!, VALIDA);
        await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

        expect(screen.getByText('El enlace ha caducado')).toBeInTheDocument();
        await vi.advanceTimersByTimeAsync(5000);
        expect(navega).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('tras guardarla se pasa al acceso, con tiempo para leer el aviso', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        const { router } = await monta({ token: 't-1' });
        const navega = vi.spyOn(router, 'navigateByUrl');
        const raton = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

        await raton.type(document.querySelector('#reset-nueva')!, VALIDA);
        await raton.type(document.querySelector('#reset-repite')!, VALIDA);
        await raton.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

        expect(navega).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(2500);
        expect(navega).toHaveBeenCalledWith('/login');
      } finally {
        vi.useRealTimers();
      }
    });

    it('si se abandona la pantalla, el salto pendiente no arrastra a nadie', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        const { vista, router } = await monta({ token: 't-1' });
        const navega = vi.spyOn(router, 'navigateByUrl');
        const raton = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

        await raton.type(document.querySelector('#reset-nueva')!, VALIDA);
        await raton.type(document.querySelector('#reset-repite')!, VALIDA);
        await raton.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

        vista.fixture.destroy();
        await vi.advanceTimersByTimeAsync(5000);

        expect(navega).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
