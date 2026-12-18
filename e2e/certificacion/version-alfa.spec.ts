import { expect, test } from '@playwright/test'

import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación de la VERSIÓN ALFA en el pie (18-dic-2026): «v0.1.0-alpha.1» con la insignia «Alfa», visible en
 * escritorio y en móvil, sin desbordar a 390 px.
 */
test.describe('Versión alfa en el pie', () => {
  test.describe.configure({ timeout: 180_000 })

  for (const ancho of [1820, 390]) {
    test(`a ${ancho} px el pie enseña la versión y la insignia Alfa`, async ({ page }) => {
      await consienteCookies(page)
      await entra(page)
      await ponElIdioma(page, 'es')
      await page.setViewportSize({ width: ancho, height: 900 })
      await page.goto(`${BASE}/favorites?r=${Date.now()}`, { waitUntil: 'load' })
      const pie = page.locator('footer').last()
      await pie.scrollIntoViewIfNeeded()
      await expect(pie.getByText('v0.1.0-alpha.1')).toBeVisible({ timeout: 60_000 })
      await expect(pie.getByText(/^Alfa$/)).toBeVisible()
      const { scroll, cliente } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth, cliente: document.documentElement.clientWidth,
      }))
      expect(scroll, 'la página desborda en horizontal').toBeLessThanOrEqual(cliente)
    })
  }
})
