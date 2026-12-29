import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import { creaError } from '@shared/error/app-error';
import { exito, fallo } from '@shared/result/result';
import { EnviosConjuntos, GrupoDeEnvio } from '../../../domain/logistica/model/envio-conjunto';
import {
  JuntaPedidos,
  SeparaPedidos,
} from '../../../application/logistica/use-case/gestiona-envio-conjunto.use-case';
import { EnvioConjunto } from './envio-conjunto';

const grupo = (parcial: Partial<GrupoDeEnvio> = {}): GrupoDeEnvio => ({
  pedidos: [
    { pedidoId: 'o1', numero: 'NX-1041' },
    { pedidoId: 'o2', numero: 'NX-1047' },
  ],
  estado: 'PROPOSED',
  pesoEnGramos: 1630,
  valorDeclarado: '92,40 €',
  costePorSeparado: '24,10 €',
  costeJuntos: '17,80 €',
  ahorro: '6,30 €',
  ...parcial,
});

async function monta(envios: Partial<EnviosConjuntos>, opciones: { falla?: boolean; confirma?: boolean } = {}) {
  const respuesta = async () =>
    opciones.falla ? fallo(creaError('conflicto', 'Ya no caben juntos')) : exito(undefined);
  const junta = vi.fn(respuesta);
  const separa = vi.fn(respuesta);
  const confirma = vi.fn(async () => opciones.confirma ?? true);
  const avisos = { exito: vi.fn(), error: vi.fn() };
  const cambia = vi.fn();
  await render(EnvioConjunto, {
    inputs: { envios: { activo: true, grupos: [], partidos: [], ...envios } },
    on: { cambia },
    providers: [
      { provide: JuntaPedidos, useValue: { ejecuta: junta } },
      { provide: SeparaPedidos, useValue: { ejecuta: separa } },
      { provide: DialogoStore, useValue: { confirma } },
      { provide: AvisosStore, useValue: avisos },
    ],
  });
  return { junta, separa, confirma, avisos, cambia };
}

describe('EnvioConjunto', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  it('enseña la propuesta con lo que se ahorra y el plazo', async () => {
    const enUnDia = new Date(Date.now() + 30.5 * 3_600_000).toISOString();
    await monta({ grupos: [grupo({ limite: enUnDia })] });
    const tarjeta = screen.getByTestId('envio-conjunto').textContent ?? '';
    expect(tarjeta).toContain('NX-1041 + NX-1047');
    expect(tarjeta).toMatch(/1[.,]63 kg/);
    expect(tarjeta).toContain('92,40 €');
    expect(tarjeta).toContain('6,30 €');
    expect(tarjeta).toContain('31 h');
  });

  it('juntar manda los dos pedidos y pide recargar', async () => {
    const m = await monta({ grupos: [grupo()] });
    await userEvent.click(screen.getAllByRole('button')[0]);
    expect(m.junta).toHaveBeenCalledWith(['o1', 'o2']);
    expect(m.avisos.exito).toHaveBeenCalled();
    expect(m.cambia).toHaveBeenCalledTimes(1);
  });

  it('si la propuesta caducó dice por qué y también recarga', async () => {
    const m = await monta({ grupos: [grupo()] }, { falla: true });
    await userEvent.click(screen.getAllByRole('button')[0]);
    expect(m.avisos.error).toHaveBeenCalledWith('Ya no caben juntos');
    expect(m.cambia).toHaveBeenCalledTimes(1);
  });

  it('separar se confirma antes', async () => {
    const no = await monta({ grupos: [grupo()] }, { confirma: false });
    await userEvent.click(screen.getAllByRole('button')[1]);
    expect(no.confirma).toHaveBeenCalled();
    expect(no.separa).not.toHaveBeenCalled();
  });

  it('una unión sin guía solo se puede deshacer', async () => {
    const m = await monta({ grupos: [grupo({ estado: 'JOINED' })] });
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button'));
    expect(m.separa).toHaveBeenCalledWith(['o1', 'o2']);
  });

  it('con la guía emitida, o con el interruptor apagado, no hay botones', async () => {
    await monta({ grupos: [grupo({ estado: 'ISSUED' })] });
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('apagado enseña lo ya juntado sin dejar tocarlo', async () => {
    await monta({ activo: false, grupos: [grupo({ estado: 'JOINED' })] });
    expect(screen.getByTestId('envio-conjunto')).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('avisa del pedido que sale en más de un paquete, con el motivo', async () => {
    await monta({ activo: false, partidos: [{ pedidoId: 'o3', numero: 'NX-9', motivo: 'WEIGHT' }] });
    const aviso = screen.getByTestId('pedido-partido').textContent ?? '';
    expect(aviso).toContain('NX-9');
    expect(aviso).not.toContain('admin.joint');
  });
});
