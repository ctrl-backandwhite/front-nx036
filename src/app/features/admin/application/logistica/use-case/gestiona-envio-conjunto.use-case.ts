import { Injectable, inject } from '@angular/core';
import { Result, exito } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { EnviosConjuntos, SIN_ENVIOS_CONJUNTOS } from '../../../domain/logistica/model/envio-conjunto';
import { ENVIO_CONJUNTO_PORT } from '../../../domain/logistica/port/envio-conjunto.port';

/** Qué se puede juntar, qué está ya junto y qué pedido saldrá en más de un paquete. */
@Injectable()
export class ConsultaEnviosConjuntos {
  private readonly envios = inject(ENVIO_CONJUNTO_PORT);

  /** Admite pedidos repetidos: la cola trae una fila por compra. */
  async ejecuta(pedidos: readonly string[]): Promise<Result<EnviosConjuntos, AppError>> {
    const unicos = [...new Set(pedidos)];
    return unicos.length ? this.envios.de(unicos) : exito(SIN_ENVIOS_CONJUNTOS);
  }
}

@Injectable()
export class JuntaPedidos {
  private readonly envios = inject(ENVIO_CONJUNTO_PORT);

  ejecuta(pedidos: readonly string[]): Promise<Result<void, AppError>> {
    return this.envios.junta(pedidos);
  }
}

@Injectable()
export class SeparaPedidos {
  private readonly envios = inject(ENVIO_CONJUNTO_PORT);

  ejecuta(pedidos: readonly string[]): Promise<Result<void, AppError>> {
    return this.envios.separa(pedidos);
  }
}
