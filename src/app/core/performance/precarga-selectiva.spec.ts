import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Route, Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { SesionActual } from '../auth/sesion-actual';
import { Precarga, PrecargaSelectiva } from './precarga-selectiva';

describe('PrecargaSelectiva', () => {
  const haySesion = signal(false);
  const router = { url: '/' };
  const pantalla = (precarga?: Precarga): Route => ({
    loadComponent: () => Promise.reject(new Error('no se usa')),
    data: { precarga },
  });

  function crea(): PrecargaSelectiva {
    TestBed.configureTestingModule({
      providers: [
        { provide: SesionActual, useValue: { haySesion } },
        { provide: Router, useValue: router },
      ],
    });
    return TestBed.inject(PrecargaSelectiva);
  }

  beforeEach(() => {
    vi.useFakeTimers();
    haySesion.set(false);
    router.url = '/';
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'connection');
  });

  it('sin marcar no descarga nada, y lo marcado espera a que la página esté servida', async () => {
    const estrategia = crea();
    const carga = vi.fn(() => of(null));
    estrategia.preload(pantalla(), carga).subscribe();
    estrategia.preload(pantalla(true), carga).subscribe();
    await vi.advanceTimersByTimeAsync(1_900);
    expect(carga).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(carga).toHaveBeenCalledTimes(1);
  });

  it('lo de la cuenta exige sesión y lo del panel, estar en él', async () => {
    const estrategia = crea();
    const cuenta = vi.fn(() => of(null));
    const panel = vi.fn(() => of(null));
    const pide = async () => {
      estrategia.preload(pantalla('sesion'), cuenta).subscribe();
      estrategia.preload(pantalla('panel'), panel).subscribe();
      await vi.advanceTimersByTimeAsync(2_100);
    };
    await pide();
    expect(cuenta).not.toHaveBeenCalled();
    expect(panel).not.toHaveBeenCalled();
    haySesion.set(true);
    router.url = '/admin/orders';
    await pide();
    expect(cuenta).toHaveBeenCalledTimes(1);
    expect(panel).toHaveBeenCalledTimes(1);
  });

  it('con ahorro de datos no se adelanta nada', async () => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
    const carga = vi.fn(() => of(null));
    crea().preload(pantalla(true), carga).subscribe();
    await vi.advanceTimersByTimeAsync(2_100);
    expect(carga).not.toHaveBeenCalled();
  });

  it('las pantallas bajan de una en una, y un fallo no detiene la fila', async () => {
    const estrategia = crea();
    const primera = new Subject<void>();
    const segunda = vi.fn(() => throwError(() => new Error('red')));
    const tercera = vi.fn(() => of(null));
    estrategia.preload(pantalla(true), () => primera).subscribe();
    estrategia.preload(pantalla(true), segunda).subscribe();
    estrategia.preload(pantalla(true), tercera).subscribe();
    await vi.advanceTimersByTimeAsync(2_100);
    expect(segunda).not.toHaveBeenCalled();
    primera.complete();
    await vi.advanceTimersByTimeAsync(0);
    expect(segunda).toHaveBeenCalled();
    expect(tercera).toHaveBeenCalled();
  });

  it('un grupo de rutas no ocupa la fila: espera a sus hijas y la bloquearía', async () => {
    const estrategia = crea();
    const hija = vi.fn(() => of(null));
    const grupo: Route = { loadChildren: () => [], data: { precarga: true } };
    let terminado = false;
    estrategia
      .preload(grupo, () => estrategia.preload(pantalla(true), hija))
      .subscribe({ complete: () => (terminado = true) });
    await vi.advanceTimersByTimeAsync(4_200);
    expect(hija).toHaveBeenCalled();
    expect(terminado).toBe(true);
  });
});
