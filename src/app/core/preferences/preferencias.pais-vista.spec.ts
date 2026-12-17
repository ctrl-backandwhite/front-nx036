import { TestBed } from '@angular/core/testing';
import { PreferenciasService, paisValido } from './preferencias';

describe('país de vista del ADMIN (nx036-country-view)', () => {
  afterEach(() => {
    document.cookie = 'nx036-country-view=; Max-Age=0; Path=/';
  });

  it('se guarda en su cookie y se lee al arrancar', () => {
    TestBed.inject(PreferenciasService).cambiaPaisVista('at');

    expect(document.cookie).toContain('nx036-country-view=AT');
    TestBed.resetTestingModule();
    expect(TestBed.inject(PreferenciasService).paisVista()).toBe('AT');
  });

  it('una cookie con basura se descarta', () => {
    document.cookie = 'nx036-country-view=%3Cscript%3E; Path=/';
    expect(TestBed.inject(PreferenciasService).paisVista()).toBe('');
    expect(paisValido('ESP')).toBe('');
    expect(paisValido(null)).toBe('');
  });
});
