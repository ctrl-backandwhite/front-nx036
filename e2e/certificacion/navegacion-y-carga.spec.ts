import { mkdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación (23-dic-2026, web alpha.17): pasar de una pantalla a otra y filtrar el catálogo.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=&lt;admin&gt; CERT_PASS=… npx playwright test --config e2e/playwright.config.ts navegacion-y-carga
 * </pre>
 *
 * <p>Solo lee: sirve igual para PRE y para PRO.
 */
const CAPTURAS = `e2e/resultados/navegacion/${BASE === 'https://nx036.com' ? 'pro' : 'pre'}`
const DE_LA_CUENTA = ['/profile', '/orders', '/favorites', '/history', '/wallet', '/notifications', '/addresses', '/cart']
const PUBLICAS = ['/', '/catalog', '/contact', '/pricing', '/about', '/legal/privacy']

const aviso = (page: Page) => page.locator('nx-velo-de-carga > div.fixed [role="status"]')
const esperaCalma = (page: Page) => page.waitForLoadState('networkidle', { timeout: 25_000 }).catch(() => undefined)

/** Cambia de pantalla por el enrutador, sin recargar, vaya o no la dirección en el menú. */
const irSinRecargar = (page: Page, ruta: string) =>
  page.evaluate((r) => {
    history.pushState({}, '', r)
    dispatchEvent(new PopStateEvent('popstate'))
  }, ruta)

async function pantallaServida(page: Page, ruta: string) {
  await expect(aviso(page), `${ruta}: el aviso se quedó puesto`).toHaveCount(0, { timeout: 60_000 })
  const texto = async () => (await page.locator('main').last().innerText().catch(() => '')).trim()
  await expect.poll(async () => (await texto()).length, { message: `${ruta} en blanco`, timeout: 25_000 }).toBeGreaterThan(15)
  expect(await texto(), `${ruta} no existe`).not.toMatch(/\b404\b/)
}

test.describe.configure({ timeout: 420_000 })

test('las secciones abren entrando directamente y sin recargar', async ({ page }) => {
  const errores: string[] = []
  page.on('pageerror', (e) => errores.push(`${page.url()}: ${e.message}`))
  await consienteCookies(page)
  for (const ruta of PUBLICAS.filter((r) => r !== '/catalog')) {
    await page.goto(BASE + ruta)
    await pantallaServida(page, ruta)
  }
  await page.goto(`${BASE}/orders`)
  await expect(page, 'sin sesión se pide entrar').toHaveURL(/\/login/, { timeout: 20_000 })

  await entra(page)
  await ponElIdioma(page, 'es')
  for (const ruta of DE_LA_CUENTA) {
    await page.goto(BASE + ruta)
    await expect(page).toHaveURL(new RegExp(`${ruta}$`))
    await pantallaServida(page, `${ruta} (directa)`)
  }
  for (const ruta of [...DE_LA_CUENTA, ...PUBLICAS]) {
    await irSinRecargar(page, ruta)
    await expect.poll(() => new URL(page.url()).pathname).toBe(ruta)
    await pantallaServida(page, `${ruta} (sin recargar)`)
  }
  await irSinRecargar(page, '/esto-no-existe')
  await expect(page.locator('main').last()).toContainText('404', { timeout: 20_000 })
  expect(errores).toEqual([])
})

test('el panel abre todas las opciones de su menú sin recargar', async ({ page }) => {
  const errores: string[] = []
  page.on('pageerror', (e) => errores.push(`${page.url()}: ${e.message}`))
  await consienteCookies(page)
  await entra(page)
  await page.goto(`${BASE}/admin`)
  await esperaCalma(page)
  const destinos = await page.evaluate(() => [
    ...new Set([...document.querySelectorAll('aside a[href^="/admin"]')].map((a) => a.getAttribute('href')!.split('?')[0])),
  ])
  expect(destinos.length, 'el menú del panel está vacío').toBeGreaterThan(20)
  for (const ruta of destinos) {
    await irSinRecargar(page, ruta)
    await pantallaServida(page, ruta)
  }
  expect(errores).toEqual([])
})

test('con la red lenta, cambiar de pantalla avisa y el aviso se quita', async ({ page }, info) => {
  mkdirSync(CAPTURAS, { recursive: true })
  // Con ahorro de datos no se precarga nada: si no, «Mi cuenta» puede estar ya descargada y no hay de qué avisar.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }),
  )
  await consienteCookies(page)
  await entra(page)
  await ponElIdioma(page, 'es')
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema, reducedMotion: tema === 'dark' ? 'reduce' : 'no-preference' })
    await page.context().addCookies([
      { name: 'nx036-theme', value: tema === 'dark' ? 'nx036-pastel-dark' : 'nx036-pastel', url: BASE },
    ])
    await page.goto(`${BASE}/`)
    await esperaCalma(page) // antes de arrancar, la web aún no atiende el cambio de dirección
    await page.route('**/chunk-*.js', async (r) => {
      await new Promise((sigue) => setTimeout(sigue, 1_200))
      await r.continue().catch(() => undefined)
    })
    await irSinRecargar(page, '/profile')
    await expect(aviso(page)).toBeVisible({ timeout: 1_000 })
    const caja = (await aviso(page).boundingBox())!
    const alto = page.viewportSize()!.height
    expect(caja.y, 'el aviso se sale por arriba').toBeGreaterThan(0)
    expect(caja.y + caja.height, 'el aviso se sale por abajo').toBeLessThan(alto)
    await page.screenshot({ path: `${CAPTURAS}/cambio-${info.project.name}-${tema}.png` })
    await pantallaServida(page, '/profile')
    await page.unroute('**/chunk-*.js')
  }
})

