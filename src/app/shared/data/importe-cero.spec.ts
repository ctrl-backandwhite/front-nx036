import { esImporteCero } from './importe-cero';

describe('esImporteCero', () => {
  it.each(['0,00 €', '$0.00', '¥0', '0 COP', 'R$ 0,00', '0,00 €'])('«%s» vale cero', (importe) => {
    expect(esImporteCero(importe)).toBe(true);
  });

  it.each(['5,14 €', '0,01 €', '$10.00', '¥100', '1.000,00 €'])('«%s» NO vale cero', (importe) => {
    expect(esImporteCero(importe)).toBe(false);
  });

  /** Sin cifra no hay importe: ni el hueco, ni la espera, ni «no se envía ahí» son un envío gratis. */
  it.each(['', '—', '…', 'No disponible', undefined])('«%s» no es un importe', (texto) => {
    expect(esImporteCero(texto)).toBe(false);
  });
});
