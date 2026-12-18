import { expect, test, type Page } from '@playwright/test'

import { BASE, aceptaCookies, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación: elegir un color pulsando SU FOTO en la galería elige ese color, y es el que va a la
 * cesta.
 *
 * <p>Caso del titular (18-dic-2026): añadió una camiseta blanca y luego «la negra» pulsando la foto
 * negra de la galería. La foto grande cambió, el selector se quedó en «Blanco» y a la cesta fueron dos
 * blancas. Con las muestras de color ya funcionaba.
 *
 * <pre>
 * CERT_BASE=https://pre.nx036.com CERT_EMAIL=… CERT_PASS=… \
 * CERT_FICHA_COLORES=/catalog/camiseta-fina-de-algodon-de-manga-larga-da0a6501 \
 * npx playwright test --config e2e/playwright.config.ts variante-por-foto
 * </pre>
 *
 * <p><b>No escribe en la cesta</b>: las escrituras de `/me/cart` se interceptan, se apuntan y se
 * contestan con un error, así que lo que se comprueba es lo que la web ENVIARÍA.
 */

const FICHA = process.env['CERT_FICHA_COLORES'] ?? '/catalog/camiseta-fina-de-algodon-de-manga-larga-da0a6501'
const CAPTURAS = 'e2e/resultados/variante-por-foto'

interface LineaEnviada {
  readonly variantId?: string
  readonly sku?: string
  readonly variantLabel?: string
}

async function capturaLaCesta(page: Page): Promise<LineaEnviada[]> {
  const enviadas: LineaEnviada[] = []
  await page.route('**/api/me/cart**', async (ruta) => {
    if (ruta.request().method() === 'GET') {
      return ruta.continue()
    }
    enviadas.push(JSON.parse(ruta.request().postData() ?? '{}') as LineaEnviada)
    return ruta.fulfill({ status: 503, body: '' })
  })
  return enviadas
}

test.describe('elegir un color por su foto de la galería', () => {
  test.describe.configure({ timeout: 240_000 })
  test.use({ viewport: { width: 1600, height: 1000 } })

  test('la foto de otro color lo elige y es el que se envía a la cesta', async ({ page }) => {
    await consienteCookies(page)
    await entra(page)
    await ponElIdioma(page, 'es')
    const enviadas = await capturaLaCesta(page)
    await page.goto(`${BASE}${FICHA}`, { waitUntil: 'load' })
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
    await aceptaCookies(page)

    const bloqueColor = page.locator('[data-bloque="color"]')
    const rotulo = bloqueColor.locator('strong').first()
    const muestras = bloqueColor.locator('button[title]:has(img)')
    const anadir = page.getByRole('button', { name: 'Añadir al carrito' }).first()
    const unaTalla = async () => {
      const talla = page.locator('[data-bloque="talla"]')
      if (await talla.count()) {
        await talla.getByRole('button', { name: 'Siguiente' }).first().click()
      }
    }
    await expect.poll(() => muestras.count(), { timeout: 30_000 }).toBeGreaterThanOrEqual(2)

    // Color A: por la muestra, que es el camino que ya funcionaba.
    const colorA = (await muestras.nth(0).getAttribute('title'))!
    await expect(async () => {
      await muestras.nth(0).click()
      await expect(rotulo).toHaveText(colorA, { timeout: 2_000 })
    }).toPass({ timeout: 30_000 })
    await unaTalla()
    await anadir.click()
    await expect.poll(() => enviadas.length, { timeout: 15_000 }).toBeGreaterThanOrEqual(1)
    expect(enviadas[0].variantLabel).toContain(colorA)
    // La cesta puede reintentar la escritura rechazada: lo nuevo es lo que llegue a partir de aquí.
    const antes = enviadas.length

    // Color B: el primero, distinto de A, cuya foto está en la tira de miniaturas.
    let colorB = ''
    let miniatura = page.locator('nada')
    for (let i = 1; i < (await muestras.count()); i++) {
      const src = await muestras.nth(i).locator('img').getAttribute('src')
      const candidata = page.locator(`nx-galeria-ficha .w-20 > button:has(img[src="${src}"])`).first()
      if (src && (await candidata.count())) {
        colorB = (await muestras.nth(i).getAttribute('title'))!
        miniatura = candidata
        break
      }
    }
    expect(colorB, 'la ficha necesita un segundo color con su foto en la galería').not.toBe('')

    await miniatura.click()
    await expect(rotulo).toHaveText(colorB)
    await page.screenshot({ path: `${CAPTURAS}/foto-de-${colorB}.png` })
    await unaTalla()
    await anadir.click()
    await expect
      .poll(() => enviadas.slice(antes).find((l) => l.variantLabel?.includes(colorB))?.sku, { timeout: 15_000 })
      .toBeTruthy()
    const segunda = enviadas.slice(antes).find((l) => l.variantLabel?.includes(colorB))!
    expect(segunda.variantId).not.toBe(enviadas[0].variantId)
    console.log(`enviado: ${enviadas[0].variantLabel} (${enviadas[0].sku}) y ${segunda.variantLabel} (${segunda.sku})`)
    await page.screenshot({ path: `${CAPTURAS}/anadido-${colorB}.png` })
  })
})
