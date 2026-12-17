import { Component } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { creaError } from '@shared/error/app-error';
import { exito, fallo } from '@shared/result/result';
import { ActivaCuenta } from '../../application/use-case/activa-cuenta.use-case';
import { ActivacionPage } from './activacion.page';

/**
 * La activación de la cuenta con el código de 6 cifras que llega por correo.
 *
 * <p>Cosas que solo se ven cuando fallan, y que por eso hay que fijar aquí:
 *
 * <ul>
 *   <li>Todos los fallos se dicen con UN mensaje: distinguir «código mal» de «no existe esa cuenta»
 *       permitiría averiguar qué correos están registrados.
 *   <li>El reenvío contesta SIEMPRE lo mismo, exista la cuenta o no.
 *   <li>El salto al acceso es diferido, y el temporizador se cancela al salir.
 *   <li>TRANSICIÓN (hasta un día después de llegar a PRO): un enlace viejo con `?code=` sigue activando solo.
 * </ul>
 */
@Component({ selector: 'nx-vacia', template: '' })
class Vacia {}

interface Opciones {
  code?: string;
  email?: string;
  aviso?: string;
  activacion?: Awaited<ReturnType<ActivaCuenta['ejecuta']>>;
  reenvio?: Awaited<ReturnType<ActivaCuenta['reenviaElCorreo']>>;
}

async function monta(opciones: Opciones = {}) {
  const activaCuenta = {
    ejecuta: vi.fn(async (_email: string, _codigo: string) => opciones.activacion ?? exito(undefined)),
    ejecutaConEnlace: vi.fn(async (_codigo: string) => opciones.activacion ?? exito(undefined)),
    reenviaElCorreo: vi.fn(async (_email: string) => opciones.reenvio ?? exito(undefined)),
  };

  const vista = await render(ActivacionPage, {
    inputs: { code: opciones.code ?? '', email: opciones.email ?? '', aviso: opciones.aviso ?? '' },
    providers: [
      provideRouter([{ path: '**', component: Vacia }]),
      { provide: ActivaCuenta, useValue: activaCuenta },
    ],
  });
  await vista.fixture.whenStable();
  vista.fixture.detectChanges();

  return { vista, activaCuenta, router: vista.fixture.debugElement.injector.get(Router) };
}

const campoCorreo = () => document.querySelector<HTMLInputElement>('#activacion-email')!;
const campoCodigo = () => document.querySelector<HTMLInputElement>('#activacion-codigo')!;
const botonActivar = () => screen.getByRole('button', { name: 'Activar' });

