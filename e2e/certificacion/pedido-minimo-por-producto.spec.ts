import { expect, test, type Page } from '@playwright/test'

import { cabecerasDeSesion } from '../util/sesion'
import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación: en un producto con pedido mínimo mayor que 1 se marcan variantes, tallas y cantidades en la ficha,
 * iguales o distintas, y no se sale con la selección a medias (web 0.1.0-alpha.23, petición del titular, 29-dic-2026).
 *
 * <pre>
 * CERT_BASE=https://pre.nx036.com CERT_EMAIL=… CERT_PASS=… \
 * CERT_FICHA_TALLAS=/catalog/… CERT_FICHA_MINIMO=/catalog/… CERT_FICHA_UNO=/catalog/… \
 * npx playwright test --config e2e/playwright.config.ts pedido-minimo-por-producto
 * </pre>
 *
 * <p>Usa la cesta de la cuenta de certificación y la vacía antes y después. No paga nada.
 */

/** Con colores y tallas. */
const TALLAS = process.env['CERT_FICHA_TALLAS'] ?? '/catalog/pantalon-cargo-de-cintura-elastica-para-mujer-76848c55'
/** Solo con colores: dos como mínimo. */
const COLORES = process.env['CERT_FICHA_MINIMO'] ?? '/catalog/reloj-de-hombre-de-acero-inoxidable-e5f8c530'
/** Con pedido mínimo 1: no cambia nada. */
const UNO = process.env['CERT_FICHA_UNO'] ?? '/catalog/camiseta-fina-de-algodon-de-manga-larga-da0a6501'
const CAPTURAS = `e2e/resultados/pedido-minimo-por-producto/${BASE === 'https://nx036.com' ? 'pro' : 'pre'}`

test.describe.configure({ timeout: 300_000 })
test.use({ actionTimeout: 20_000 })

const bloque = (page: Page) => page.getByTestId('seleccion-minimo')
const cuenta = (page: Page) => page.getByTestId('seleccion-cuenta')
const lineas = (page: Page) => page.getByTestId('seleccion-linea')
const muestras = (page: Page) => page.locator('nx-selector-color button[aria-pressed]')
const dialogo = (page: Page) => page.getByRole('dialog')
const anadir = (page: Page) => page.locator('nx-panel-de-compra').getByRole('button', { name: 'Añadir al carrito' })
const captura = (page: Page, nombre: string) =>
  page.screenshot({ path: `${CAPTURAS}/${test.info().project.name}-${nombre}.png` })

async function vacia(page: Page) {
  const r = await page.request.delete(`${BASE}/api/me/cart`, { headers: (await cabecerasDeSesion(page)) ?? {} })
  expect(r.ok(), `no se pudo vaciar la cesta: ${r.status()}`).toBe(true)
  await page.evaluate(() => window.localStorage.removeItem('nx036-cart-v2')).catch(() => undefined)
}

async function unidadesEnLaCesta(page: Page): Promise<number[]> {
  const r = await page.request.get(`${BASE}/api/me/cart`, { headers: (await cabecerasDeSesion(page)) ?? {} })
  return ((await r.json()) as { quantity: number }[]).map((linea) => linea.quantity)
}

/** El catálogo filtrado hasta que sale ese producto. */
async function buscaEnElCatalogo(page: Page, ficha: string) {
  const consulta = ficha.split('/').at(-1)!.split('-').slice(0, -1).join(' ')
  await page.goto(`${BASE}/catalog?q=${encodeURIComponent(consulta)}`, { waitUntil: 'load' })
  const tarjeta = page.locator(`a[href="${ficha}"]`).first()
  await tarjeta.waitFor({ timeout: 60_000 })
  await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined)
  return tarjeta
}

/** Llega a la ficha DESDE el catálogo y pulsando su tarjeta, para que «volver» tenga adónde ir. */
async function abre(page: Page, ficha: string) {
  await (await buscaEnElCatalogo(page, ficha)).locator('p').first().click()
  await expect(page).toHaveURL(`${BASE}${ficha}`, { timeout: 30_000 })
  await expect(page.locator('nx-panel-de-compra h1')).toBeVisible({ timeout: 60_000 })
  await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined)
}

async function minimoDe(page: Page): Promise<number> {
  const texto = await cuenta(page).innerText()
  return Number(/de (\d+) unidades/.exec(texto)?.[1])
}

/** «+» de la primera talla con existencias del color que se mira. */
const masTalla = (page: Page) => page.locator('nx-tabla-tallas .join button:last-child:not([disabled])')
const masCantidad = (page: Page) => page.locator('nx-selector-cantidad button').last()

test.beforeEach(async ({ page }) => {
  await consienteCookies(page)
  await entra(page)
  await ponElIdioma(page, 'es')
  await vacia(page)
})

