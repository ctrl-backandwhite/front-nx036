import { InjectionToken } from '@angular/core';
import { Result } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { AccionSobreDenuncia, DenunciaDeResena } from '../model/denuncias';
import { Pagina } from '../model/pagina';

/** La bandeja de denuncias de reseñas vista por quien modera. Paginada y filtrada en el servidor. */
export interface DenunciasPort {
  busca(
    estado: string | undefined,
    pagina: number,
    tamano: number,
  ): Promise<Result<Pagina<DenunciaDeResena>, AppError>>;
  resuelve(id: string, accion: AccionSobreDenuncia, nota?: string): Promise<Result<void, AppError>>;
}

export const DENUNCIAS_PORT = new InjectionToken<DenunciasPort>('DenunciasPort');
