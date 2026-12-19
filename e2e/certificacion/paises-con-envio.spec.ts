import { expect, test, type Page } from '@playwright/test'

import { BASE, aceptaCookies, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación: en las direcciones, el desplegable de país solo ofrece los países a los que se envía
 * (19-dic-2026, petición del titular). Antes salían todos los del mundo.
 *
 * <pre>
 * CERT_BASE=https://pre.nx036.com CERT_EMAIL=… CERT_PASS=… \
 * npx playwright test --config e2e/playwright.config.ts paises-con-envio
 * </pre>
 *
 * <p><b>Solo lee.</b> El checkout necesita algo en la cesta: se le CONTESTA la lectura de la cesta con
 * una línea de prueba en vez de añadirla, y no se guarda ninguna dirección.
 */

const LINEA_DE_PRUEBA = {
  productId: 'f2f8e303-367e-42e1-a317-f0ab8a26535c',
  variantId: 'f873878c-819b-42b9-aea6-08f98fb34e33',
  sku: '5055078648301',
  slug: 'camiseta-fina-de-algodon-de-manga-larga-da0a6501',
  title: 'Camiseta fina de algodón de manga larga',
  variantLabel: 'Blanco / M',
  quantity: 1,
  moq: 1,
  unitPriceSource: 6.68,
  sourceCurrency: 'EUR',
  unitPriceDisplay: 6.68,
  displayCurrency: 'EUR',
}

async function paisesConEnvio(page: Page): Promise<string[]> {
  const respuesta = await page.request.get(`${BASE}/api/shipping/countries`)
  const filas = (await respuesta.json()) as { countryCode: string }[]
  return filas.map((f) => f.countryCode.toUpperCase()).sort()
}

async function opcionesDelPais(page: Page): Promise<string[]> {
  const desplegable = page.getByRole('combobox', { name: 'País', exact: true }).first()
  await expect(desplegable).toBeVisible({ timeout: 30_000 })
  // La lista llega del servidor un instante después de pintarse el formulario.
  await expect
    .poll(async () => (await desplegable.locator('option').count()) - 1, { timeout: 30_000 })
    .toBeLessThan(60)
  const valores = await desplegable.locator('option').evaluateAll((os) =>
    os.map((o) => (o as HTMLOptionElement).value).filter(Boolean),
  )
  return valores.sort()
}

test.describe('país de la dirección: solo los que tienen envío', () => {
  test.describe.configure({ timeout: 240_000 })

  test.beforeEach(async ({ page }) => {
    await consienteCookies(page)
    await entra(page)
    await ponElIdioma(page, 'es')
  })

  test('en el checkout', async ({ page }, info) => {
    const esperados = await paisesConEnvio(page)
    expect(esperados.length).toBeGreaterThan(0)
    // Ni una escritura de cesta: la lectura se contesta con una línea de prueba y lo demás se corta.
    await page.route('**/api/me/cart**', (ruta) =>
      ruta.request().method() === 'GET'
        ? ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([LINEA_DE_PRUEBA]) })
        : ruta.fulfill({ status: 503, body: '' }),
    )
    await page.goto(`${BASE}/checkout`, { waitUntil: 'load' })
    await aceptaCookies(page)

    // Con direcciones guardadas el formulario está detrás de «Usar otra dirección»; sin ellas sale solo.
    // Las guardadas llegan un momento después de pintarse la página: hay que ESPERARLAS.
    const otra = page.getByText('Usar otra dirección')
    if (await otra.waitFor({ timeout: 20_000 }).then(() => true, () => false)) {
      await otra.click()
    }
    expect(await opcionesDelPais(page)).toEqual(esperados)
    await page.screenshot({ path: `e2e/resultados/paises-con-envio/checkout-${info.project.name}.png`, fullPage: true })
  })

  test('en Mis direcciones', async ({ page }, info) => {
    const esperados = await paisesConEnvio(page)
    await page.route('**/api/me/addresses**', (ruta) =>
      ruta.request().method() === 'GET' ? ruta.continue() : ruta.fulfill({ status: 503, body: '' }),
    )
    await page.goto(`${BASE}/addresses`, { waitUntil: 'load' })
    await aceptaCookies(page)
    await page.getByRole('button', { name: /Agregar (dirección|tu primera dirección)/ }).first().click()

    expect(await opcionesDelPais(page)).toEqual(esperados)
    await page.screenshot({ path: `e2e/resultados/paises-con-envio/direcciones-${info.project.name}.png` })
  })
})
