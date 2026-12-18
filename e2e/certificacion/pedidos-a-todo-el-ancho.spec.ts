import { expect, test, type Page } from '@playwright/test'

import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación de «MIS PEDIDOS AL ANCHO DE MIS FAVORITOS» (18-dic-2026), midiendo en el navegador.
 *
 *   ANCHO     la tarjeta de pedidos mide lo mismo que la de favoritos (los dos usan el ancho de la página).
 *   UNA FILA  en escritorio (1820 y 1280 px) todos los filtros comparten la misma línea.
 *   MÓVIL     a 390 px no hay desbordamiento horizontal.
 */

/** Las líneas distintas que ocupan los filtros: la parte de arriba de cada hijo de la barra, sin repetir. */
async function filasDeFiltros(page: Page): Promise<number> {
  const busqueda = page.locator('nx-filtros-de-pedidos nx-campo-busqueda').first()
  await busqueda.waitFor({ state: 'visible', timeout: 60_000 })
  return busqueda.evaluate((el) => {
    const fila = el.parentElement as HTMLElement
    // Por el CENTRO vertical y con tolerancia: el buscador y las fechas miden 4 px más que los desplegables,
    // y sus bordes superiores no coinciden aunque estén en la misma línea.
    const centros = Array.from(fila.children)
      .filter((h) => (h as HTMLElement).offsetParent !== null)
      .map((h) => { const b = h.getBoundingClientRect(); return b.top + b.height / 2 })
      .sort((a, b) => a - b)
    let filas = 0
    let ultimo = -Infinity
    for (const c of centros) {
      if (c - ultimo > 12) { filas++; ultimo = c }
    }
    return filas
  })
}

async function anchoDe(page: Page, ruta: string, selector: string): Promise<number> {
  await page.goto(`${BASE}${ruta}`, { waitUntil: 'load' })
  const caja = page.locator(selector).first()
  await caja.waitFor({ state: 'visible', timeout: 60_000 })
  return (await caja.boundingBox())?.width ?? 0
}

test.describe('Mis pedidos al ancho de la página', () => {
  test.describe.configure({ timeout: 240_000 })

  test.beforeEach(async ({ page }) => {
    await consienteCookies(page)
    await entra(page)
    await ponElIdioma(page, 'es')
  })

  for (const ancho of [1820, 1280]) {
    test(`a ${ancho} px los filtros van en una fila y el ancho es el de favoritos`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 1000 })
      const pedidos = await anchoDe(page, '/orders', '[data-testid="pedidos-listado"]')
      expect(await filasDeFiltros(page), `filas de filtros a ${ancho} px`).toBe(1)
      // El contenedor de la página de favoritos: el bloque que lleva su título.
      await page.goto(`${BASE}/favorites`, { waitUntil: 'load' })
      await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'visible', timeout: 60_000 })
      const favoritos = await page.evaluate(() =>
        (document.querySelector('h1')?.closest('.space-y-5') as HTMLElement | null)?.getBoundingClientRect().width ?? 0)
      console.log(`${ancho}px → pedidos ${pedidos} px, favoritos ${favoritos} px`)
      expect(Math.abs(pedidos - favoritos), 'pedidos y favoritos no miden lo mismo').toBeLessThan(2)
    })
  }

  test('a 390 px no hay desbordamiento horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${BASE}/orders`, { waitUntil: 'load' })
    // En móvil la barra arranca plegada: se abre con su botón, que es lo que haría quien quiere filtrar.
    const boton = page.locator('nx-barra-filtros button[aria-expanded]').first()
    await boton.waitFor({ state: 'visible', timeout: 60_000 })
    await boton.click()
    const { scroll, cliente } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth, cliente: document.documentElement.clientWidth,
    }))
    expect(scroll, 'la página desborda en horizontal a 390 px').toBeLessThanOrEqual(cliente)
    console.log(`390px → ${await filasDeFiltros(page)} filas de filtros, sin desbordar (${scroll}/${cliente})`)
  })
})
