import { describe, expect, it } from 'vitest';
import { esEnlaceHttps, fallosDeVersion } from './version-de-la-app';

describe('versión de la app', () => {
  const https = 'https://play.google.com/store/apps/details?id=com.nx036.app';

  it('acepta números enteros con mínima menor o igual que la última', () => {
    expect(fallosDeVersion(8, 0, https)).toEqual([]);
    expect(fallosDeVersion(8, 8, https)).toEqual([]);
  });

  it('rechaza negativos, decimales y vacíos', () => {
    expect(fallosDeVersion(-1, 0, https)).toEqual(['ultima-invalida']);
    expect(fallosDeVersion(8, 1.5, https)).toEqual(['minima-invalida']);
    expect(fallosDeVersion(null, null, https)).toEqual(['ultima-invalida', 'minima-invalida']);
  });

  it('rechaza una mínima mayor que la última', () => {
    expect(fallosDeVersion(5, 6, https)).toEqual(['minima-mayor']);
  });

  it('exige https', () => {
    expect(esEnlaceHttps('http://play.google.com')).toBe(false);
    expect(esEnlaceHttps('no es un enlace')).toBe(false);
    expect(fallosDeVersion(1, 0, 'http://x.com')).toEqual(['enlace-invalido']);
  });
});