describe('ActivacionPage', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  describe('el código de 6 cifras', () => {
    it('explica que se ha enviado un código y no activa nada por sí sola', async () => {
      const { activaCuenta } = await monta();

      expect(screen.getByText(/código de 6 cifras a tu correo/)).toBeInTheDocument();
      expect(activaCuenta.ejecuta).not.toHaveBeenCalled();
      expect(activaCuenta.ejecutaConEnlace).not.toHaveBeenCalled();
    });

    it('el campo del código es numérico y lo ofrece el autocompletado del móvil', async () => {
      await monta();

      expect(campoCodigo().getAttribute('inputmode')).toBe('numeric');
      expect(campoCodigo().getAttribute('autocomplete')).toBe('one-time-code');
    });

    it('el correo de la dirección viene puesto y se puede cambiar', async () => {
      await monta({ email: 'ana@nx036.com' });
      expect(campoCorreo().value).toBe('ana@nx036.com');

      await userEvent.clear(campoCorreo());
      await userEvent.type(campoCorreo(), 'luis@nx036.com');
      expect(campoCorreo().value).toBe('luis@nx036.com');
    });

    it('activa con el correo y el código tecleados', async () => {
      const { activaCuenta } = await monta({ email: 'ana@nx036.com' });

      await userEvent.type(campoCodigo(), '123456');
      await userEvent.click(botonActivar());

      expect(activaCuenta.ejecuta).toHaveBeenCalledWith('ana@nx036.com', '123456');
      expect(screen.getByText(/Cuenta activada/)).toBeInTheDocument();
    });

    it('un código pegado con espacios se limpia', async () => {
      const { activaCuenta } = await monta({ email: 'ana@nx036.com' });

      campoCodigo().focus();
      await userEvent.paste('123 456');
      expect(campoCodigo().value).toBe('123456');
      await userEvent.click(botonActivar());

      expect(activaCuenta.ejecuta).toHaveBeenCalledWith('ana@nx036.com', '123456');
    });

    it('con un código que no son 6 cifras ni se hace la petición', async () => {
      const { activaCuenta } = await monta({ email: 'ana@nx036.com' });

      await userEvent.type(campoCodigo(), '12ab');
      await userEvent.click(botonActivar());

      expect(activaCuenta.ejecuta).not.toHaveBeenCalled();
      expect(screen.getByText('El código tiene 6 cifras.')).toBeInTheDocument();
    });

    it('sin correo no se envía', async () => {
      const { activaCuenta } = await monta();

      await userEvent.type(campoCodigo(), '123456');
      await userEvent.click(botonActivar());

      expect(activaCuenta.ejecuta).not.toHaveBeenCalled();
    });

    it('cualquier fallo se dice con el mensaje único del backend, y no se salta a ninguna parte', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        const { router } = await monta({
          email: 'ana@nx036.com',
          activacion: fallo(creaError('peticion-invalida', 'Código incorrecto o caducado.')),
        });
        const navega = vi.spyOn(router, 'navigateByUrl');
        const raton = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

        await raton.type(campoCodigo(), '123456');
        await raton.click(botonActivar());

        expect(screen.getByText('Código incorrecto o caducado.')).toBeInTheDocument();
        await vi.advanceTimersByTimeAsync(5000);
        expect(navega).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('tras activar se pasa al acceso, pero con tiempo para leerlo', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        const { router } = await monta({ email: 'ana@nx036.com' });
        const navega = vi.spyOn(router, 'navigateByUrl');
        const raton = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

        await raton.type(campoCodigo(), '123456');
        await raton.click(botonActivar());

        expect(navega).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1800);
        expect(navega).toHaveBeenCalledWith('/login');
      } finally {
        vi.useRealTimers();
      }
    });

    it('si se abandona la pantalla, el salto pendiente no arrastra a nadie', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        const { vista, router } = await monta({ email: 'ana@nx036.com' });
        const navega = vi.spyOn(router, 'navigateByUrl');
        const raton = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

        await raton.type(campoCodigo(), '123456');
        await raton.click(botonActivar());
        vista.fixture.destroy();
        await vi.advanceTimersByTimeAsync(5000);

        expect(navega).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it('sin ?email= en la dirección el enrutador ata undefined y el formulario sigue existiendo', async () => {
    await render(ActivacionPage, {
      inputs: { email: undefined as unknown as string },
      providers: [
        provideRouter([{ path: '**', component: Vacia }]),
        { provide: ActivaCuenta, useValue: {} },
      ],
    });

    expect(campoCorreo().value).toBe('');
    expect(campoCodigo()).not.toBeNull();
  });

  describe('llegada desde el acceso con la cuenta sin activar', () => {
    it('avisa de que la cuenta aún no está activada y deja a mano el reenvío', async () => {
      await monta({ email: 'ana@nx036.com', aviso: 'sin-activar' });

      expect(screen.getByText(/Tu cuenta aún no está activada/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Reenviar código/ })).toBeEnabled();
    });

    it('sin el parámetro no hay aviso', async () => {
      await monta({ email: 'ana@nx036.com' });

      expect(screen.queryByText(/Tu cuenta aún no está activada/)).toBeNull();
    });
  });

  // TRANSICIÓN: se borra un día después de llegar a PRO, junto con el parámetro `code`.
  describe('enlaces viejos con ?code= (transición)', () => {
    it('con el testigo en la dirección se activa sola', async () => {
      const { activaCuenta } = await monta({ code: 'c-123' });

      expect(activaCuenta.ejecutaConEnlace).toHaveBeenCalledWith('c-123');
      expect(activaCuenta.ejecuta).not.toHaveBeenCalled();
      expect(screen.getByText(/Cuenta activada/)).toBeInTheDocument();
    });

    it('un enlace caducado se dice con el mensaje del backend', async () => {
      await monta({
        code: 'c-vieja',
        activacion: fallo(creaError('peticion-invalida', 'Código incorrecto o caducado.')),
      });

      expect(screen.getByText('Código incorrecto o caducado.')).toBeInTheDocument();
    });
  });

  describe('reenviar el código', () => {
    it('contesta lo mismo aunque el envío falle: no se puede saber si la cuenta existe', async () => {
      await monta({
        email: 'ana@nx036.com',
        reenvio: fallo(creaError('no-encontrado', 'no existe esa cuenta')),
      });

      await userEvent.click(screen.getByRole('button', { name: /Reenviar/ }));

      expect(screen.getByText(/Si esa cuenta existe y está pendiente/)).toBeInTheDocument();
      expect(screen.queryByText(/no existe esa cuenta/)).toBeNull();
    });

    it('después de reenviar hay que esperar antes de repetir', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        const { activaCuenta, vista } = await monta({ email: 'ana@nx036.com' });
        const raton = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

        await raton.click(screen.getByRole('button', { name: /Reenviar/ }));
        expect(activaCuenta.reenviaElCorreo).toHaveBeenCalledTimes(1);

        await raton.click(screen.getByRole('button', { name: /Reenviar/ }));
        expect(activaCuenta.reenviaElCorreo).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(31_000);
        vista.fixture.detectChanges();

        await raton.click(screen.getByRole('button', { name: /Reenviar/ }));
        expect(activaCuenta.reenviaElCorreo).toHaveBeenCalledTimes(2);
      } finally {
        vi.useRealTimers();
      }
    });

    it('sin dirección escrita no se manda nada', async () => {
      const { activaCuenta } = await monta();

      await userEvent.click(screen.getByRole('button', { name: /Reenviar/ }));

      expect(activaCuenta.reenviaElCorreo).not.toHaveBeenCalled();
    });
  });
});
