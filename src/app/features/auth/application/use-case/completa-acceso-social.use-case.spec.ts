import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exito, fallo } from '@shared/result/result';
import { creaError } from '@shared/error/app-error';
import { conSesionDePrueba } from '@core/auth/sesion-de-prueba';
import { SesionDelNavegador } from '@core/auth/sesion-del-navegador';
import { ALMACEN_LOCAL } from '@core/storage/almacen.port';
import { AlmacenMemoriaAdapter } from '@core/storage/almacen-memoria.adapter';
import { USUARIO_ACTUAL_PORT, UsuarioActualPort } from '../../domain/port/autenticacion.port';
import {
  DESTINO_TRAS_ACCESO_PORT,
  DestinoTrasAccesoPort,
} from '../../domain/port/destino-tras-acceso.port';
import { Usuario } from '../../domain/model/usuario';
import { SesionStore } from '../state/sesion.store';
import { CompletaAccesoSocial } from './completa-acceso-social.use-case';

afterEach(() => conSesionDePrueba(false));

const cliente: Usuario = {
  id: 'u-1',
  email: 'alguien@ejemplo.com',
  rol: 'USER',
  activo: true,
  creadoEl: '2026-01-01T00:00:00Z',
  permisos: [],
};

describe('CompletaAccesoSocial', () => {
  let usuarioActual: UsuarioActualPort;
  let destino: DestinoTrasAccesoPort & { guardado: string | null; testigo: string | null };

  // La cookie la ha puesto el servidor antes de devolver aquí.
  beforeEach(() => {
    conSesionDePrueba(true);
    usuarioActual = {
      consulta: vi.fn().mockResolvedValue(exito(cliente)),
      actualiza: vi.fn(),
    };
    destino = {
      guardado: null,
      testigo: null,
      recuerda(valor: string) {
        this.guardado = valor;
      },
      recoge() {
        const valor = this.guardado;
        this.guardado = null;
        return valor;
      },
      recuerdaTestigo(valor: string) {
        this.testigo = valor;
      },
      consumeTestigo() {
        const valor = this.testigo;
        this.testigo = null;
        return valor;
      },
    };
    TestBed.configureTestingModule({
      providers: [
        AlmacenMemoriaAdapter,
        { provide: ALMACEN_LOCAL, useExisting: AlmacenMemoriaAdapter },
        { provide: USUARIO_ACTUAL_PORT, useValue: usuarioActual },
        { provide: DESTINO_TRAS_ACCESO_PORT, useValue: destino },
      ],
    });
  });

  it('da la sesión por abierta y publica quién ha entrado', async () => {
    const caso = TestBed.inject(CompletaAccesoSocial);
    destino.recuerdaTestigo('t-1');

    const ruta = await caso.ejecuta(`sesion=1&nonce=t-1`);

    expect(TestBed.inject(SesionDelNavegador).haySesion()).toBe(true);
    expect(TestBed.inject(SesionStore).usuario()?.email).toBe('alguien@ejemplo.com');
    expect(ruta).toBe('/');
  });

  /** Un enlace ajeno al retorno no puede hacerse pasar por un acceso que empezó en esta pestaña. */
  it('rechaza un retorno que no venga de un flujo abierto en esta pestaña', async () => {
    const caso = TestBed.inject(CompletaAccesoSocial);
    // Esta pestaña no ha arrancado ningún acceso social: no hay testigo anotado.

    const ruta = await caso.ejecuta(`sesion=1&nonce=el-del-atacante`);

    expect(ruta).toBeNull();
    expect(TestBed.inject(SesionStore).haySesion()).toBe(false);
    expect(usuarioActual.consulta).not.toHaveBeenCalled();
  });

  it('rechaza el retorno si el testigo no es el que esta pestaña guardó', async () => {
    const caso = TestBed.inject(CompletaAccesoSocial);
    destino.recuerdaTestigo('el-mio');

    const ruta = await caso.ejecuta(`sesion=1&nonce=otro`);

    expect(ruta).toBeNull();
    expect(TestBed.inject(SesionStore).haySesion()).toBe(false);
  });

  /** Un testigo vale UNA vez: reutilizar un destino de éxito ya consumido no entra. */
  it('el testigo se consume: el mismo retorno no vale dos veces', async () => {
    const caso = TestBed.inject(CompletaAccesoSocial);
    destino.recuerdaTestigo('t-1');
    const fragmento = `sesion=1&nonce=t-1`;

    expect(await caso.ejecuta(fragmento)).not.toBeNull();

    expect(await caso.ejecuta(fragmento)).toBeNull();
  });

  it('ignora los testigos que alguien escriba en la dirección', async () => {
    const caso = TestBed.inject(CompletaAccesoSocial);

    const ruta = await caso.ejecuta('token=cabecera.contenido.firma&nonce=t-1');

    expect(ruta).toBeNull();
    expect(TestBed.inject(SesionStore).haySesion()).toBe(false);
    expect(usuarioActual.consulta).not.toHaveBeenCalled();
  });

  it('vuelve al destino que se apuntó antes de saltar al proveedor, y lo consume', async () => {
    destino.recuerda('/checkout');
    const caso = TestBed.inject(CompletaAccesoSocial);

    destino.recuerdaTestigo('t-1');
    expect(await caso.ejecuta(`sesion=1&nonce=t-1`)).toBe('/checkout');
    expect(destino.recoge()).toBeNull();
  });

  it('descarta un destino que apunte fuera del sitio', async () => {
    destino.recuerda('//otra-web.com');
    const caso = TestBed.inject(CompletaAccesoSocial);

    destino.recuerdaTestigo('t-1');
    expect(await caso.ejecuta(`sesion=1&nonce=t-1`)).toBe('/');
  });

  it('lleva al panel a quien es del personal de la casa', async () => {
    vi.mocked(usuarioActual.consulta).mockResolvedValue(exito({ ...cliente, rol: 'ADMIN' }));
    const caso = TestBed.inject(CompletaAccesoSocial);

    destino.recuerdaTestigo('t-1');
    expect(await caso.ejecuta(`sesion=1&nonce=t-1`)).toBe('/admin');
  });

  it('si el perfil no responde sigue adelante: la sesión ya está abierta', async () => {
    vi.mocked(usuarioActual.consulta).mockResolvedValue(fallo(creaError('sin-conexion')));
    const caso = TestBed.inject(CompletaAccesoSocial);

    destino.recuerdaTestigo('t-1');
    expect(await caso.ejecuta(`sesion=1&nonce=t-1`)).toBe('/');
    expect(TestBed.inject(SesionDelNavegador).haySesion()).toBe(true);
  });
});
