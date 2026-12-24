import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { DeferBlockState } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { RolDeSesion, SesionActual } from '@core/auth/sesion-actual';
import { ANADIR_AL_CARRITO_PORT } from '@features/cart/domain/port/carrito-compartido.port';
import { creaError } from '@shared/error/app-error';
import { exito, fallo } from '@shared/result/result';
import { FichaDeProducto, VarianteDeProducto } from '../../../domain/model/producto';
import { EDICION_DE_FICHA_PORT } from '../../../domain/port/edicion-de-ficha.port';
import { APLICACION_DEL_CATALOGO } from '../../../catalog.providers';
import { BasculaVariantes } from '../bascula-variantes';
import { BasculaEditable } from './bascula-editable';
import { PedidoMinimoEditable } from './pedido-minimo-editable';

const variante = (id: string, color: string, talla: string, pesoGramos: number, activa = true): VarianteDeProducto => ({
  id, existencias: 1, opciones: { Color: color, Talla: talla }, activa, pesoGramos,
});

const FICHA: FichaDeProducto = {
  id: 'p1', slug: 'vestido', titulo: 'Vestido', ventasMensuales: 0, estado: 'ACTIVE', precio: {},
  arancel: { centimosExtra: null, cubierto: false }, etiquetas: [], origen: '1688', idExterno: '1', moq: 1,
  numeroDeResenas: 0, imagenes: [], ejesDeVariante: [], tramosDePrecio: [], especificaciones: [], atributos: {},
  variantes: [
    variante('bs', 'Blanco', 'S', 330),
    variante('bl', 'Blanco', 'L', 375),
    variante('rl', 'Rojo', 'L', 375),
    variante('retirada', 'Rojo', 'M', 1, false),
  ],
};

function proveedores(puerto: Record<string, unknown>) {
  document.cookie = 'nx036-locale=es';
  return [
    ...APLICACION_DEL_CATALOGO,
    { provide: ANADIR_AL_CARRITO_PORT, useValue: {} },
    { provide: EDICION_DE_FICHA_PORT, useValue: puerto },
  ];
}

async function monta(cambios: Record<string, unknown> = {}) {
  const guardaMedidas = vi.fn().mockResolvedValue(exito({ ...FICHA, titulo: 'Guardada' }));
  const leeMedidasDelPaquete = vi.fn().mockResolvedValue(exito({ largoMm: 320, anchoMm: 240, altoMm: 50 }));
  const cambiada = vi.fn();
  const cancela = vi.fn();
  const vista = await render(BasculaEditable, {
    inputs: { ficha: FICHA },
    on: { cambiada, cancela },
    providers: proveedores({ guardaMedidas, leeMedidasDelPaquete, ...cambios }),
  });
  await vista.fixture.whenStable();
  vista.detectChanges();
  const usuario = userEvent.setup();
  const celda = (id: string, campo: string) =>
    vista.container.querySelector<HTMLInputElement>(`[data-variante=${id}] [data-campo=${campo}]`)!;
  const escribe = async (campo: HTMLElement, valor: string) => {
    await usuario.clear(campo);
    await usuario.type(campo, valor);
  };
  const lote = async (operacion: string, valor: string) => {
    await usuario.selectOptions(screen.getByTestId('lote-operacion'), operacion);
    await escribe(screen.getByTestId('lote-valor'), valor);
  };
  return {
    vista, usuario, celda, escribe, lote, guardaMedidas, cambiada, cancela,
    guarda: () => screen.getByTestId<HTMLButtonElement>('guarda-bascula'),
  };
}

