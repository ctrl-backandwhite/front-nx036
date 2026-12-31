import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada';

/**
 * Certificación (30-dic-2026, servidor 0.1.0-alpha.36): lo que cabe en 2 kg va en un paquete. Es el carrito del titular:
 * unas zapatillas de 700 g y dos relojes de 116 g, que salían en dos.
 *
 * <p><b>No escribe en la cesta ni crea pedidos</b>: solo se contesta la lectura de `/me/cart`; el peso y la cotización son
 * los de verdad.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=… CERT_PASS=… CERT_UP_LINEAS='<producto>:<variante>:<slug>:1,<producto>:<variante>:<slug>:2' \
 * npx playwright test --config e2e/playwright.config.ts pedido-en-un-paquete
 * </pre>
 */
const LINEAS = (process.env['CERT_UP_LINEAS'] ?? '')
  .split(',')
  .filter(Boolean)
  .map((l) => l.split(':'))
  .map(([productId, variantId, slug, quantity]) => ({
    productId,
    variantId,
    slug,
    title: slug,
    quantity: Number(quantity),
    moq: 1,
    unitPriceSource: 1,
    sourceCurrency: 'USD',
  }));
const CAPTURAS = `e2e/resultados/un-paquete/${BASE === 'https://nx036.com' ? 'pro' : 'pre'}`;

async function conLaCesta(page: Page): Promise<void> {
  await consienteCookies(page);
  await entra(page);
  await ponElIdioma(page, 'es');
  await page.route('**/api/me/cart**', (ruta) =>
    ruta.request().method() === 'GET'
      ? ruta.fulfill({ json: LINEAS })
      : ruta.fulfill({ status: 503, body: '' }),
  );
  mkdirSync(CAPTURAS, { recursive: true });
}

test.describe('pedido en un paquete', () => {
  test.describe.configure({ timeout: 240_000 });
  test.skip(LINEAS.length === 0, 'hace falta CERT_UP_LINEAS');

  test('el carrito dice el peso real, sin cuentas de cuánto falta', async ({ page }) => {
    await conLaCesta(page);
    await page.goto(`${BASE}/cart`);
    const bloque = page.getByTestId('peso-del-paquete');
    await expect(bloque.getByRole('status')).toContainText(/Tu pedido pesa 932 g/, {
      timeout: 60_000,
    });
    await expect(bloque.getByRole('progressbar')).toHaveJSProperty('value', 47);
    await expect(page.locator('body')).not.toContainText(/aún caben/i);
    await expect(page.locator('body')).not.toContainText(/(sale|salen|saldrá) en \d+ paquetes/i);
    await bloque.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${CAPTURAS}/carrito-${page.viewportSize()?.width}.png` });
  });

  test('el pago cotiza un solo paquete y el pedido cabe entero en una línea', async ({ page }) => {
    await conLaCesta(page);
    // La dirección predeterminada puede ser de otro país: manda la última cotización a España.
    let cotizacion: { options: { code: string }[] } | null = null;
    await page.route('**/api/shipping/quote', async (ruta) => {
      const respuesta = await ruta.fetch();
      const cuerpo = await respuesta.json().catch(() => null);
      if (ruta.request().postDataJSON()?.country === 'ES' && cuerpo?.supported) {
        cotizacion = cuerpo;
      }
      await ruta.fulfill({ response: respuesta });
    });
    await page.goto(`${BASE}/checkout`);
    await page
      .getByRole('radio', { name: /28001 · ES/ })
      .first()
      .check({ timeout: 60_000 });
    await expect.poll(() => cotizacion?.options.length, { timeout: 90_000 }).toBeGreaterThan(0);
    expect(cotizacion, 'al comprador no se le manda el número de paquetes').not.toHaveProperty('parcelCount');
    expect(cotizacion!.options.map((o) => o.code).filter((c) => c.includes('+'))).toEqual([]);
    await expect(page.getByTestId('desglose-en-espera')).toHaveCount(0, { timeout: 60_000 });
    await expect(page.locator('body')).not.toContainText(/(sale|salen|saldrá) en \d+ paquetes/i);
    await page.screenshot({
      path: `${CAPTURAS}/pago-${page.viewportSize()?.width}.png`,
      fullPage: true,
    });
  });
});
