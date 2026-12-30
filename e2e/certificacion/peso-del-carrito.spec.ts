import { mkdirSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'

import { cabecerasDeSesion } from '../util/sesion'
import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación (24-dic-2026; desde el 30-dic, web alpha.29): el carrito dice arriba cuánto pesa el pedido, y debajo de
 * los productos qué se puede añadir. Ni cuánto falta para llenar un paquete ni en cuántos sale.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=… CERT_PASS=… CERT_CARRITO=<id de producto>:<slug>[:<variante>] CERT_DIRECTO=<id>:<slug> \
 *   npx playwright test --config e2e/playwright.config.ts peso-del-carrito
 * </pre>
 *
 * <p>Usa la cesta de la cuenta y la deja como estaba. No paga nada.
 */
const CAPTURAS = `e2e/resultados/peso/${BASE === 'https://nx036.com' ? 'pro' : 'pre'}`
const PARA_PASAR_DE_2KG = Number(process.env['CERT_MUCHAS'] ?? 8)
const [DIRECTO, SLUG_DIRECTO] = (process.env['CERT_DIRECTO'] ?? '').split(':')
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
const sugerencias = (page: Page) => page.getByTestId('sugerencias-del-carrito')

async function arriba(zona: Locator): Promise<number> {
  const caja = await zona.boundingBox()
  expect(caja, 'tiene que verse').not.toBeNull()
  return caja!.y
}
const captura = async (page: Page, nombre: string) => {
  mkdirSync(CAPTURAS, { recursive: true })
  await page.screenshot({ path: `${CAPTURAS}/${nombre}-${page.viewportSize()?.width}.png` })
}

test('la página del carrito dice arriba el peso y el envío, y una sugerencia con tallas abre su ficha', async ({ page }) => {
  await ponElIdioma(page, 'es')
  await page.goto(`${BASE}/cart`)
  await expect(bloque(page)).toBeVisible({ timeout: 60_000 })
  await expect(bloque(page).getByRole('status')).toContainText(/Tu pedido (pesa|cuenta como) [\d.]+ g/)
  await expect(bloque(page)).toContainText(/(Envío gratis\.|envío [\d,.]+)/)
  await expect(page.locator('body')).not.toContainText(/aún caben|añade hasta|en \d+ paquetes/i)
  expect(await arriba(bloque(page)), 'encima de los productos').toBeLessThan(await arriba(page.locator('nx-tabla-del-carrito')))
  expect(await arriba(sugerencias(page)), 'debajo de los productos').toBeGreaterThan(await arriba(page.locator('nx-tabla-del-carrito')))
  const gramos = Number((await bloque(page).getByRole('status').innerText()).match(/([\d.]+) g/)![1].replace('.', ''))
  await expect(bloque(page).getByRole('progressbar')).toHaveJSProperty('value', Math.min(100, Math.round(gramos / 20)))
  await sinDesbordar(page)
  await captura(page, 'pagina')

  const cabe = sugerencias(page).getByTestId('producto-que-cabe').first()
  await expect(cabe).toBeVisible()
  const elegir = sugerencias(page).getByRole('button', { name: /^Elegir opciones/ }).first()
  if (await elegir.count()) {
    await elegir.click()
    await expect(page.locator('nx-vista-rapida [role="dialog"]')).toBeVisible({ timeout: 20_000 })
    await captura(page, 'ficha')
    await page.locator('nx-vista-rapida [role="dialog"] button').first().click()
    await expect(page.locator('nx-vista-rapida [role="dialog"]')).toHaveCount(0)
  }
})

test('una sugerencia sin tallas se añade de un toque y el paquete se vuelve a pesar', async ({ page }) => {
  test.skip(!DIRECTO, 'hace falta CERT_DIRECTO=<id>:<slug> de un producto de una sola variante')
  await ponElIdioma(page, 'es')
  // Casi todas las sugerencias reales tienen tallas: se pone una que no en la primera respuesta, y se añade de verdad.
  let cambiada = false
  await page.route('**/api/catalog/cart-suggestions', async (ruta) => {
    const respuesta = await ruta.fetch()
    const cuerpo = await respuesta.json()
    if (!cambiada && cuerpo.items?.length) {
      cambiada = true
      cuerpo.items[0] = { ...cuerpo.items[0], id: DIRECTO, slug: SLUG_DIRECTO, hasVariants: false }
    }
    await ruta.fulfill({ response: respuesta, json: cuerpo })
  })
  await page.goto(`${BASE}/cart`)
  await expect(sugerencias(page).getByTestId('producto-que-cabe').first()).toBeVisible({ timeout: 60_000 })
  const peso = await bloque(page).getByRole('status').innerText()
  await sugerencias(page).getByRole('button', { name: /^Añadir al carrito/ }).first().click()
  await expect(bloque(page).getByRole('status')).not.toHaveText(peso, { timeout: 30_000 })
  await expect.poll(async () => (await cesta(page, 'get')).map((l) => l.productId)).toContain(DIRECTO)
  await captura(page, 'anadido')
})

test('el carrito lateral lo enseña también', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, 'en móvil la pestaña del carrito lleva a su página')
  await ponElIdioma(page, 'es')
  await page.goto(`${BASE}/catalog`)
  await page.locator('#nx-cart-icon button').first().click()
  const cajon = page.locator('nx-cajon-del-carrito')
  await expect(cajon.getByTestId('peso-del-paquete')).toBeVisible({ timeout: 60_000 })
  await expect(cajon.getByTestId('peso-del-paquete'), 'se ve sin desplazarse').toBeInViewport()
  expect(await arriba(cajon.getByTestId('peso-del-paquete'))).toBeLessThan(await arriba(cajon.locator('ul li').first()))
  await sinDesbordar(page)
  await captura(page, 'cajon')
})