describe('BasculaEditable', () => {
  it('una celda suelta: guarda solo esa variante y devuelve la ficha corregida', async () => {
    const { celda, escribe, guarda, usuario, guardaMedidas, cambiada } = await monta();
    expect(guarda()).toBeDisabled();
    await escribe(celda('bl', 'peso'), '395');
    expect(screen.getByText('antes 375')).toBeInTheDocument();
    await usuario.click(guarda());
    expect(guardaMedidas).toHaveBeenCalledWith('p1', {
      variantes: [{ id: 'bl', pesoGramos: 395, largoMm: null, anchoMm: null, altoMm: null }],
    });
    expect(cambiada).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Guardada' }));
  });

  it('el filtro marca todas las de una talla y la suma va solo a esas', async () => {
    const { celda, lote, usuario, vista } = await monta();
    await usuario.selectOptions(screen.getByTestId('filtro-Talla'), 'L');
    expect(screen.getByTestId('bascula-elegidas')).toHaveTextContent('2 de 3 seleccionadas');
    await lote('sumar', '20');
    await usuario.click(screen.getByTestId('lote-aplicar'));
    expect([celda('bs', 'peso').value, celda('bl', 'peso').value, celda('rl', 'peso').value]).toEqual(['330', '395', '395']);
    await usuario.selectOptions(screen.getByTestId('filtro-Color'), 'Rojo');
    expect(vista.container.querySelectorAll('tbody input:checked')).toHaveLength(1);
  });

  it('cambia un valor por otro en todas de una vez', async () => {
    const { lote, escribe, usuario, guarda, guardaMedidas } = await monta();
    await usuario.click(screen.getByTestId('elige-todas'));
    await lote('cambiar', '380');
    expect(screen.getByTestId('lote-aplicar')).toBeDisabled();
    await escribe(screen.getByTestId('lote-buscado'), '375');
    await usuario.click(screen.getByTestId('lote-aplicar'));
    await usuario.click(guarda());
    const [, cambio] = guardaMedidas.mock.calls[0]!;
    expect(cambio.variantes.map((v: { id: string; pesoGramos: number }) => [v.id, v.pesoGramos])).toEqual([['bl', 380], ['rl', 380]]);
  });

  it('una resta imposible no toca nada y lo explica', async () => {
    const { lote, usuario, guarda } = await monta();
    await usuario.click(screen.getByTestId('elige-todas'));
    await lote('restar', '350');
    await usuario.click(screen.getByTestId('lote-aplicar'));
    expect(screen.getByTestId('lote-aviso')).toHaveTextContent('1 variantes quedarían con un valor imposible');
    expect(guarda()).toBeDisabled();
  });

  it('un peso borrado no se puede guardar', async () => {
    const { celda, usuario, guarda } = await monta();
    await usuario.clear(celda('bl', 'peso'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(guarda()).toBeDisabled();
  });

  it('las medidas del paquete se guardan sin mandar ninguna variante', async () => {
    const { escribe, usuario, guarda, guardaMedidas } = await monta();
    await escribe(screen.getByTestId('paquete-largo'), '30.5');
    await usuario.click(guarda());
    expect(guardaMedidas).toHaveBeenCalledWith('p1', {
      paquete: { largoMm: 305, anchoMm: 240, altoMm: 50 }, variantes: [],
    });
  });

  it('si no se lee el paquete las variantes se editan igual, sin mandarlo', async () => {
    const { celda, escribe, usuario, guarda, guardaMedidas } = await monta({
      leeMedidasDelPaquete: vi.fn().mockResolvedValue(fallo(creaError('desconocido', ''))),
    });
    expect(screen.getByText(/No se han podido leer las medidas/)).toBeInTheDocument();
    await escribe(celda('bs', 'peso'), '340');
    await usuario.click(guarda());
    expect(guardaMedidas.mock.calls[0]![1]).not.toHaveProperty('paquete');
  });

  it('si el servidor lo rechaza no da el cambio por hecho y deja reintentar', async () => {
    const { celda, escribe, usuario, guarda, cambiada } = await monta({
      guardaMedidas: vi.fn().mockResolvedValue(fallo(creaError('conflicto', 'No'))),
    });
    await escribe(celda('bs', 'peso'), '340');
    await usuario.click(guarda());
    expect(cambiada).not.toHaveBeenCalled();
    expect(guarda()).toBeEnabled();
    expect(celda('bs', 'peso').value).toBe('340');
  });

  it('cancelar no guarda nada', async () => {
    const { celda, escribe, usuario, guardaMedidas, cancela } = await monta();
    await escribe(celda('bs', 'peso'), '340');
    await usuario.click(screen.getByText('Cancelar', { selector: 'button' }));
    expect(cancela).toHaveBeenCalled();
    expect(guardaMedidas).not.toHaveBeenCalled();
  });
});

describe('quién ve el botón de editar la báscula', () => {
  async function comoRol(rol: RolDeSesion) {
    const vista = await render(BasculaVariantes, {
      inputs: { ficha: FICHA },
      providers: proveedores({ leeMedidasDelPaquete: vi.fn().mockResolvedValue(fallo(creaError('desconocido', ''))) }),
    });
    vista.fixture.debugElement.injector.get(SesionActual).publica({ id: 'u', rol, nombreVisible: 'x', pais: 'ES' });
    vista.detectChanges();
    return vista;
  }

  /** El revisor tampoco: el servidor le da 403 en todo lo que mueve dinero. */
  it.each<RolDeSesion>(['USER', 'REVIEWER'])('%s ve la tabla de siempre, sin botón', async (rol) => {
    await comoRol(rol);
    expect(screen.queryByTestId('edita-bascula')).toBeNull();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('el administrador lo ve, abre el editor y al cancelar vuelve a la tabla', async () => {
    const vista = await comoRol('ADMIN');
    await userEvent.click(screen.getByTestId('edita-bascula'));
    const [bloque] = await vista.fixture.getDeferBlocks();
    await bloque!.render(DeferBlockState.Complete);
    expect(screen.getByTestId('editor-de-bascula')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Cancelar', { selector: 'button' }));
    expect(screen.queryByTestId('editor-de-bascula')).toBeNull();
    expect(screen.getByTestId('edita-bascula')).toBeInTheDocument();
  });
});

describe('PedidoMinimoEditable', () => {
  async function abre(respuesta: unknown = exito({ ...FICHA, moq: 3 })) {
    const guardaPedidoMinimo = vi.fn().mockResolvedValue(respuesta);
    const cambiada = vi.fn();
    await render(PedidoMinimoEditable, {
      inputs: { ficha: FICHA }, on: { cambiada }, providers: proveedores({ guardaPedidoMinimo }),
    });
    await userEvent.click(screen.getByTestId('pedido-minimo-editar'));
    const campo = screen.getByTestId('pedido-minimo-valor');
    await userEvent.clear(campo);
    return { campo, guardaPedidoMinimo, cambiada, guarda: () => screen.getByTestId('pedido-minimo-guardar') };
  }

  it('guarda el nuevo mínimo, avisando antes de que el precio puede cambiar', async () => {
    const { campo, guarda, guardaPedidoMinimo, cambiada } = await abre();
    expect(screen.getByText(/el precio puede bajar/)).toBeInTheDocument();
    await userEvent.type(campo, '3');
    await userEvent.click(guarda());
    expect(guardaPedidoMinimo).toHaveBeenCalledWith('p1', 3);
    expect(cambiada).toHaveBeenCalledWith(expect.objectContaining({ moq: 3 }));
  });

  it.each(['0', '-2', '1.5', '10001'])('%s no se puede guardar, tampoco con Intro', async (malo) => {
    const { campo, guarda, guardaPedidoMinimo } = await abre();
    await userEvent.type(campo, malo + '{Enter}');
    expect(guarda()).toBeDisabled();
    expect(guardaPedidoMinimo).not.toHaveBeenCalled();
  });

  it('si falla sigue abierto con lo escrito', async () => {
    const { campo, guarda, cambiada } = await abre(fallo(creaError('conflicto', 'No')));
    await userEvent.type(campo, '3');
    await userEvent.click(guarda());
    expect(cambiada).not.toHaveBeenCalled();
    expect(campo).toHaveValue(3);
  });
});
