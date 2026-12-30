import { expect, test, type Page } from '@playwright/test';

import { cabecerasDeSesion } from '../util/sesion';
import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada';

/**
 * Certificación (30-dic-2026, web alpha.28 y servidor alpha.37): el comprador ve UNA compra aunque el pedido salga en
 * varios envíos, y el panel enseña una fila por envío.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=&lt;admin&gt; CERT_PASS=… npx playwright test --config e2e/playwright.config.ts una-sola-compra
 * </pre>
 *
 * <p>Solo lee: ni pedidos ni guías. El seguimiento con dos cajas se contesta con lo que devuelve el servidor en ese
 * caso (`BuyerTimelineTest` lo comprueba allí). Si el entorno no tiene ningún pedido dividido, las filas del panel se
 * prueban con una respuesta simulada sobre un pedido real.
 */
const CAPTURAS = `e2e/resultados/una-sola-compra/${BASE.includes('pre.') ? 'pre' : 'pro'}`;
const HABLA_DE_PAQUETES = /\d+ (paquetes|bultos|envíos)|paquete \d|en uno de ellos/i;
const PARCIAL = 'Ya ha llegado parte de tu pedido; el resto está en camino';

interface Fila {
  id: string;
  orderNumber: string;
  shipments?: { sequenceNo: number; weightGrams: number; planned: boolean; items: unknown[] }[];
}

async function lee<T>(page: Page, ruta: string): Promise<T> {
  const r = await page.request.get(`${BASE}${ruta}`, { headers: (await cabecerasDeSesion(page))! });
  expect(r.ok(), `${ruta}: ${r.status()}`).toBe(true);
  return (await r.json()) as T;
}

async function dentro(page: Page): Promise<void> {
  await consienteCookies(page);
  await entra(page);
  await ponElIdioma(page, 'es');
}

test.describe('una sola compra', () => {
  test.describe.configure({ timeout: 240_000 });

  test('el seguimiento es uno: llegada parcial sin hablar de paquetes', async ({ page }, info) => {
    await dentro(page);
    const id = '00000000-0000-4000-8000-000000000001';
    await page.route(`**/api/me/orders/${id}**`, (ruta) =>
      ruta.fulfill({
        json: ruta.request().url().includes('/tracking')
          ? {
              carrier: 'YUNEXPRESS',
              trackingNumber: 'YT-DE-LA-OTRA',
              phase: 'EN_TRANSITO',
              events: [
                {
                  status: 'SHIPPED',
                  phase: 'EN_TRANSITO',
                  description: 'En tránsito',
                  occurredAt: '2026-12-20T08:00:00Z',
                },
                {
                  status: 'SHIPPED',
                  phase: null,
                  description: PARCIAL,
                  occurredAt: '2026-12-28T08:00:00Z',
                },
              ],
              shipments: [],
            }
          : {
              id,
              orderNumber: 'NX-CERTIFICACION',
              status: 'SHIPPED',
              currency: 'EUR',
              totalFormatted: '61,20 €',
              placedAt: '2026-12-15T08:00:00Z',
              items: [],
            },
      }),
    );
    await page.goto(`${BASE}/orders/${id}`, { waitUntil: 'load' });
    const seguimiento = page.locator('nx-linea-de-tiempo-de-seguimiento');
    await expect(seguimiento).toContainText(PARCIAL, { timeout: 60_000 });
    await expect(seguimiento).toContainText('YT-DE-LA-OTRA');
    expect(await seguimiento.innerText()).not.toMatch(HABLA_DE_PAQUETES);
    await page.screenshot({
      path: `${CAPTURAS}/seguimiento-${info.project.name}.png`,
      fullPage: true,
    });
  });

  test('el panel: una fila por envío, un solo total y se encuentra por el número del envío', async ({
    page,
  }, info) => {
    await dentro(page);
    const { items } = await lee<{ items: Fila[] }>(
      page,
      '/api/admin/orders?page=0&size=100&status=PAID',
    );
    const real = items.find((p) => (p.shipments?.length ?? 0) > 1);
    info.annotations.push({
      type: 'pedido dividido',
      description: real?.orderNumber ?? 'simulado',
    });
    let elegido = real;
    if (!real) {
      const { items: todos } = await lee<{ items: Fila[] }>(
        page,
        '/api/admin/orders?page=0&size=25',
      );
      test.skip(todos.length === 0, 'este entorno no tiene pedidos');
      const envio = (n: number) => ({
        sequenceNo: n,
        productCode: 'THPHR',
        weightGrams: 700,
        planned: true,
        coincideConElCanal: true,
        items: [{ title: `Producto ${n}`, variantName: 'Rojo', quantity: n }],
      });
      elegido = { ...todos[0], shipments: [envio(1), envio(2)] };
      await page.route('**/api/admin/orders?**', async (ruta) => {
        const respuesta = await ruta.fetch();
        const cuerpo = await respuesta.json();
        cuerpo.items = [elegido];
        await ruta.fulfill({ response: respuesta, json: cuerpo });
      });
    } else {
      const encontrado = await lee<{ items: Fila[] }>(
        page,
        `/api/admin/orders?page=0&size=25&q=${real.orderNumber}-2`,
      );
      expect(encontrado.items.map((p) => p.id)).toEqual([real.id]);
    }
    const envios = elegido!.shipments!;
    await page.goto(`${BASE}/admin/orders`, { waitUntil: 'load' });
    if (real) {
      // En el móvil los filtros arrancan plegados.
      const buscador = page.getByPlaceholder(/número de orden/i);
      const filtros = page.getByRole('button', { name: /^filtros/i });
      await expect(filtros).toBeVisible({ timeout: 60_000 });
      if (!(await buscador.isVisible())) await filtros.click();
      await page.getByPlaceholder(/número de orden/i).fill(`${real.orderNumber}-2`);
    }
    const filas = page.getByTestId('fila-de-pedido').filter({ hasText: elegido!.orderNumber });
    await expect(filas).toHaveCount(envios.length, { timeout: 60_000 });
    for (const [i, envio] of envios.entries()) {
      await expect(filas.nth(i)).toContainText(`${elegido!.orderNumber}-${envio.sequenceNo}`);
      await expect(filas.nth(i)).toContainText(`${envio.weightGrams} g`);
      await expect(filas.nth(i).getByRole('checkbox')).toHaveCount(i === 0 ? 1 : 0);
      if (i > 0) {
        await expect(filas.nth(i)).toContainText('misma compra');
        await expect(filas.nth(i).getByRole('button')).toHaveCount(0);
      }
    }
    await page.screenshot({ path: `${CAPTURAS}/panel-${info.project.name}.png`, fullPage: true });

    if (real) {
      await page.goto(`${BASE}/admin/orders/${real.id}`, { waitUntil: 'load' });
      await expect(page.getByTestId('canal-bultos').getByRole('row')).toHaveCount(
        envios.length + 1,
        { timeout: 60_000 },
      );
      await expect(page.getByTestId('canal-motivo-de-division')).toBeVisible();
      await page.screenshot({ path: `${CAPTURAS}/ficha-${info.project.name}.png`, fullPage: true });
    }
  });
});
