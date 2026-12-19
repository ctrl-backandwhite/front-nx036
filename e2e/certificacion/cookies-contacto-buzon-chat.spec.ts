import { expect, test } from '@playwright/test'

import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación de cuatro arreglos del 19-dic-2026 (peticiones del titular):
 *
 * <ol>
 *   <li>el aviso de cookies NO vuelve a salir al recargar si ya se decidió;
 *   <li>el contacto dice «Solemos responder lo antes posible»;
 *   <li>la bandeja de notificaciones va al ancho de la página;
 *   <li>el chat, cuando el asistente no puede contestar, no se contradice y ofrece el formulario.
 * </ol>
 *
 * <pre>
 * CERT_BASE=https://pre.nx036.com CERT_EMAIL=… CERT_PASS=… \
 * npx playwright test --config e2e/playwright.config.ts cookies-contacto-buzon-chat
 * </pre>
 *
 * <p>Solo lee. El chat se intercepta para no depender del saldo del proveedor del modelo.
 */

test.describe.configure({ timeout: 240_000 })

test('el HTML servido no trae el aviso de cookies dentro', async ({ request }) => {
  const html = await (await request.get(`${BASE}/`)).text()
  expect(html).not.toContain('Rechazar todas')
  expect(html).not.toContain('Aceptar todas')
})

test('con la decisión guardada, recargar no enseña el aviso ni un instante', async ({ page }) => {
  await consienteCookies(page)
  await ponElIdioma(page, 'es')
  const aviso = page.getByRole('button', { name: 'Aceptar todas' })
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    await page.goto(`${BASE}/`, { waitUntil: 'commit' })
    // Se mira en varios momentos de la carga: el fallo era una copia del aviso que se quedaba a la vista
    // desde el primer pintado hasta que la aplicación se estabilizaba.
    for (const espera of [300, 800, 2000, 5000]) {
      await page.waitForTimeout(espera)
      expect(await aviso.isVisible()).toBe(false)
    }
  }
})

test('sin decisión, el aviso sí aparece (y una sola vez)', async ({ page }) => {
  await ponElIdioma(page, 'es')
  await page.goto(`${BASE}/`, { waitUntil: 'load' })
  await expect(page.getByRole('button', { name: 'Aceptar todas' })).toHaveCount(1, { timeout: 30_000 })
  await page.getByRole('button', { name: 'Aceptar todas' }).click()
  await page.reload({ waitUntil: 'load' })
  await page.waitForTimeout(3000)
  await expect(page.getByRole('button', { name: 'Aceptar todas' })).toHaveCount(0)
})

test.describe('con sesión', () => {
  test.beforeEach(async ({ page }) => {
    await consienteCookies(page)
    await entra(page)
    await ponElIdioma(page, 'es')
  })

  test('el contacto promete «lo antes posible», sin plazo en horas', async ({ page }) => {
    await page.goto(`${BASE}/contact`, { waitUntil: 'load' })
    await expect(page.getByText('Solemos responder lo antes posible.')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText(/24\s*[–-]\s*48/)).toHaveCount(0)
  })

  test('la bandeja de notificaciones va al ancho de la página', async ({ page }, info) => {
    test.skip(info.project.name !== 'escritorio', 'el ancho se mide en escritorio')
    await page.setViewportSize({ width: 1820, height: 1000 })
    await page.goto(`${BASE}/notifications`, { waitUntil: 'load' })
    const buzon = page.locator('[data-testid="buzon"]')
    await expect(buzon).toBeVisible({ timeout: 30_000 })
    const ancho = (await buzon.boundingBox())!.width
    expect(ancho).toBeGreaterThan(1000)
    await page.screenshot({ path: 'e2e/resultados/cookies-contacto-buzon-chat/buzon.png' })
  })

  test('el chat sin respuesta no se contradice y ofrece el formulario de contacto', async ({ page }) => {
    await page.route('**/api/chat', (ruta) =>
      ruta.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ conversationId: 'cert', reply: null, products: [], degraded: true, reason: 'UNAVAILABLE' }),
      }),
    )
    await page.goto(`${BASE}/`, { waitUntil: 'load' })
    await page.getByRole('button', { name: 'Abrir el asistente' }).click({ timeout: 30_000 })
    await page.locator('#chat-campo').fill('Hola')
    await page.locator('#chat-campo').press('Enter')

    await expect(page.getByText(/formulario de contacto/)).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText(/Escríbenos y te atendemos/)).toHaveCount(0)
    const enlace = page.locator('a[href="/contact"]').filter({ hasText: 'Contáctanos' })
    await expect(enlace).toBeVisible()
    await page.screenshot({ path: 'e2e/resultados/cookies-contacto-buzon-chat/chat.png' })
  })
})