test('filtrar el catálogo deja lo anterior atenuado, avisa y acaba en lo último pedido', async ({ page }, info) => {
  mkdirSync(CAPTURAS, { recursive: true })
  await consienteCookies(page)
  await entra(page)
  await ponElIdioma(page, 'es')
  await page.goto(`${BASE}/catalog`)
  await expect(page.locator('nx-tarjeta-producto').first()).toBeVisible({ timeout: 40_000 })
  await esperaCalma(page)

  // El primer filtro contesta DESPUÉS que el segundo: es como se colaban sus resultados.
  await page.route('**/api/catalog/products?**', async (r) => {
    await new Promise((sigue) => setTimeout(sigue, r.request().url().includes('q=reloj') ? 4_000 : 1_500))
    await r.continue().catch(() => undefined)
  })
  await irSinRecargar(page, '/catalog?q=reloj')
  await expect(aviso(page)).toBeVisible({ timeout: 2_000 })
  await expect(page.locator('nx-tarjeta-producto').first(), 'lo anterior sigue a la vista').toBeVisible()
  const caja = (await aviso(page).boundingBox())!
  expect(caja.y).toBeGreaterThan(0)
  expect(caja.y + caja.height).toBeLessThan(page.viewportSize()!.height)
  await page.screenshot({ path: `${CAPTURAS}/filtro-${info.project.name}.png` })

  await irSinRecargar(page, '/catalog?q=bolso')
  await expect(aviso(page)).toHaveCount(0, { timeout: 30_000 })
  const trasElSegundo = await page.locator('nx-tarjeta-producto').allInnerTexts()
  await page.waitForTimeout(4_500)
  expect(await page.locator('nx-tarjeta-producto').allInnerTexts(), 'la respuesta atrasada no pinta nada').toEqual(trasElSegundo)
  expect(trasElSegundo.join(' ').toLowerCase()).toMatch(/bols|mochila|cartera/)
  await page.unroute('**/api/catalog/products?**')

  // Ficha y volver: mismos productos y misma altura.
  await page.evaluate(() => scrollTo(0, 900))
  await page.waitForTimeout(500)
  const altura = await page.evaluate(() => scrollY)
  await page.locator('nx-tarjeta-producto a').nth(5).evaluate((a) => (a as HTMLElement).click())
  await expect(page).toHaveURL(/\/catalog\/[^?]+/, { timeout: 25_000 })
  await pantallaServida(page, 'ficha')
  await page.goBack()
  await expect(page.locator('nx-tarjeta-producto').first()).toBeVisible({ timeout: 20_000 })
  await expect.poll(async () => Math.abs((await page.evaluate(() => scrollY)) - altura), { timeout: 10_000 }).toBeLessThan(150)
})

test('cuánto tarda cada pantalla del menú la primera vez', async ({ page }, info) => {
  await consienteCookies(page)
  await entra(page)
  await page.goto(`${BASE}/`)
  await page.waitForLoadState('load')
  await page.waitForTimeout(6_000) // lo que tarda alguien en mirar la portada: da tiempo a la precarga
  const tiempos: Record<string, number> = {}
  for (const ruta of DE_LA_CUENTA) {
    const inicio = Date.now()
    await irSinRecargar(page, ruta)
    await expect.poll(() => new URL(page.url()).pathname, { intervals: [20] }).toBe(ruta)
    await page.waitForFunction(() => !document.querySelector('nx-velo-de-carga > div.fixed'), undefined, { polling: 20 })
    tiempos[ruta] = Date.now() - inicio
    await page.waitForTimeout(300)
  }
  console.log(`TIEMPOS ${info.project.name} ${JSON.stringify(tiempos)}`)
  expect(tiempos['/profile'], '«Mi cuenta» por debajo de un segundo').toBeLessThan(1_000)
})
