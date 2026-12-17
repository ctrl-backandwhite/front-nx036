import { Injectable, inject } from '@angular/core';
import { Result, fallo } from '@shared/result/result';
import { AppError, creaError } from '@shared/error/app-error';
import { VersionDeLaApp, fallosDeVersion } from '../../../domain/gestion/model/version-de-la-app';
import { VERSION_DE_LA_APP_PORT } from '../../../domain/gestion/port/version-de-la-app.port';

@Injectable()
export class ConsultaLaVersionDeLaApp {
  private readonly puerto = inject(VERSION_DE_LA_APP_PORT);

  ejecuta(plataforma: string): Promise<Result<VersionDeLaApp, AppError>> {
    return this.puerto.consulta(plataforma);
  }
}

@Injectable()
export class GuardaLaVersionDeLaApp {
  private readonly puerto = inject(VERSION_DE_LA_APP_PORT);

  /** No llama al backend con datos que el dominio ya sabe inválidos: ahorra el viaje y el 400. */
  ejecuta(version: VersionDeLaApp): Promise<Result<void, AppError>> {
    if (fallosDeVersion(version.ultima, version.minima, version.enlace).length > 0) {
      return Promise.resolve(fallo(creaError('peticion-invalida')));
    }
    return this.puerto.guarda({ ...version, enlace: version.enlace.trim() });
  }
}

@Injectable()
export class AvisaDeLaVersionDeLaApp {
  private readonly puerto = inject(VERSION_DE_LA_APP_PORT);

  ejecuta(plataforma: string): Promise<Result<number, AppError>> {
    return this.puerto.anuncia(plataforma);
  }
}
