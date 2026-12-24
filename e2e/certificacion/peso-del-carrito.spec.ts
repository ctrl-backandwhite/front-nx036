import { mkdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

import { cabecerasDeSesion } from '../util/sesion'
import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación (24-dic-2026, web alpha.19 y backend alpha.20): el carrito dice cuánto pesa el paquete y qué cabe.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=… CERT_PASS=… CERT_CARRITO=<id de producto>:<slug> \
 *   npx playwright test --config e2e/playwright.config.ts peso-del-carrito
 * </pre>
 *
 * <p>Usa la cesta de la cuenta y la deja como estaba. No paga nada.
 */
const CAPTURAS = `e2e/resultados/peso/${BASE === 'https://nx036.com' ? 'pro' : 'pre'}`
const [PRODUCTO, SLUG, VARIANTE] = (process.env['CERT_CARRITO'] ?? '').split(':')

interface Linea {
  productId: string
  variantId?: string
  quantity: number
}

test.describe.configure({ timeout: 240_000 })

let antes: Linea[] = []

async function cesta(page: Page, metodo: 'get' | 'delete' | 'post', datos?: unknown): Promise<Linea[]> {
  const ruta = metodo === 'post' ? '/api/me/cart/merge' : '/api/me/cart'
  const r = await page.request[metodo](BASE + ruta, { headers: (await cabecerasDeSesion(page)) ?? {}, data: datos })
  expect(r.ok(), `${metodo} ${ruta}: ${r.status()}`).toBe(true)
  return (await r.json()) as Linea[]
}

test.beforeEach(async ({ page }) => {
  await consienteCookies(page)
  await entra(page)
  antes = await cesta(page, 'get')
  await cesta(page, 'delete')
  await cesta(page, 'post', [
    { productId: PRODUCTO, variantId: VARIANTE || undefined, slug: SLUG, title: SLUG, quantity: 1, unitPriceSource: 1, sourceCurrency: 'USD' },
  ])
})

test.afterEach(async ({ page }) => {
  await cesta(page, 'delete')
  if (antes.length > 0) {
    await cesta(page, 'post', antes)
  }
})

async function sinDesbordar(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
}

const bloque = (page: Page) => page.getByTestId('peso-del-paquete')
const captura = async (page: Page, nombre: string) => {
  mkdirSync(CAPTURAS, { recursive: true })
  await page.screenshot({ path: `${CAPTURAS}/${nombre}-${page.viewportSize()?.width}.png` })
}

test('la página del carrito dice peso, sitio y envío, y se añade una sugerencia', async ({ page }) => {
  await ponElIdioma(page, 'es')
  await page.goto(`${BASE}/cart`)
  await expect(bloque(page)).toBeVisible({ timeout: 60_000 })
  await expect(bloque(page).getByRole('status')).toContainText(/Tu paquete pesa [\d.]+ g/)
  await expect(bloque(page)).toContainText(/(Envío gratis\.|envío [\d,.]+)/)
  await expect(bloque(page)).toContainText(/Aún caben [\d.]+ g de 2\.000 g/)
  await bloque(page).scrollIntoViewIfNeeded()
  await sinDesbordar(page)
  await captura(page, 'pagina')

  const cabe = bloque(page).getByTestId('producto-que-cabe').first()
  await expect(cabe).toBeVisible()
  const peso = await bloque(page).getByRole('status').innerText()
  const directo = bloque(page).getByRole('button', { name: /^Añadir al carrito/ }).first()
  if (await directo.count()) {
    await directo.click()
    await expect(bloque(page).getByRole('status')).not.toHaveText(peso, { timeout: 30_000 })
    expect((await cesta(page, 'get')).length).toBe(2)
  }
  const elegir = bloque(page).getByRole('button', { name: /^Elegir opciones/ }).first()
  if (await elegir.count()) {
    await elegir.click()
    await expect(page.locator('nx-vista-rapida [role="dialog"]')).toBeVisible({ timeout: 20_000 })
    await captura(page, 'ficha')
    await page.locator('nx-vista-rapida [role="dialog"] button').first().click()
    await expect(page.locator('nx-vista-rapida [role="dialog"]')).toHaveCount(0)
  }
})

test('el carrito lateral lo enseña también, y sin sitio de más en el móvil', async ({ page }) => {
  await ponElIdioma(page, 'es')
  await page.goto(`${BASE}/catalog`)
  await page.locator('#nx-cart-icon button').first().click()
  const cajon = page.locator('nx-cajon-del-carrito')
  await expect(cajon.getByTestId('peso-del-paquete')).toBeVisible({ timeout: 60_000 })
  await cajon.getByTestId('peso-del-paquete').scrollIntoViewIfNeeded()
  await sinDesbordar(page)
  await captura(page, 'cajon')
})

for (const [idioma, texto] of [['de', /Dein Paket wiegt [\d.]+ g/], ['zh', /您的包裹重 [\d,]+ g/]] as const) {
  test(`en ${idioma} sale en su idioma y en tema oscuro se lee`, async ({ page }) => {
    await ponElIdioma(page, idioma)
    await page.goto(`${BASE}/cart`)
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'nexadrop-dark'))
    await expect(bloque(page).getByRole('status')).toContainText(texto, { timeout: 60_000 })
    expect(await bloque(page).innerText()).not.toContain('cart.parcel')
    await bloque(page).scrollIntoViewIfNeeded()
    await captura(page, `idioma-${idioma}`)
  })
}

test('si el servicio de sugerencias falla, el carrito sigue entero', async ({ page }) => {
  await page.route('**/api/catalog/cart-suggestions', (ruta) => ruta.fulfill({ status: 503, body: '{}' }))
  await page.goto(`${BASE}/cart`)
  await expect(page.locator('nx-resumen-del-carrito')).toBeVisible({ timeout: 60_000 })
  await page.waitForTimeout(3_000)
  await expect(bloque(page)).toHaveCount(0)
})
