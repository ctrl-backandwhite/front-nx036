/**
 * ¿Este importe ya escrito vale cero?
 *
 * <p>Los importes llegan formateados por el servidor («0,00 €», «$0.00», «¥0») y no todos traen su cifra
 * en céntimos. Aquí no se calcula ni se convierte nada: solo se mira si alguna cifra es distinta de cero,
 * que vale igual en cualquier moneda. Un texto sin cifras («—», «…») no es un importe.
 */
export function esImporteCero(importe: string | undefined): boolean {
  return /\d/.test(importe ?? '') && !/[1-9]/.test(importe ?? '');
}