test.afterEach(async ({ page }) => {
  await vacia(page)
})

test('colores y tallas distintos se marcan, se conservan y entran juntos sin avisos en el pago', async ({ page }) => {
  await abre(page, TALLAS)
  await expect(dialogo(page)).toHaveCount(0)
  await expect(cuenta(page)).toContainText('0 de ')
  const minimo = await minimoDe(page)

  // Sin nada marcado, «Añadir» dice qué falta y no mete nada.
  await anadir(page).click()
  await expect(page.getByText('Selecciona al menos una talla').first()).toBeVisible()
  expect(await unidadesEnLaCesta(page)).toEqual([])

  await muestras(page).nth(0).click()
  await masTalla(page).first().click()
  await expect(cuenta(page)).toContainText(`1 de ${minimo}`)
  await muestras(page).nth(1).click()
  await expect(lineas(page)).toHaveCount(1)
  await expect(page.getByTestId('color-marcado')).toHaveCount(1)
  await masTalla(page).nth(1).click()
  await expect(lineas(page)).toHaveCount(2)
  await expect(page.getByTestId('color-marcado')).toHaveCount(2)
  if (minimo > 2) {
    await page.getByTestId('seleccion-completa').click()
  }
  await expect(bloque(page)).toContainText('Pedido mínimo completo')
  await bloque(page).scrollIntoViewIfNeeded()
  await captura(page, 'mezcla-completa')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)

  await anadir(page).click()
  await expect(lineas(page)).toHaveCount(0, { timeout: 20_000 })
  await expect.poll(async () => (await unidadesEnLaCesta(page)).reduce((a, b) => a + b, 0)).toBe(minimo)
  expect(await unidadesEnLaCesta(page)).toHaveLength(2)

  await page.goto(`${BASE}/cart`, { waitUntil: 'load' })
  await expect(page.locator(`main a[href*="${TALLAS}"]`).first()).toBeVisible({ timeout: 30_000 })
  await expect(page.getByTestId('cesta-minimo')).toHaveCount(0)
  await page.goto(`${BASE}/checkout`, { waitUntil: 'load' })
  // Con el pago ya pintado: sobre una página en blanco tampoco hay avisos, y eso no prueba nada.
  await expect(page.getByTestId('confirmar-y-pagar').first()).toBeVisible({ timeout: 90_000 })
  await expect(page.getByTestId('desglose-subtotal').first()).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText(/El pedido mínimo es de/)).toHaveCount(0)
  await captura(page, 'pago-sin-avisos')
})

