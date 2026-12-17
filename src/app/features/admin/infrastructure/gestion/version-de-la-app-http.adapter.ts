import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/http/api.service';
import { Result, mapea } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { VersionDeLaApp } from '../../domain/gestion/model/version-de-la-app';
import { VersionDeLaAppPort } from '../../domain/gestion/port/version-de-la-app.port';
import { sinCuerpo } from './sin-cuerpo';

export interface VersionDeLaAppDto {
  platform: string;
  latestVersionCode: number;
  minVersionCode: number;
  storeUrl: string;
}

/**
 * Versión de la app móvil. La lectura es el endpoint PÚBLICO —el mismo que consulta la app—, así el
 * panel enseña exactamente lo que ve el móvil; escribir y avisar son de administración.
 */
@Injectable()
export class VersionDeLaAppHttpAdapter implements VersionDeLaAppPort {
  private readonly api = inject(ApiService);

  async consulta(plataforma: string): Promise<Result<VersionDeLaApp, AppError>> {
    const respuesta = await this.api.get<VersionDeLaAppDto>(
      `/app/version?platform=${encodeURIComponent(plataforma)}`,
    );
    return mapea(respuesta, (dto) => ({
      plataforma: dto.platform,
      ultima: Number(dto.latestVersionCode ?? 0),
      minima: Number(dto.minVersionCode ?? 0),
      enlace: dto.storeUrl ?? '',
    }));
  }

  guarda(version: VersionDeLaApp): Promise<Result<void, AppError>> {
    return sinCuerpo(
      this.api.put('/admin/app/version', {
        platform: version.plataforma,
        latestVersionCode: version.ultima,
        minVersionCode: version.minima,
        storeUrl: version.enlace,
      }),
    );
  }

  async anuncia(plataforma: string): Promise<Result<number, AppError>> {
    const respuesta = await this.api.post<{ notified?: number }>(
      `/admin/app/version/announce?platform=${encodeURIComponent(plataforma)}`,
    );
    return mapea(respuesta, (cuerpo) => Number(cuerpo?.notified ?? 0));
  }
}
