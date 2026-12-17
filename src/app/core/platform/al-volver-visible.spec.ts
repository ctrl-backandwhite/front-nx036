import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { alVolverVisible } from './al-volver-visible';

const llamadas = { n: 0 };

@Component({ selector: 'nx-prueba', template: '' })
class Prueba {
  constructor() {
    alVolverVisible(() => llamadas.n++);
  }
}

function cambiaVisibilidad(estado: 'visible' | 'hidden'): void {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => estado });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('alVolverVisible', () => {
  beforeEach(() => {
    llamadas.n = 0;
  });
  afterEach(() => cambiaVisibilidad('visible'));

  it('actúa al volver a la pestaña, no al abandonarla', () => {
    const fixture = TestBed.createComponent(Prueba);

    cambiaVisibilidad('hidden');
    expect(llamadas.n).toBe(0);
    cambiaVisibilidad('visible');
    expect(llamadas.n).toBe(1);
    fixture.destroy();
  });

  it('al morir el componente deja de escuchar', () => {
    const fixture = TestBed.createComponent(Prueba);
    fixture.destroy();

    cambiaVisibilidad('visible');

    expect(llamadas.n).toBe(0);
  });
});