test('incompleta no deja salir; quitándola, sí', async ({ page }) => {
  await abre(page, COLORES)
  const direccion = page.url()
  await muestras(page).nth(1).click()
  await masCantidad(page).click()
  await expect(cuenta(page)).toContainText('1 de ')
  await anadir(page).click()
  await expect(page.getByText(/El pedido mínimo es de \d+ unidades\. Añade \d+ más/).first()).toBeVisible()
  expect(await unidadesEnLaCesta(page)).toEqual([])

  const sigueAqui = async (gesto: string, haz: () => Promise<unknown>) => {
    await haz()
    await expect(dialogo(page), gesto).toContainText('Selección sin terminar', { timeout: 15_000 })
    await expect(dialogo(page).getByRole('button', { name: 'Añadir al carrito y salir' })).toHaveCount(0)
    if (gesto === 'volver') await captura(page, 'no-deja-salir')
    await dialogo(page).getByRole('button', { name: 'Seguir eligiendo' }).click()
    await expect(dialogo(page)).toHaveCount(0)
    await expect(page, gesto).toHaveURL(direccion)
    await expect(lineas(page), gesto).toHaveCount(1)
  }
  await sigueAqui('volver', () => page.getByRole('button', { name: 'Atrás', exact: true }).first().click())
  await sigueAqui('atrás del navegador', () => page.goBack({ waitUntil: 'commit', timeout: 5_000 }).catch(() => undefined))
  await sigueAqui('inicio', () => page.locator('header a[href="/"]:visible').first().click())
  const recomendado = page.locator('nx-recomendados a[href^="/catalog/"]').first()
  await recomendado.scrollIntoViewIfNeeded()
  await sigueAqui('recomendado', () => recomendado.click())

  // Una a una: al quitar la última, salir vuelve a ser libre, y «volver» lleva al catálogo de antes.
  await page.getByTestId('seleccion-quita').click()
  await expect(lineas(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Atrás', exact: true }).first().click()
  await expect(page).toHaveURL(/\/catalog(\?.*)?$/, { timeout: 15_000 })
  await expect(dialogo(page)).toHaveCount(0)
})

test('deseleccionar todo y salir, y añadir y salir', async ({ page }) => {
  await abre(page, COLORES)
  await masCantidad(page).click()
  await page.locator('header a[href="/"]:visible').first().click()
  await dialogo(page).getByRole('button', { name: 'Deseleccionar todo y salir' }).click()
  await expect(page).toHaveURL(`${BASE}/`, { timeout: 15_000 })
  expect(await unidadesEnLaCesta(page)).toEqual([])

  await abre(page, COLORES)
  const minimo = await minimoDe(page)
  await page.getByTestId('seleccion-completa').click()
  await expect(cuenta(page)).toContainText(`${minimo} de ${minimo}`)
  await page.locator('header a[href="/"]:visible').first().click()
  await expect(dialogo(page)).toContainText('Tienes una selección sin añadir')
  await captura(page, 'completa-sin-anadir')
  await dialogo(page).getByRole('button', { name: 'Seguir eligiendo' }).click()
  await expect(lineas(page)).toHaveCount(1)
  await page.locator('header a[href="/"]:visible').first().click()
  await dialogo(page).getByRole('button', { name: 'Añadir al carrito y salir' }).click()
  await expect(page).toHaveURL(`${BASE}/`, { timeout: 20_000 })
  await expect.poll(() => unidadesEnLaCesta(page)).toEqual([minimo])
})

test('con el mínimo ya en el carrito se empieza de cero: ni suma lo de antes ni deja nada marcado', async ({ page }) => {
  await abre(page, COLORES)
  const minimo = await minimoDe(page)
  await muestras(page).nth(1).click()
  await page.getByTestId('seleccion-completa').click()
  await anadir(page).click()
  await expect(bloque(page)).toContainText(`Ya tienes en el carrito: ${minimo}`, { timeout: 20_000 })
  // Como al abrir: ni unidades, ni el color elegido, ni barra que parezca de lo marcado ahora.
  await expect(lineas(page)).toHaveCount(0)
  await expect(muestras(page).nth(1)).toHaveAttribute('aria-pressed', 'false')
  await expect(cuenta(page)).toHaveText(/^\s*Cant\.\s+0\s*$/)
  await expect(bloque(page).locator('progress')).toHaveCount(0)
  await bloque(page).scrollIntoViewIfNeeded()
  await captura(page, 'tras-anadir')
  await page.getByRole('button', { name: 'Atrás', exact: true }).first().click()
  await expect(page).toHaveURL(/\/catalog(\?.*)?$/, { timeout: 15_000 })

  // Una suelta de otra variante: línea nueva. Otra igual: se suma a la suya.
  await abre(page, COLORES)
  await muestras(page).nth(0).click()
  await masCantidad(page).click()
  await expect(cuenta(page)).toHaveText(/^\s*Cant\.\s+1\s*$/)
  await anadir(page).click()
  await expect.poll(async () => (await unidadesEnLaCesta(page)).sort()).toEqual([1, minimo].sort())
  await expect(lineas(page)).toHaveCount(0)
  await muestras(page).nth(0).click()
  await masCantidad(page).click()
  await anadir(page).click()
  await expect.poll(async () => (await unidadesEnLaCesta(page)).sort()).toEqual([2, minimo].sort())

  await masCantidad(page).click()
  await expect(lineas(page)).toHaveCount(1)
  await page.getByTestId('seleccion-vacia').click()
  await expect(lineas(page)).toHaveCount(0)
})

test('sin pedido mínimo, tras añadir tampoco queda nada elegido', async ({ page }) => {
  await abre(page, UNO)
  await masTalla(page).first().click()
  await anadir(page).click()
  await expect.poll(() => unidadesEnLaCesta(page), { timeout: 20_000 }).toEqual([1])
  await expect(page.locator('nx-tabla-tallas input').first()).toHaveValue('0')
  await anadir(page).click()
  await expect(page.getByText('Selecciona al menos una talla').first()).toBeVisible()
  expect(await unidadesEnLaCesta(page)).toEqual([1])
})

test('la tarjeta del catálogo abre la ficha en vez de añadir', async ({ page }) => {
  const tarjeta = await buscaEnElCatalogo(page, COLORES)
  await tarjeta.getByRole('button', { name: 'Añadir al carrito' }).click()
  await expect(page).toHaveURL(`${BASE}${COLORES}`, { timeout: 20_000 })
  await expect(cuenta(page)).toContainText('0 de ')
  expect(await unidadesEnLaCesta(page)).toEqual([])
})

test('con pedido mínimo 1 no cambia nada: ni bloque ni preguntas', async ({ page }) => {
  await abre(page, UNO)
  await expect(bloque(page)).toHaveCount(0)
  const talla = masTalla(page).first()
  await (await talla.count() ? talla : masCantidad(page)).click()
  await page.getByRole('button', { name: 'Atrás', exact: true }).first().click()
  await expect(page).toHaveURL(/\/catalog(\?.*)?$/, { timeout: 15_000 })
  await expect(dialogo(page)).toHaveCount(0)
})
