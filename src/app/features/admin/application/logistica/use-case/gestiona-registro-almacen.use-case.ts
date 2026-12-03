import { Injectable, inject } from '@angular/core';
import { Result, fallo } from '@shared/result/result';
import { AppError, creaError } from '@shared/error/app-error';
import {
  PaginaDeRegistros,
  RegistroDeAlmacen,
  motivoValido,
} from '../../../domain/logistica/model/registro-almacen';
import {
  FiltroDeRegistros,
  REGISTRO_ALMACEN_PORT,
} from '../../../domain/logistica/port/registro-almacen.port';

/** La bandeja «Pendientes de enviar al almacén», paginada en servidor. */
@Injectable()
export class ConsultaRegistrosDeAlmacen {
  private readonly puerto = inject(REGISTRO_ALMACEN_PORT);

  bandeja(filtro: FiltroDeRegistros): Promise<Result<PaginaDeRegistros, AppError>> {
    return this.puerto.bandeja(filtro);
  }
}

/** Envía el registro al almacén. Solo ocurre cuando el administrador lo pide: nada se envía solo. */
@Injectable()
export class EnviaRegistroDeAlmacen {
  private readonly puerto = inject(REGISTRO_ALMACEN_PORT);

  ejecuta(pedidoId: string): Promise<Result<RegistroDeAlmacen, AppError>> {
    return this.puerto.envia(pedidoId);
  }
}

/** Cancela un registro. El motivo es obligatorio (3–200 caracteres): se valida antes de llamar. */
@Injectable()
export class CancelaRegistroDeAlmacen {
  private readonly puerto = inject(REGISTRO_ALMACEN_PORT);

  async ejecuta(pedidoId: string, motivo: string): Promise<Result<RegistroDeAlmacen, AppError>> {
    if (!motivoValido(motivo)) {
      return fallo(creaError('peticion-invalida', ''));
    }
    return this.puerto.cancela(pedidoId, motivo.trim());
  }
}

/** Devuelve un registro cancelado a la detección: vuelve a salir como pendiente. */
@Injectable()
export class RedetectaRegistroDeAlmacen {
  private readonly puerto = inject(REGISTRO_ALMACEN_PORT);

  ejecuta(pedidoId: string): Promise<Result<void, AppError>> {
    return this.puerto.redetecta(pedidoId);
  }
}
