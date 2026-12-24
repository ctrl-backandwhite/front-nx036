import { expect, test } from '@playwright/test'

import { cabecerasDeSesion } from '../util/sesion'
import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Quien compra cancela un pedido PAGADO y se le devuelve el dinero al mismo método.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=… CERT_PASS=… CERT_PEDIDO=<id de un pedido pagado de esa cuenta> \
 *   npx playwright test --config e2e/playwright.config.ts cancelar-pedido
 * </pre>
 *
 * <p>El pedido sale de `pago-tarjeta.spec.ts`, que lo escribe como «PEDIDO 4242 <id>». Solo contra el sandbox.
 */
const PEDIDO = process.env['CERT_PEDIDO'] ?? ''

test.describe.configure({ timeout: 180_000 })

test('un pedido pagado se cancela y queda reembolsado', async ({ page }) => {
  test.skip(!PEDIDO, 'falta CERT_PEDIDO')
  await consienteCookies(page)
  await entra(page)
  await ponElIdioma(page, 'es')
  const lee = async () => {
    const r = await page.request.get(`${BASE}/api/me/orders/${PEDIDO}`, { headers: (await cabecerasDeSesion(page)) ?? {} })
    expect(r.ok(), `el pedido respondió ${r.status()}`).toBe(true)
    return (await r.json()) as { status: string; cancellable: boolean }
  }
  const antes = await lee()
  expect(antes).toMatchObject({ status: 'PAID', cancellable: true })

  await page.goto(`${BASE}/orders/${PEDIDO}`)
  await page.getByRole('button', { name: /cancelar pedido/i }).first().click()
  const dialogo = page.getByRole('dialog').or(page.getByRole('alertdialog')).last()
  await expect(dialogo).toBeVisible()
  const cancelado = page.waitForResponse((r) => r.url().includes(`/orders/${PEDIDO}/cancel`))
  await dialogo.getByRole('button').last().click()
  expect((await cancelado).status()).toBe(200)

  await expect.poll(async () => (await lee()).status, { timeout: 60_000 }).toMatch(/CANCELLED|REFUNDED/)
  // El aviso de éxito hay que aceptarlo: la ficha se vuelve a leer al cerrarlo.
  await expect(dialogo).toContainText(/reembols|devol/i)
  await dialogo.getByRole('button').last().click()
  await expect(page.getByText(/reembolsad|cancelad/i).first()).toBeVisible()
  await expect(page.getByRole('button', { name: /cancelar pedido/i })).toHaveCount(0)
  console.log(`ESTADO ${(await lee()).status}`)
})
