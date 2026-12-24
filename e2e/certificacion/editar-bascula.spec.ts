import { mkdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

import { cabecerasDeSesion } from '../util/sesion'
import { BASE, aceptaCookies, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación (24-dic-2026, web alpha.20 y backend alpha.21): el administrador corrige desde la ficha el peso y las
 * medidas de las variantes, las del paquete y el pedido mínimo.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=<admin> CERT_PASS=… CERT_BASCULA=<id de producto>:<slug> \
 *   npx playwright test --config e2e/playwright.config.ts editar-bascula
 * </pre>
 *
 * <p>El producto tiene que estar SIN verificar: guardar uno verificado en PRE lo anuncia a PRO. Cada prueba deja el
 * producto con los valores que tenía. No paga nada; la cesta de la cuenta se repone.
 */
const ENTORNO = BASE === 'https://nx036.com' ? 'pro' : 'pre'
const CAPTURAS = `e2e/resultados/bascula/${ENTORNO}`
const [PRODUCTO, SLUG] = (process.env['CERT_BASCULA'] ?? '').split(':')
const RUTA = `${BASE}/api/admin/catalog/products/${PRODUCTO}`

interface Variante {
  id: string
  weightGrams: number
  priceFormatted?: string
  lengthMm?: number | null
  widthMm?: number | null
  heightMm?: number | null
}
interface Ficha {
  moq: number
  verified?: boolean
  variants: Variante[]
}
interface Paquete {
  lengthMm: number
  widthMm: number
  heightMm: number
}

test.describe.configure({ timeout: 300_000 })
test.skip(!PRODUCTO || !SLUG, 'falta CERT_BASCULA')

let ficha: Ficha
let paquete: Paquete

async function pide<T>(page: Page, metodo: 'get' | 'put' | 'post', url: string, datos?: unknown): Promise<T> {
  const r = await page.request[metodo](url, { headers: (await cabecerasDeSesion(page)) ?? {}, data: datos })
  expect(r.ok(), `${metodo} ${url}: ${r.status()}`).toBe(true)
  return (await r.json()) as T
}

const lee = (page: Page) => pide<Ficha>(page, 'get', `${RUTA}?lang=es`)
const precio = (f: Ficha) => f.variants[0].priceFormatted
const peso = (f: Ficha, id: string) => f.variants.find((v) => v.id === id)?.weightGrams

/** El envío íntegro a España de una unidad por cada línea, en céntimos de dólar: cambia con el peso o el volumen. */
async function envio(page: Page, variante: string): Promise<Record<string, number>> {
  const q = await pide<{ options?: { code: string; carrier?: string; amountUsdCents: number }[] }>(
    page, 'post', `${BASE}/api/shipping/quote`,
    { country: 'ES', items: [{ productId: PRODUCTO, variantId: variante, quantity: 1 }] },
  )
  expect(q.options?.length, 'España no cotizó').toBeTruthy()
  return Object.fromEntries(q.options!.map((o) => [`${o.carrier}/${o.code}`, o.amountUsdCents]))
}

/** Alguna línea sube y ninguna baja. Las que no cobran volumen se quedan igual al agrandar el paquete. */
function sube(antes: Record<string, number>, despues: Record<string, number>) {
  console.log(`envío a ES antes ${JSON.stringify(antes)} · después ${JSON.stringify(despues)}`)
  const comunes = Object.keys(antes).filter((k) => k in despues)
  expect(comunes.some((k) => despues[k] > antes[k]), 'ninguna línea encareció').toBe(true)
  for (const k of comunes) expect(despues[k], k).toBeGreaterThanOrEqual(antes[k])
}

async function abre(page: Page) {
  await page.goto(`${BASE}/catalog/${SLUG}`, { waitUntil: 'load' })
  await aceptaCookies(page)
}

async function abreElEditor(page: Page) {
  await abre(page)
  const boton = page.getByTestId('edita-bascula')
  await boton.scrollIntoViewIfNeeded({ timeout: 60_000 })
  await expect(async () => {
    if (await boton.count()) await boton.click({ timeout: 5_000 })
    await expect(page.getByTestId('editor-de-bascula')).toBeVisible({ timeout: 5_000 })
  }).toPass({ timeout: 60_000 })
  await expect(page.locator('[data-variante]')).toHaveCount(ficha.variants.length)
  await expect(page.getByTestId('paquete-largo')).toHaveValue(String(paquete.lengthMm / 10))
}

const celda = (page: Page, id: string, campo: string) =>
  page.locator(`[data-variante="${id}"] [data-campo="${campo}"]`)

async function enLote(page: Page, operacion: string, valor: string, buscado?: string) {
  await page.getByTestId('lote-operacion').selectOption(operacion)
  if (buscado) await page.getByTestId('lote-buscado').fill(buscado)
  await page.getByTestId('lote-valor').fill(valor)
  await page.getByTestId('lote-aplicar').click()
}

async function guarda(page: Page) {
  const respuesta = page.waitForResponse((r) => r.url().includes('/medidas') && r.request().method() === 'PUT')
  await page.getByTestId('guarda-bascula').click()
  expect((await respuesta).status()).toBe(200)
  await expect(page.getByTestId('editor-de-bascula')).toHaveCount(0)
}

async function captura(page: Page, nombre: string) {
  mkdirSync(CAPTURAS, { recursive: true })
  await page.screenshot({ path: `${CAPTURAS}/${nombre}-${page.viewportSize()?.width}.png` })
}

async function sinDesbordar(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
}

test.beforeEach(async ({ page }) => {
  await consienteCookies(page)
  await entra(page)
  await ponElIdioma(page, 'es')
  ficha = await lee(page)
  expect(ficha.verified, 'el producto tiene que estar sin verificar').not.toBe(true)
  paquete = await pide<Paquete>(page, 'get', `${RUTA}/medidas`)
})

test.afterEach(async ({ page }) => {
  if (!ficha || !paquete) return
  const medida = (v?: number | null) => v ?? null
  await pide(page, 'put', `${RUTA}/medidas?lang=es`, {
    paquete: { lengthMm: paquete.lengthMm, widthMm: paquete.widthMm, heightMm: paquete.heightMm },
    variantes: ficha.variants.map((v) => ({
      id: v.id,
      weightGrams: v.weightGrams,
      lengthMm: medida(v.lengthMm),
      widthMm: medida(v.widthMm),
      heightMm: medida(v.heightMm),
    })),
  })
  await pide(page, 'put', `${RUTA}?lang=es`, { moq: ficha.moq })
})

test('una fila suelta: cambia solo esa y el envío a España sube', async ({ page }) => {
  const fila = ficha.variants[0]
  const antes = await envio(page, fila.id)
  await abreElEditor(page)
  await celda(page, fila.id, 'peso').fill(String(fila.weightGrams + 200))
  await celda(page, fila.id, 'largo').fill('31.5')
  await celda(page, fila.id, 'peso').scrollIntoViewIfNeeded()
  await sinDesbordar(page)
  await captura(page, 'una-fila')
  await guarda(page)

  const despues = await lee(page)
  expect(peso(despues, fila.id)).toBe(fila.weightGrams + 200)
  expect(despues.variants.find((v) => v.id === fila.id)?.lengthMm).toBe(315)
  for (const otra of ficha.variants.slice(1)) {
    expect(peso(despues, otra.id), otra.id).toBe(otra.weightGrams)
  }
  sube(antes, await envio(page, fila.id))
})

test('en lote: suma a una talla, resta a todas y cambia un valor por otro', async ({ page }) => {
  await abreElEditor(page)
  const talla = page.locator('[data-testid^="filtro-"]').last()
  const opcion = await talla.locator('option').nth(1).getAttribute('value')
  await talla.selectOption(opcion!)
  const elegidas = await page.locator('[data-variante]:has(input[type="checkbox"]:checked)')
    .evaluateAll((filas) => filas.map((f) => f.getAttribute('data-variante')!))
  expect(elegidas.length).toBeGreaterThan(0)
  expect(elegidas.length).toBeLessThan(ficha.variants.length)

  await enLote(page, 'sumar', '20')
  const esperado = new Map(ficha.variants.map((v) => [v.id, v.weightGrams + (elegidas.includes(v.id) ? 20 : 0)]))
  for (const [id, gramos] of esperado) {
    await expect(celda(page, id, 'peso')).toHaveValue(String(gramos))
  }

  // Todas: la resta que dejaría alguna en cero no toca ninguna; la que cabe, todas.
  await talla.selectOption('')
  const todas = page.getByTestId('elige-todas')
  if (!(await todas.isChecked())) await todas.check()
  await enLote(page, 'restar', '99999')
  await expect(page.getByTestId('lote-aviso')).toBeVisible()
  await expect(celda(page, ficha.variants[0].id, 'peso')).toHaveValue(String(esperado.get(ficha.variants[0].id)))
  await enLote(page, 'restar', '10')
  for (const [id, gramos] of esperado) esperado.set(id, gramos - 10)

  const buscado = [...esperado.values()].sort((a, b) => b - a)[0]
  await enLote(page, 'cambiar', String(buscado + 7), String(buscado))
  for (const [id, gramos] of esperado) if (gramos === buscado) esperado.set(id, buscado + 7)
  await captura(page, 'en-lote')
  await guarda(page)

  const despues = await lee(page)
  for (const [id, gramos] of esperado) expect(peso(despues, id), id).toBe(gramos)
})

test('las medidas del paquete deciden el envío, y Cancelar no guarda', async ({ page }) => {
  const variante = ficha.variants[0].id
  const antes = await envio(page, variante)
  await abreElEditor(page)
  await page.getByTestId('paquete-alto').fill('30')
  await page.getByTestId('editor-de-bascula').getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByTestId('editor-de-bascula')).toHaveCount(0)
  expect((await pide<Paquete>(page, 'get', `${RUTA}/medidas`)).heightMm).toBe(paquete.heightMm)

  await abreElEditor(page)
  await page.getByTestId('paquete-alto').fill('16')
  await guarda(page)
  expect((await pide<Paquete>(page, 'get', `${RUTA}/medidas`)).heightMm).toBe(160)
  sube(antes, await envio(page, variante))
})

test('el pedido mínimo se cambia desde la ficha y al volver vuelve el precio', async ({ page }) => {
  await abre(page)
  await page.getByTestId('pedido-minimo-editar').click({ timeout: 60_000 })
  await page.getByTestId('pedido-minimo-valor').fill('0')
  await expect(page.getByTestId('pedido-minimo-guardar')).toBeDisabled()
  await page.getByTestId('pedido-minimo-valor').fill(String(ficha.moq + 1))
  await captura(page, 'pedido-minimo')
  await page.getByTestId('pedido-minimo-guardar').click()
  await expect(page.getByTestId('pedido-minimo').locator('strong')).toHaveText(String(ficha.moq + 1), { timeout: 30_000 })
  const subido = await lee(page)
  expect(subido.moq).toBe(ficha.moq + 1)
  console.log(`precio con mínimo ${ficha.moq}: ${precio(ficha)} · con ${subido.moq}: ${precio(subido)}`)
  await captura(page, 'pedido-minimo-guardado')

  // Con una sola unidad en la cesta se avisa y no se puede pagar.
  const cesta = `${BASE}/api/me/cart`
  const antes = await pide<unknown[]>(page, 'get', cesta)
  const cabeceras = (await cabecerasDeSesion(page)) ?? {}
  await page.request.delete(cesta, { headers: cabeceras })
  try {
    await pide(page, 'post', `${cesta}/merge`, [
      { productId: PRODUCTO, variantId: ficha.variants[0].id, slug: SLUG, title: SLUG, quantity: 1, unitPriceSource: 1, sourceCurrency: 'USD', moq: 1 },
    ])
    await page.goto(`${BASE}/cart`, { waitUntil: 'load' })
    await expect(page.getByTestId('cesta-minimo')).toBeVisible({ timeout: 60_000 })
    await captura(page, 'pedido-minimo-cesta')
    await page.goto(`${BASE}/checkout`, { waitUntil: 'load' })
    await expect(page.getByText(/pedido mínimo es de/i).first()).toBeVisible({ timeout: 60_000 })
    await captura(page, 'pedido-minimo-pago')
  } finally {
    await page.request.delete(cesta, { headers: cabeceras })
    if (antes.length) await pide(page, 'post', `${cesta}/merge`, antes)
  }
  await abre(page)
  // La ficha avisa del mínimo a quien entra: es el aviso de siempre, y aquí se comprueba que sale con el nuevo.
  const aviso = page.locator('nx-dialogo')
  await expect(aviso).toContainText(`cantidad mínima de ${ficha.moq + 1} unidades`, { timeout: 60_000 })
  await aviso.getByRole('button', { name: 'Aceptar' }).click()

  await page.getByTestId('pedido-minimo-editar').click()
  await page.getByTestId('pedido-minimo-valor').fill(String(ficha.moq))
  await page.getByTestId('pedido-minimo-guardar').click()
  await expect(page.getByTestId('pedido-minimo').locator('strong')).toHaveText(String(ficha.moq), { timeout: 30_000 })
  const vuelto = await lee(page)
  expect(vuelto.moq).toBe(ficha.moq)
  expect(precio(vuelto)).toBe(precio(ficha))
})

test('en tema oscuro y en alemán se lee, sin claves a la vista', async ({ page }) => {
  await ponElIdioma(page, 'de')
  await page.route('**/api/me', async (ruta) => {
    const respuesta = await ruta.fetch()
    const cuerpo = await respuesta.json().catch(() => null)
    await ruta.fulfill({ response: respuesta, json: cuerpo?.country ? { ...cuerpo, country: 'DE' } : cuerpo })
  })
  await abreElEditor(page)
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'nx036-pastel-dark'))
  const texto = await page.getByTestId('editor-de-bascula').innerText()
  expect(texto).not.toContain('pdp.scale')
  expect(texto).toContain('Gewicht')
  await page.getByTestId('lote-campo').scrollIntoViewIfNeeded()
  await captura(page, 'oscuro-de')
})

test('quien compra ve la tabla y ningún botón de edición', async ({ page }) => {
  await page.route('**/api/me', async (ruta) => {
    const respuesta = await ruta.fetch()
    const cuerpo = await respuesta.json().catch(() => null)
    await ruta.fulfill({ response: respuesta, json: cuerpo?.role ? { ...cuerpo, role: 'USER' } : cuerpo })
  })
  await abre(page)
  await expect(page.locator('nx-bascula-variantes table')).toBeVisible({ timeout: 60_000 })
  await expect(page.getByTestId('edita-bascula')).toHaveCount(0)
  await expect(page.getByTestId('pedido-minimo-editar')).toHaveCount(0)
})
