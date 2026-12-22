import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { VENTANA } from '../error/fragmentos-caducados';
import { ALMACEN_LOCAL } from '../storage/almacen.port';
import { AlmacenMemoriaAdapter } from '../storage/almacen-memoria.adapter';
import { conSesionDePrueba } from './sesion-de-prueba';
import { SesionDelNavegador } from './sesion-del-navegador';

describe('SesionDelNavegador', () => {
  const almacen = new AlmacenMemoriaAdapter();
  const recarga = vi.fn();

  function monta(hay: boolean) {
    conSesionDePrueba(hay);
    TestBed.configureTestingModule({
      providers: [
        { provide: ALMACEN_LOCAL, useValue: almacen },
        { provide: VENTANA, useValue: { location: { reload: recarga } } },
      ],
    });
    return TestBed.inject(SesionDelNavegador);
  }

  const vuelveALaPestana = () => document.dispatchEvent(new Event('visibilitychange'));

  beforeEach(() => {
    recarga.mockReset();
    almacen.borra('nx-salida-pendiente');
  });
  afterEach(() => conSesionDePrueba(false));

  /** Quien entró antes del 22-dic-2026 los tiene guardados: si se quedaran, seguirían siendo robables. */
  it('borra al arrancar los testigos que guardaba la versión anterior', () => {
    almacen.guarda('nx-access-token', 'a');
    almacen.guarda('nx-refresh-token', 'r');

    const navegador = monta(false);

    expect(almacen.lee('nx-access-token')).toBeNull();
    expect(almacen.lee('nx-refresh-token')).toBeNull();
    expect(navegador.haySesion()).toBe(false);
  });

  it('hay sesión si está la cookie que la acompaña', () => {
    expect(monta(true).haySesion()).toBe(true);
  });

  it('al entrar se vuelve a mirar, y se olvida una salida que quedara a medias', () => {
    const navegador = monta(false);
    navegador.cerrada(false);

    conSesionDePrueba(true);
    navegador.abierta();

    expect(navegador.haySesion()).toBe(true);
    expect(navegador.salidaPendiente()).toBe(false);
  });

  it('una salida pendiente pesa más que la cookie que aún no se ha podido retirar', () => {
    almacen.guarda('nx-salida-pendiente', '1');

    expect(monta(true).haySesion()).toBe(false);
  });

  /** Si no recargara, la pestaña enseñaría a una persona y compraría como otra. */
  it('si en otra pestaña se ha entrado con otra cuenta, esta se recarga al volver', () => {
    monta(true);

    conSesionDePrueba(true, 'otra-cuenta');
    vuelveALaPestana();

    expect(recarga).toHaveBeenCalledTimes(1);
  });

  it('si en otra pestaña se ha salido, aquí también, sin recargar', () => {
    const navegador = monta(true);

    conSesionDePrueba(false);
    vuelveALaPestana();

    expect(navegador.haySesion()).toBe(false);
    expect(recarga).not.toHaveBeenCalled();
  });

  it('volver sin que haya cambiado nada no hace nada', () => {
    const navegador = monta(true);

    vuelveALaPestana();

    expect(navegador.haySesion()).toBe(true);
    expect(recarga).not.toHaveBeenCalled();
  });

  /** Al construir no existe `document.cookie`: leerla tumbaba la compilación de todas las páginas. */
  it('al prerenderizar no toca el documento, y no hay nadie', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });

    expect(monta(true).haySesion()).toBe(false);
  });
});
