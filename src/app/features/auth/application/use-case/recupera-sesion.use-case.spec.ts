import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exito, fallo } from '@shared/result/result';
import { creaError } from '@shared/error/app-error';
import { conSesionDePrueba } from '@core/auth/sesion-de-prueba';
import { SesionDelNavegador } from '@core/auth/sesion-del-navegador';
import { SesionActual } from '@core/auth/sesion-actual';
import { RECUPERADOR_DE_SESION } from '@core/auth/recuperador-de-sesion.port';
import { ALMACEN_LOCAL } from '@core/storage/almacen.port';
import { AlmacenMemoriaAdapter } from '@core/storage/almacen-memoria.adapter';
import { AUTENTICACION_PORT, USUARIO_ACTUAL_PORT, UsuarioActualPort } from '../../domain/port/autenticacion.port';
import { Usuario } from '../../domain/model/usuario';
import { SesionStore } from '../state/sesion.store';
import { RecuperaSesion } from './recupera-sesion.use-case';

/** Abre la sesión con el módulo ya montado, como cuando se acaba de entrar. */
function abreSesion(): void {
  conSesionDePrueba(true);
  TestBed.inject(SesionDelNavegador).relee();
}

afterEach(() => conSesionDePrueba(false));

const ANA: Usuario = {
  id: 'u-1',
  email: 'ana@ejemplo.com',
  rol: 'OPERATOR',
  activo: true,
  nombreVisible: 'Ana',
  pais: 'ES',
  creadoEl: '2026-01-01T00:00:00Z',
  permisos: [],
};

describe('RecuperaSesion como recuperador del núcleo', () => {
  let usuarioActual: UsuarioActualPort;
  const sal = vi.fn();

  beforeEach(() => {
    sal.mockReset();
    usuarioActual = { consulta: vi.fn().mockResolvedValue(exito(ANA)), actualiza: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        AlmacenMemoriaAdapter,
        { provide: ALMACEN_LOCAL, useExisting: AlmacenMemoriaAdapter },
        { provide: USUARIO_ACTUAL_PORT, useValue: usuarioActual },
        { provide: AUTENTICACION_PORT, useValue: { entra: vi.fn(), sal } },
        { provide: RECUPERADOR_DE_SESION, useExisting: RecuperaSesion },
      ],
    });
  });

  /** Sería una llamada inútil en cada arranque en frío de cualquier visitante anónimo, que son la mayoría. */
  it('sin credencial no pregunta al backend, pero deja la sesión RESUELTA', async () => {
    await TestBed.inject(RecuperaSesion).asegura();

    expect(usuarioActual.consulta).not.toHaveBeenCalled();
    expect(TestBed.inject(SesionActual).resuelta()).toBe(true);
    expect(TestBed.inject(SesionActual).haySesion()).toBe(false);
  });

  it('publica en el núcleo lo mínimo para decidir qué se enseña', async () => {
    abreSesion();

    await TestBed.inject(RecuperaSesion).asegura();

    const nucleo = TestBed.inject(SesionActual);
    expect(nucleo.datos()).toEqual({
      id: 'u-1',
      rol: 'OPERATOR',
      nombreVisible: 'Ana',
      email: 'ana@ejemplo.com',
      pais: 'ES',
    });
    expect(nucleo.esPersonalInterno()).toBe(true);
    // La cuenta entera se queda en «auth»; el núcleo solo publica el hecho.
    expect(TestBed.inject(SesionStore).usuario()?.email).toBe('ana@ejemplo.com');
  });

  /** Navegar entre dos rutas protegidas no puede disparar una consulta del perfil por cada salto. */
  it('si la sesión ya está resuelta, no vuelve a preguntar', async () => {
    abreSesion();
    const caso = TestBed.inject(RecuperaSesion);

    await caso.asegura();
    await caso.asegura();

    expect(usuarioActual.consulta).toHaveBeenCalledTimes(1);
  });

  it('un fallo deja la sesión resuelta y sin nadie dentro, sin lanzar', async () => {
    abreSesion();
    vi.mocked(usuarioActual.consulta).mockResolvedValue(fallo(creaError('no-autenticado')));

    await TestBed.inject(RecuperaSesion).asegura();

    expect(TestBed.inject(SesionActual).resuelta()).toBe(true);
    expect(TestBed.inject(SesionActual).haySesion()).toBe(false);
  });

  it('al limpiar la sesión, el núcleo se entera', async () => {
    abreSesion();
    await TestBed.inject(RecuperaSesion).asegura();

    TestBed.inject(SesionStore).limpia();

    expect(TestBed.inject(SesionActual).datos()).toBeNull();
    expect(TestBed.inject(SesionActual).resuelta()).toBe(true);
  });

  /**
   * Se pulsó «salir» sin cobertura: la cookie HttpOnly sigue viva y solo el servidor puede retirarla. Si
   * no se reintentara, el siguiente que abriera el navegador entraría en la cuenta de quien salió.
   */
  it('una salida que no llegó al servidor se repite al arrancar, y no se entra', async () => {
    conSesionDePrueba(true);
    TestBed.inject(ALMACEN_LOCAL).guarda('nx-salida-pendiente', '1');
    sal.mockResolvedValue(exito(undefined));

    await TestBed.inject(RecuperaSesion).asegura();

    expect(sal).toHaveBeenCalledTimes(1);
    expect(usuarioActual.consulta).not.toHaveBeenCalled();
    expect(TestBed.inject(SesionActual).haySesion()).toBe(false);
    expect(TestBed.inject(SesionDelNavegador).salidaPendiente()).toBe(false);
  });

  it('si el servidor sigue sin contestar, la salida continúa pendiente y tampoco se entra', async () => {
    conSesionDePrueba(true);
    TestBed.inject(ALMACEN_LOCAL).guarda('nx-salida-pendiente', '1');
    sal.mockResolvedValue(fallo(creaError('sin-conexion')));

    await TestBed.inject(RecuperaSesion).asegura();

    expect(usuarioActual.consulta).not.toHaveBeenCalled();
    expect(TestBed.inject(SesionDelNavegador).salidaPendiente()).toBe(true);
  });

  /** Caducó, o se cerró desde otro equipo: nadie ha pulsado «salir» y la cabecera tiene que enterarse. */
  it('cuando la sesión se acaba sola, deja de haber alguien dentro', async () => {
    abreSesion();
    await TestBed.inject(RecuperaSesion).asegura();
    TestBed.tick();
    expect(TestBed.inject(SesionActual).haySesion()).toBe(true);

    conSesionDePrueba(false);
    TestBed.inject(SesionDelNavegador).relee();
    TestBed.tick();

    expect(TestBed.inject(SesionActual).haySesion()).toBe(false);
  });
});
