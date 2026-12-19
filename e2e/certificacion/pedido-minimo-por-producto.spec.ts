import { expect, test } from '@playwright/test'

import { BASE, aceptaCookies, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación: el pedido mínimo se cumple sumando variantes (web 0.1.0-alpha.6, servidor 0.1.0-alpha.7).
 *
 * <p>Caso del titular (19-dic-2026): el reloj tiene «Pedido mín. 2» y quería 1 dorado + 1 negro; la cesta convertía
 * cada línea en 2. Ahora se puede añadir 1, la ficha avisa de lo que falta, la cesta lo dice y el pago queda
 * bloqueado hasta completarlo.
 *
 * <pre>
 * CERT_BASE=https://pre.nx036.com CERT_EMAIL=… CERT_PASS=… \
 * npx playwright test --config e2e/playwright.config.ts pedido-minimo-por-producto
 * </pre>
 *
 * <p>Escribe en la cesta de la cuenta de certificación: hay que vaciarla después (DELETE /api/me/cart/{producto}).
 */

const FICHA = process.env['CERT_FICHA_MINIMO'] ?? '/catalog/reloj-de-hombre-de-acero-inoxidable-e5f8c530'
const CAPTURAS = 'e2e/resultados/pedido-minimo-por-producto'

test.describe('pedido mínimo repartido entre variantes', () => {
  test.describe.configure({ timeout: 300_000 })
  test.use({ viewport: { width: 1500, height: 1000 } })

  test('se añade 1 de un mínimo de 2, se avisa y el pago queda bloqueado', async ({ page }) => {
    await consienteCookies(page)
    await entra(page)
    await ponElIdioma(page, 'es')

    await page.goto(`${BASE}${FICHA}`, { waitUntil: 'load' })
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
    await aceptaCookies(page)
    // Al abrir, la ficha avisa del pedido mínimo con un diálogo: se cierra.
    await page.getByRole('button', { name: 'Aceptar' }).click({ timeout: 30_000 })

    // Propone el mínimo (2) pero deja bajar a 1.
    const selector = page.locator('nx-selector-cantidad')
    await expect(selector).toContainText('2', { timeout: 30_000 })
    await selector.locator('button').first().click()
    await expect(selector).toContainText('1')
    await page.getByRole('button', { name: 'Añadir al carrito' }).first().click()
    await expect(page.getByText(/El pedido mínimo es de 2 unidades\. Añade 1 más/).first()).toBeVisible({
      timeout: 20_000,
    })
    await page.screenshot({ path: `${CAPTURAS}/ficha.png` })

    await page.goto(`${BASE}/cart`, { waitUntil: 'load' })
    const aviso = page.getByTestId('cesta-minimo')
    await expect(aviso).toBeVisible({ timeout: 30_000 })
    await expect(aviso).toContainText('Añade 1 más')
    await page.screenshot({ path: `${CAPTURAS}/cesta.png`, fullPage: true })

    await page.goto(`${BASE}/checkout`, { waitUntil: 'load' })
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
    await expect(page.getByRole('button', { name: 'Pedido con obligación de pago' })).toBeDisabled({
      timeout: 30_000,
    })
    await expect(page.getByText(/Añade 1 más/).first()).toBeVisible()
    await page.screenshot({ path: `${CAPTURAS}/pago-bloqueado.png`, fullPage: true })
  })
})
