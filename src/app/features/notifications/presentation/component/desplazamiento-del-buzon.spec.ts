import { Component, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { render } from '@testing-library/angular';
import { Aviso } from '../../domain/model/aviso';
import { LecturaDeAviso } from './lectura-de-aviso';
import { ListaDeAvisos } from './lista-de-avisos';

/**
 * La bandeja tiene una altura fija y la tarjeta recorta lo que sobra: quien tiene que desplazarse es el
 * interior de cada columna. jsdom no mide, así que aquí se fija la cadena de clases que lo consigue; la
 * medida de verdad (40 avisos, a 1440 y a 390 px) se hace en el navegador.
 */
const AVISO: Aviso = {
  id: 'a1',
  tipoDeSuceso: 'ORDER_SHIPPED',
  titulo: 'Pedido enviado',
  canal: 'INBOX',
  creadoEl: '2026-09-01T10:00:00Z',
};

@Component({
  selector: 'nx-anfitrion',
  imports: [ListaDeAvisos, LecturaDeAviso],
  template: `
    <nx-lista-de-avisos [avisos]="[aviso]" carpeta="inbox" [marcados]="marcados" [abiertoId]="abierto()?.id ?? null" />
    <nx-lectura-de-aviso [aviso]="abierto()" carpeta="inbox" />
  `,
})
class Anfitrion {
  readonly aviso = AVISO;
  readonly marcados = new Set<string>();
  readonly abierto = signal<Aviso | null>(null);
}

async function monta() {
  const { fixture, container } = await render(Anfitrion, { providers: [provideRouter([])] });
  const elemento = (selector: string) => container.querySelector(selector)!;
  return {
    lista: elemento('nx-lista-de-avisos'),
    columnaDeAvisos: elemento('aside'),
    lectura: elemento('nx-lectura-de-aviso'),
    panel: elemento('section'),
    abre: async () => {
      fixture.componentInstance.abierto.set(AVISO);
      await fixture.whenStable();
    },
  };
}

describe('el desplazamiento de la bandeja de avisos', () => {
  it('deja que la columna de avisos se desplace dentro de la altura de la tarjeta', async () => {
    const { lista, columnaDeAvisos } = await monta();

    expect(lista).toHaveClass('flex', 'flex-col', 'min-h-0');
    expect(columnaDeAvisos).toHaveClass('min-h-0', 'flex-1', 'overflow-y-auto');
  });

  it('mantiene opaca la cabecera fija de «Seleccionar todo»', async () => {
    const { columnaDeAvisos } = await monta();
    const cabecera = columnaDeAvisos.querySelector('label')!;

    expect(cabecera).toHaveClass('sticky', 'bg-base-100');
    expect(cabecera).not.toHaveClass('opacity-70');
  });

  it('deja que el mensaje abierto se desplace y ocupe todo el ancho libre', async () => {
    const { lectura, panel, abre } = await monta();
    await abre();

    expect(lectura).toHaveClass('flex', 'flex-col', 'flex-1', 'min-h-0', 'min-w-0');
    expect(panel).toHaveClass('flex-1', 'min-h-0', 'overflow-y-auto');
  });

  it('en el móvil reparte toda la altura a lo único que se ve', async () => {
    const { lista, lectura, abre } = await monta();
    expect(lista).not.toHaveClass('hidden');
    expect(lectura).toHaveClass('hidden', 'sm:flex');

    await abre();

    expect(lista).toHaveClass('hidden', 'sm:flex');
    expect(lectura).not.toHaveClass('hidden');
  });
});
