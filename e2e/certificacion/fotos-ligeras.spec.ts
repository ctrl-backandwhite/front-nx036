import { mkdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación (23-dic-2026, web alpha.18): la portada y el catálogo piden las fotos a su tamaño.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=… CERT_PASS=… npx playwright test --config e2e/playwright.config.ts fotos-ligeras
 * </pre>
 *
 * <p>Solo lee: sirve igual para PRE y para PRO.
 */
const CAPTURAS = `e2e/resultados/fotos/${BASE === 'https://nx036.com' ? 'pro' : 'pre'}`
const TOPE_BYTES = 1_500_000
/** El catálogo carga más productos al bajar, así que se mide por foto. */
const TOPE_POR_FOTO = 45_000
const DEL_ALMACEN = /\/product-images\//

test.describe.configure({ timeout: 240_000 })

/** Bytes de foto bajados desde que se llama, y cuáles fueron las originales. */
function cuentaFotos(page: Page) {
  const bajadas: { url: string; bytes: number }[] = []
  page.on('response', async (r) => {
    if (DEL_ALMACEN.test(r.url()) && r.request().resourceType() === 'image') {
      const cuerpo = await r.body().catch(() => Buffer.alloc(0))
      bajadas.push({ url: r.url(), bytes: cuerpo.length })
    }
  })
  return bajadas
}

async function recorre(page: Page) {
  for (let i = 0; i < 14; i++) {
    await page.mouse.wheel(0, 700)
    await page.waitForTimeout(350)
  }
  await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
}

const rotas = (page: Page) =>
  page.locator('nx-tarjeta-producto img').evaluateAll((fotos) =>
    (fotos as HTMLImageElement[]).filter((f) => f.complete && f.naturalWidth === 0).map((f) => f.currentSrc),
  )

/** Fotos ampliadas más de un 20 % sobre lo que se bajó: se verían borrosas. */
const borrosas = (page: Page) =>
  page.locator('nx-tarjeta-producto img').evaluateAll((fotos) =>
    (fotos as HTMLImageElement[])
      .filter((f) => f.complete && f.naturalWidth > 0 && f.currentSrc.includes('/mini/320/'))
      .filter((f) => f.getBoundingClientRect().width * devicePixelRatio > 320 * 1.2)
      .map((f) => f.currentSrc),
  )

for (const ruta of ['/', '/catalog']) {
  test(`${ruta} pesa poco y se ve entera`, async ({ page }, info) => {
    await consienteCookies(page)
    if (ruta !== '/') {
      await entra(page)
      await ponElIdioma(page, 'es')
    }
    const bajadas = cuentaFotos(page)
    await page.goto(BASE + ruta)
    await expect(page.locator('nx-tarjeta-producto img').first()).toBeVisible({ timeout: 60_000 })
    await recorre(page)

    const total = bajadas.reduce((suma, f) => suma + f.bytes, 0)
    const originales = bajadas.filter((f) => !f.url.includes('/mini/') && !f.url.endsWith('.gif'))
    console.log(`${ruta} [${info.project.name}] ${bajadas.length} fotos, ${Math.round(total / 1000)} kB, originales: ${originales.length}`)
    mkdirSync(CAPTURAS, { recursive: true })
    await page.screenshot({ path: `${CAPTURAS}/${info.project.name}${ruta === '/' ? '-portada' : '-catalogo'}.png` })

    expect(bajadas.length).toBeGreaterThan(5)
    expect(await rotas(page), 'fotos rotas').toEqual([])
    expect(await borrosas(page), 'fotos borrosas').toEqual([])
    expect(originales.map((f) => f.url), 'se bajó la original').toEqual([])
    if (ruta === '/') expect(total).toBeLessThan(TOPE_BYTES)
    expect(total / bajadas.length).toBeLessThan(TOPE_POR_FOTO)
    const veces = new Map<string, number>()
    for (const f of bajadas) veces.set(f.url.split('/').pop()!, (veces.get(f.url.split('/').pop()!) ?? 0) + 1)
    // El mosaico de la cabecera usa la de 320 y la tarjeta puede necesitar otra: dos como mucho.
    expect(Math.max(...veces.values()), 'la misma foto en varios tamaños').toBeLessThanOrEqual(2)
  })
}

test('con el servicio de fotos caído se ve la original', async ({ page }) => {
  await page.route('**/product-images/mini/**', (r) => r.fulfill({ status: 502, body: '' }))
  await consienteCookies(page)
  await entra(page)
  await page.goto(`${BASE}/catalog`)
  const primera = page.locator('nx-tarjeta-producto img').first()
  await expect(primera).toBeVisible({ timeout: 60_000 })
  await expect.poll(() => primera.evaluate((f: HTMLImageElement) => f.naturalWidth), { timeout: 30_000 }).toBeGreaterThan(0)
  expect(await primera.evaluate((f: HTMLImageElement) => f.currentSrc)).not.toContain('/mini/')
})
