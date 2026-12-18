import { expect, test } from '@playwright/test'

import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación de «SIN DESCARGA DE DATOS» (18-dic-2026) contra un entorno real.
 *
 * <p>El titular quitó del perfil la opción «Descargar mis datos (JSON)». Lo que se afirma:
 *   PERFIL     la zona de peligro ya no ofrece la descarga y sigue ofreciendo eliminar la cuenta.
 *   POLÍTICA   la privacidad y la página de borrado no prometen una descarga en JSON y remiten al correo,
 *              en español y en inglés (los ocho idiomas los cubre la prueba unitaria y la API).
 */
test.describe('Sin descarga de datos en el perfil', () => {
  test.describe.configure({ timeout: 240_000 })

  test('el perfil no ofrece la descarga y la política remite al correo', async ({ page }) => {
    await consienteCookies(page)
    await entra(page)
    await ponElIdioma(page, 'es')

    await page.goto(`${BASE}/profile?section=danger`, { waitUntil: 'load' })
    const zona = page.getByRole('heading', { name: /zona de peligro/i })
    await expect(zona).toBeVisible({ timeout: 60_000 })
    await expect(page.getByRole('button', { name: /eliminar cuenta/i })).toBeVisible()
    await expect(page.getByText(/descargar mis datos/i)).toHaveCount(0)
    await expect(page.getByRole('button', { name: /descargar en json/i })).toHaveCount(0)

    for (const [ruta, idioma, correo] of [
      ['/legal/privacy', 'es', /para pedir una copia de tus datos/i],
      ['/legal/account-deletion', 'es', /pídela antes escribiendo a support@nx036\.com/i],
    ] as const) {
      await page.goto(`${BASE}${ruta}?r=${Date.now()}`, { waitUntil: 'load' })
      await expect(page.getByText(correo).first(), `${ruta} ${idioma}`).toBeVisible({ timeout: 60_000 })
      await expect(page.locator('main')).not.toContainText('JSON')
    }

    await ponElIdioma(page, 'en')
    await page.goto(`${BASE}/legal/privacy?r=${Date.now()}`, { waitUntil: 'load' })
    await expect(page.getByText(/to request a copy of your data/i).first()).toBeVisible({ timeout: 60_000 })
    await expect(page.locator('main')).not.toContainText('JSON')
    await ponElIdioma(page, 'es')
  })
})
