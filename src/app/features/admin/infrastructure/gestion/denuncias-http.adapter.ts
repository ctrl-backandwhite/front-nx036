import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/http/api.service';
import { Result, mapea } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { AccionSobreDenuncia, DenunciaDeResena } from '../../domain/gestion/model/denuncias';
import { Pagina } from '../../domain/gestion/model/pagina';
import { DenunciasPort } from '../../domain/gestion/port/denuncias.port';
import { PaginaDto, aPagina } from './pagina.dto';
import { cifra } from './cifra';
import { sinCuerpo } from './sin-cuerpo';

/**
 * `ReportView` del backend (`GET /api/admin/reviews/reports`). Si un nombre de campo cambia, se cambia SOLO
 * aquí. El título del producto puede faltar; entonces se enseña su slug.
 */
interface DenunciaDto {
  id: string;
  reviewId?: string;
  productId?: string;
  productTitle?: string;
  productSlug?: string;
  reviewTitle?: string;
  reviewBody?: string;
  authorName?: string;
  reason?: string;
  comment?: string;
  reportCount?: number;
  status?: string;
  createdAt?: string;
}

function aDenuncia(dto: DenunciaDto): DenunciaDeResena {
  return {
    id: dto.id,
    idDeResena: dto.reviewId ?? '',
    idDeProducto: dto.productId ?? '',
    producto: dto.productTitle ?? dto.productSlug ?? '',
    textoDeLaResena: [dto.reviewTitle, dto.reviewBody].filter((t) => t && t.trim()).join(' — '),
    autorDeLaResena: dto.authorName ?? '',
    motivo: dto.reason ?? 'OTHER',
    comentario: dto.comment ?? '',
    numeroDeDenuncias: Math.max(1, cifra(dto.reportCount)),
    estado: dto.status ?? 'OPEN',
    creadaEl: dto.createdAt ?? '',
  };
}

/** Las denuncias de reseñas por los endpoints de ADMINISTRACIÓN. */
@Injectable()
export class DenunciasHttpAdapter implements DenunciasPort {
  private readonly api = inject(ApiService);

  async busca(
    estado: string | undefined,
    pagina: number,
    tamano: number,
  ): Promise<Result<Pagina<DenunciaDeResena>, AppError>> {
    // Sin estado no se manda el parámetro: el backend entiende OPEN, y un `status=` vacío no es un estado.
    const respuesta = await this.api.get<PaginaDto<DenunciaDto>>('/admin/reviews/reports', {
      ...(estado ? { status: estado } : {}),
      page: pagina,
      size: tamano,
    });
    return mapea(respuesta, (dto) => aPagina(dto, aDenuncia));
  }

  resuelve(id: string, accion: AccionSobreDenuncia, nota?: string): Promise<Result<void, AppError>> {
    return sinCuerpo(
      this.api.post(`/admin/reviews/reports/${id}/resolve`, {
        action: accion,
        ...(nota ? { note: nota } : {}),
      }),
    );
  }
}
