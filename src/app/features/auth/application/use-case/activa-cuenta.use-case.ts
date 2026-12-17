import { Service, inject } from '@angular/core';
import { Result } from '@shared/result/result';
import { AppError } from '@shared/error/app-error';
import { ALTA_DE_CUENTA_PORT } from '../../domain/port/autenticacion.port';

/**
 * Confirmar la cuenta con el código de 6 cifras que llega en el correo de alta, y volver a pedirlo.
 *
 * <p>Las dos acciones van juntas porque son la misma conversación: quien llega aquí o tiene el código,
 * o no le llegó. Separarlas en dos casos de uso obligaría a la pantalla a inyectar dos cosas para una
 * sola pregunta.
 *
 * <p>El REENVÍO responde igual exista o no la cuenta, y por eso no distingue el fallo: si contestara
 * distinto, sería una forma de averiguar qué direcciones están registradas.
 */
@Service()
export class ActivaCuenta {
  private readonly alta = inject(ALTA_DE_CUENTA_PORT);

  /** El código se limpia de espacios y guiones (se pega tal cual del correo) y el correo se normaliza. */
  ejecuta(email: string, codigo: string): Promise<Result<void, AppError>> {
    return this.alta.activa(email.trim().toLowerCase(), codigo.replace(/\D/g, ''));
  }

  /** TRANSICIÓN hasta el 19-dic-2026: enlaces viejos con el testigo largo, sin correo. Se borra ese día. */
  ejecutaConEnlace(testigo: string): Promise<Result<void, AppError>> {
    return this.alta.activaConEnlace(testigo);
  }

  reenviaElCorreo(email: string): Promise<Result<void, AppError>> {
    return this.alta.reenviaActivacion(email.trim());
  }
}
