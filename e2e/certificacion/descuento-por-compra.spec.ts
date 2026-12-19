import { expect, test } from '@playwright/test'

import { BASE, aceptaCookies, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación: lo que sobra de la subvención del arancel vuelve al comprador como «Descuento por tu compra»
 * (backend 0.1.0-alpha.6, web 0.1.0-alpha.5, 19-dic-2026).
 *
 * <p>El subsidio de arancel va dentro del precio de CADA unidad y la aduana cobra 5 € por partida y bulto: con 3
 * unidades iguales sobran dos tercios, que se restan antes del IVA. El servidor lo calcula; la web lo pinta en su
 * propia línea, en el resumen del checkout y en la ficha del pedido.
 *
 * <pre>
 * CERT_BASE=https://pre.nx036.com CERT_EMAIL=… CERT_PASS=… \
 * CERT_DC_PRODUCTO=… CERT_DC_VARIANTE=… CERT_DC_PEDIDO=… \
 * npx playwright test --config e2e/playwright.config.ts descuento-por-compra
 * </pre>
 *
 * <p><b>No escribe en la cesta</b>: la lectura de `/me/cart` se contesta con la línea de la prueba y sus escrituras
 * se rechazan. El pedido de `CERT_DC_PEDIDO` es uno pendiente de la cuenta de certificación.
 */

const PRODUCTO = process.env['CERT_DC_PRODUCTO'] ?? '41671be4-95f1-4458-ada1-d8650a69eb16'
const VARIANTE = process.env['CERT_DC_VARIANTE'] ?? 'db9f0038-2a07-4f35-818a-80091ea40bdd'
const PEDIDO = process.env['CERT_DC_PEDIDO'] ?? ''
const CAPTURAS = 'e2e/resultados/descuento-por-compra'

test.describe('descuento por tu compra', () => {
  test.describe.configure({ timeout: 240_000 })
  test.use({ viewport: { width: 1400, height: 1000 } })

  test('el resumen del checkout lo enseña en su línea con 3 unidades', async ({ page }) => {
    await consienteCookies(page)
    await entra(page)
    await ponElIdioma(page, 'es')
    await page.route('**/api/me/cart**', async (ruta) => {
      if (ruta.request().method() !== 'GET') {
        return ruta.fulfill({ status: 503, body: '' })
      }
      return ruta.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            productId: PRODUCTO,
            variantId: VARIANTE,
            quantity: 3,
            title: 'Producto de certificación',
            slug: 'certificacion',
            moq: 1,
          },
        ]),
      })
    })
    await page.goto(`${BASE}/checkout`, { waitUntil: 'load' })
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
    await aceptaCookies(page)

    const linea = page.getByTestId('desglose-descuento-compra')
    await expect(linea).toBeVisible({ timeout: 60_000 })
    await expect(linea).toContainText('Descuento por tu compra')
    await expect(linea).toContainText('−')
    await page.screenshot({ path: `${CAPTURAS}/checkout-3-unidades.png`, fullPage: true })
  })

  // Solo en español: con sesión iniciada manda el idioma de la CUENTA, no la cookie. Los 8 textos los fijan las
  // pruebas del diccionario.
  test('la ficha del pedido lo enseña aparte del descuento de referido', async ({ page }) => {
    test.skip(!PEDIDO, 'falta CERT_DC_PEDIDO')
    await consienteCookies(page)
    await entra(page)
    for (const [idioma, rotulo] of [['es', 'Descuento por tu compra']]) {
      await ponElIdioma(page, idioma)
      await page.goto(`${BASE}/orders/${PEDIDO}`, { waitUntil: 'load' })
      await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
      const fila = page.getByTestId('pedido-descuento-compra')
      await expect(fila).toBeVisible({ timeout: 60_000 })
      await expect(fila).toContainText(rotulo)
      // El envío nunca sale negativo (el arancel que se enseña es el cobrado).
      await expect(page.getByTestId('pedido-envio')).not.toContainText('−')
      await page.screenshot({ path: `${CAPTURAS}/pedido-${idioma}.png`, fullPage: true })
    }
  })
})
