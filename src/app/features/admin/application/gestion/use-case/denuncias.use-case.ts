import { Injectable, inject } from '@angular/core';
import { Result } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { AccionSobreDenuncia, DenunciaDeResena } from '../../../domain/gestion/model/denuncias';
import { Pagina } from '../../../domain/gestion/model/pagina';
import { DENUNCIAS_PORT } from '../../../domain/gestion/port/denuncias.port';

@Injectable()
export class BuscaDenuncias {
  private readonly denuncias = inject(DENUNCIAS_PORT);

  ejecuta(
    estado: string | undefined,
    pagina: number,
    tamano: number,
  ): Promise<Result<Pagina<DenunciaDeResena>, AppError>> {
    return this.denuncias.busca(estado, pagina, tamano);
  }
}

/**
 * Resuelve una denuncia: oculta la reseña o la descarta.
 *
 * <p>La nota es opcional y se recorta: una nota de solo espacios no es una nota, y mandarla vacía al
 * servidor deja un registro de moderación sin explicación.
 */
@Injectable()
export class ResuelveDenuncia {
  private readonly denuncias = inject(DENUNCIAS_PORT);

  ejecuta(id: string, accion: AccionSobreDenuncia, nota?: string): Promise<Result<void, AppError>> {
    const limpia = nota?.trim();
    return this.denuncias.resuelve(id, accion, limpia ? limpia : undefined);
  }
}
