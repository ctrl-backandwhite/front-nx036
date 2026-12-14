import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exito, fallo } from '@shared/result/result';
import { creaError } from '@shared/error/app-error';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import { DENUNCIAS_PORT } from '../../../domain/gestion/port/denuncias.port';
import { DenunciaDeResena } from '../../../domain/gestion/model/denuncias';
import { Pagina, paginaVacia } from '../../../domain/gestion/model/pagina';
import { BuscaDenuncias, ResuelveDenuncia } from '../../../application/gestion/use-case/denuncias.use-case';
import { DenunciasDeResenasPage } from './denuncias-de-resenas.page';

const denuncia = (parcial: Partial<DenunciaDeResena> = {}): DenunciaDeResena => ({
  id: 'd1', idDeResena: 'r1', idDeProducto: 'p1', producto: 'Zapatillas rojas',
  textoDeLaResena: 'Compra aquí barato', autorDeLaResena: 'Ana', motivo: 'SPAM',
  comentario: 'es publicidad', numeroDeDenuncias: 3, estado: 'OPEN', creadaEl: '2026-12-14T10:00:00Z',
  ...parcial,
});

const pagina = (elementos: DenunciaDeResena[], paginas = 1, actual = 0): Pagina<DenunciaDeResena> => ({
  elementos, total: elementos.length, paginas, pagina: actual,
});

describe('DenunciasDeResenasPage', { timeout: 30_000 }, () => {
  const puerto = { busca: vi.fn(), resuelve: vi.fn() };
  const dialogo = { confirma: vi.fn(), alerta: vi.fn() };
  let usuario: ReturnType<typeof userEvent.setup>;

  const monta = () =>
    render(DenunciasDeResenasPage, {
      providers: [
        { provide: DENUNCIAS_PORT, useValue: puerto },
        { provide: DialogoStore, useValue: dialogo },
        BuscaDenuncias, ResuelveDenuncia,
      ],
    });

  beforeEach(() => {
    usuario = userEvent.setup({ delay: null });
    document.cookie = 'nx036-locale=es';
    vi.resetAllMocks();
    puerto.busca.mockResolvedValue(exito(paginaVacia()));
    puerto.resuelve.mockResolvedValue(exito(undefined));
    dialogo.confirma.mockResolvedValue(true);
    dialogo.alerta.mockResolvedValue(true);
  });

  it('pide por defecto las abiertas, en la primera página', async () => {
    await monta();
    await waitFor(() => expect(puerto.busca).toHaveBeenCalledWith('OPEN', 0, 20));
    expect(await screen.findByText('No hay denuncias en este estado.')).toBeInTheDocument();
  });

  it('enseña la reseña denunciada con su motivo y el número de avisos', async () => {
    puerto.busca.mockResolvedValue(exito(pagina([denuncia()])));
    await monta();

    expect(await screen.findByText(/Compra aquí barato/)).toBeInTheDocument();
    expect(screen.getByText('Spam')).toBeInTheDocument();
    expect(screen.getByText('3 denuncias')).toBeInTheDocument();
    expect(screen.getByText('Zapatillas rojas')).toBeInTheDocument();
  });

  it('cambiar el estado vuelve a la primera página y pide ese estado', async () => {
    puerto.busca.mockResolvedValue(exito(pagina([denuncia()], 3, 0)));
    await monta();
    await screen.findByText(/Compra aquí barato/);

    await usuario.selectOptions(screen.getByRole('combobox'), 'DISMISSED');

    await waitFor(() => expect(puerto.busca).toHaveBeenLastCalledWith('DISMISSED', 0, 20));
  });

  it('ocultar la reseña pide confirmación y resuelve con HIDE_REVIEW', async () => {
    puerto.busca.mockResolvedValue(exito(pagina([denuncia()])));
    await monta();

    await usuario.click(await screen.findByRole('button', { name: /Ocultar reseña/ }));

    await waitFor(() => expect(puerto.resuelve).toHaveBeenCalledWith('d1', 'HIDE_REVIEW', undefined));
    expect(dialogo.confirma).toHaveBeenCalled();
  });

  it('si no se confirma, no se oculta nada', async () => {
    dialogo.confirma.mockResolvedValue(false);
    puerto.busca.mockResolvedValue(exito(pagina([denuncia()])));
    await monta();

    await usuario.click(await screen.findByRole('button', { name: /Ocultar reseña/ }));

    expect(puerto.resuelve).not.toHaveBeenCalled();
  });

  it('descartar no pide confirmación', async () => {
    puerto.busca.mockResolvedValue(exito(pagina([denuncia()])));
    await monta();

    await usuario.click(await screen.findByRole('button', { name: /Descartar denuncia/ }));

    await waitFor(() => expect(puerto.resuelve).toHaveBeenCalledWith('d1', 'DISMISS', undefined));
    expect(dialogo.confirma).not.toHaveBeenCalled();
  });

  it('un rechazo del backend se enseña', async () => {
    puerto.busca.mockResolvedValue(exito(pagina([denuncia()])));
    puerto.resuelve.mockResolvedValue(fallo(creaError('peticion-invalida', 'Ya estaba resuelta')));
    await monta();

    await usuario.click(await screen.findByRole('button', { name: /Descartar denuncia/ }));

    await waitFor(() => expect(dialogo.alerta).toHaveBeenCalledWith('Ya estaba resuelta', undefined, 'error'));
  });

  it('las ya resueltas no ofrecen botones', async () => {
    puerto.busca.mockResolvedValue(exito(pagina([denuncia({ estado: 'DISMISSED' })])));
    await monta();

    await screen.findByText(/Compra aquí barato/);
    expect(screen.queryByRole('button', { name: /Ocultar reseña/ })).toBeNull();
  });
});
