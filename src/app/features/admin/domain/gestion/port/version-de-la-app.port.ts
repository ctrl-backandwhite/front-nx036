import { InjectionToken } from '@angular/core';
import { Result } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { VersionDeLaApp } from '../model/version-de-la-app';

/** Lo que guarda el backend sobre la versión de la app, y el aviso a quien se ha quedado atrás. */
export interface VersionDeLaAppPort {
  consulta(plataforma: string): Promise<Result<VersionDeLaApp, AppError>>;
  guarda(version: VersionDeLaApp): Promise<Result<void, AppError>>;
  /** Manda el aviso a quien tenga una versión anterior; devuelve a cuántas personas se avisó. */
  anuncia(plataforma: string): Promise<Result<number, AppError>>;
}

export const VERSION_DE_LA_APP_PORT = new InjectionToken<VersionDeLaAppPort>('VersionDeLaAppPort');