for (const [idioma, pais, texto] of [
  ['de', 'DE', /Deine Bestellung (wiegt|zählt beim Versand als) [\d.]+ g/],
  ['zh', 'CN', /您的订单(重|按) [\d,]+ g/],
] as const) {
  test(`en ${idioma} sale en su idioma y en tema oscuro se lee`, async ({ page }) => {
    await ponElIdioma(page, idioma)
    // Con sesión, el idioma es el del país de la cuenta: se cambia solo en lo que ve el navegador.
    await page.route('**/api/me', async (ruta) => {
      const respuesta = await ruta.fetch()
      const cuerpo = await respuesta.json().catch(() => null)
      await ruta.fulfill({ response: respuesta, json: cuerpo?.country ? { ...cuerpo, country: pais } : cuerpo })
    })
    // Pero se envía a España: China no es destino, y sin cotización el bloque no se pinta (es lo previsto).
    await page.route('**/api/catalog/cart-suggestions', (ruta) =>
      ruta.continue({ headers: { ...ruta.request().headers(), 'x-country': 'ES' } }),
    )
    await page.goto(`${BASE}/cart`)
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'nx036-pastel-dark'))
    await expect(bloque(page).getByRole('status')).toContainText(texto, { timeout: 60_000 })
    expect(await bloque(page).innerText()).not.toContain('cart.parcel')
    await bloque(page).scrollIntoViewIfNeeded()
    await captura(page, `idioma-${idioma}`)
  })
}

test('con más de 2 kg la barra se queda llena y no se dice en cuántos paquetes sale', async ({ page }) => {
  await ponElIdioma(page, 'es')
  await cesta(page, 'delete')
  await cesta(page, 'post', [
    { productId: PRODUCTO, variantId: VARIANTE || undefined, slug: SLUG, title: SLUG, quantity: PARA_PASAR_DE_2KG, unitPriceSource: 1, sourceCurrency: 'USD' },
  ])
  await page.goto(`${BASE}/cart`)
  await expect(bloque(page).getByRole('status')).toContainText(/Tu pedido (pesa|cuenta como) [2-9]\.\d{3} g/, { timeout: 60_000 })
  await expect(bloque(page).getByRole('progressbar')).toHaveJSProperty('value', 100)
  await expect(page.locator('body')).not.toContainText(/aún caben|en \d+ paquetes/i)
  await captura(page, 'mas-de-2kg')
})

test('mientras se pesa, el sitio está guardado y los productos no se mueven al llegar el peso', async ({ page }) => {
  await ponElIdioma(page, 'es')
  let suelta: () => void = () => undefined
  const espera = new Promise<void>((r) => (suelta = r))
  await page.route('**/api/catalog/cart-suggestions', async (ruta) => {
    await espera
    await ruta.continue()
  })
  await page.goto(`${BASE}/cart`)
  await expect(page.getByTestId('peso-en-espera')).toBeVisible({ timeout: 60_000 })
  const tabla = page.locator('nx-tabla-del-carrito')
  const antesDePesar = await arriba(tabla)
  suelta()
  await expect(bloque(page)).toBeVisible({ timeout: 60_000 })
  expect(Math.abs((await arriba(tabla)) - antesDePesar)).toBeLessThanOrEqual(2)
})

test('si el servicio de sugerencias falla, el carrito sigue entero', async ({ page }) => {
  await page.route('**/api/catalog/cart-suggestions', (ruta) => ruta.fulfill({ status: 503, body: '{}' }))
  await page.goto(`${BASE}/cart`)
  await expect(page.locator('nx-resumen-del-carrito')).toBeVisible({ timeout: 60_000 })
  await page.waitForTimeout(3_000)
  await expect(bloque(page)).toHaveCount(0)
})
