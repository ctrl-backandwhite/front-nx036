import { Component } from '@angular/core';
import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';
import { preguntaAntesDeSalir } from './salida-con-seleccion.guard';

let deja = true;

@Component({ template: 'ficha' })
class Ficha {
  puedeSalir(): Promise<boolean> {
    return Promise.resolve(deja);
  }
}

@Component({ template: 'otra' })
class Otra {}

describe('preguntaAntesDeSalir', () => {
  async function abre(): Promise<Router> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'catalog/:slug', component: Ficha, canDeactivate: [preguntaAntesDeSalir] },
          { path: '**', component: Otra },
        ]),
      ],
    });
    await (await RouterTestingHarness.create()).navigateByUrl('/catalog/uno');
    return TestBed.inject(Router);
  }

  it('no sale, ni a otra pantalla ni a OTRO producto, si la ficha dice que no', async () => {
    deja = false;
    const router = await abre();
    expect(await router.navigateByUrl('/cart')).toBe(false);
    // De producto a producto el componente se reutiliza: aun así hay que preguntar.
    expect(await router.navigateByUrl('/catalog/dos')).toBe(false);
    expect(TestBed.inject(Location).path()).toBe('/catalog/uno');
  });

  it('sale si la ficha lo permite', async () => {
    deja = true;
    const router = await abre();
    expect(await router.navigateByUrl('/catalog/dos')).toBe(true);
    expect(await router.navigateByUrl('/cart')).toBe(true);
  });
});
