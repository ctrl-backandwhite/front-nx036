import { TestBed } from '@angular/core/testing';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';
import { Subject } from 'rxjs';
import { Plataforma } from '../platform/plataforma';
import { ESPERA_ANTES_DE_AVISAR_MS, NavegacionEnCurso } from './navegacion-en-curso';

describe('NavegacionEnCurso', () => {
  let eventos: Subject<unknown>;
  let router: { events: Subject<unknown>; url: string; navigated: boolean };

  function crea(esNavegador = true): NavegacionEnCurso {
    eventos = new Subject();
    router = { events: eventos, url: '/orders', navigated: true };
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: Plataforma, useValue: { esNavegador } },
      ],
    });
    return TestBed.inject(NavegacionEnCurso);
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('avisa solo si el cambio de pantalla tarda', () => {
    const navegacion = crea();
    eventos.next(new NavigationStart(1, '/profile'));
    vi.advanceTimersByTime(ESPERA_ANTES_DE_AVISAR_MS - 1);
    expect(navegacion.lenta()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(navegacion.lenta()).toBe(true);
    eventos.next(new NavigationEnd(1, '/profile', '/profile'));
    expect(navegacion.lenta()).toBe(false);
  });

  it('un cambio rápido no llega a avisar nunca', () => {
    const navegacion = crea();
    eventos.next(new NavigationStart(1, '/profile'));
    vi.advanceTimersByTime(50);
    eventos.next(new NavigationEnd(1, '/profile', '/profile'));
    vi.advanceTimersByTime(1000);
    expect(navegacion.lenta()).toBe(false);
  });

  it('se quita también si se cancela o falla', () => {
    const navegacion = crea();
    for (const final of [new NavigationCancel(1, '/profile', ''), new NavigationError(1, '/profile', null)]) {
      eventos.next(new NavigationStart(1, '/profile'));
      vi.advanceTimersByTime(ESPERA_ANTES_DE_AVISAR_MS);
      expect(navegacion.lenta()).toBe(true);
      eventos.next(final);
      expect(navegacion.lenta()).toBe(false);
    }
  });

  it('pulsar otra opción a medias mantiene el aviso hasta que llega la última', () => {
    const navegacion = crea();
    eventos.next(new NavigationStart(1, '/profile'));
    vi.advanceTimersByTime(ESPERA_ANTES_DE_AVISAR_MS);
    eventos.next(new NavigationStart(2, '/wallet'));
    eventos.next(new NavigationCancel(1, '/profile', ''));
    expect(navegacion.lenta()).toBe(true);
    eventos.next(new NavigationEnd(2, '/wallet', '/wallet'));
    expect(navegacion.lenta()).toBe(false);
  });

  it('filtrar, que solo cambia los parámetros, no cuenta', () => {
    const navegacion = crea();
    router.url = '/catalog?sort=newest';
    eventos.next(new NavigationStart(1, '/catalog?sort=price_asc'));
    vi.advanceTimersByTime(1000);
    expect(navegacion.lenta()).toBe(false);
  });

  it('la primera carga y el prerenderizado no cuentan', () => {
    const navegacion = crea();
    router.navigated = false;
    eventos.next(new NavigationStart(1, '/profile'));
    vi.advanceTimersByTime(1000);
    expect(navegacion.lenta()).toBe(false);

    TestBed.resetTestingModule();
    const enServidor = crea(false);
    eventos.next(new NavigationStart(1, '/profile'));
    vi.advanceTimersByTime(1000);
    expect(enServidor.lenta()).toBe(false);
  });
});
