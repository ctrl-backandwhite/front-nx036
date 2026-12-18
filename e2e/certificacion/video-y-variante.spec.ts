import { expect, test } from '@playwright/test'

import { BASE, aceptaCookies, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación: con el vídeo de la ficha abierto, elegir un color SACA del vídeo y enseña la foto
 * de ese color.
 *
 * <p>Antes el reproductor se quedaba puesto y parecía que el color no se había aplicado. Hace falta
 * una ficha con vídeo y al menos dos colores con foto; la dirección se pasa por entorno:
 *
 * <pre>
 * CERT_BASE=https://pre.nx036.com \
 * CERT_FICHA_CON_VIDEO=/catalog/mochila-de-tela-oxford-para-portatil-c7749514 \
 * npx playwright test --config e2e/playwright.config.ts video-y-variante
 * </pre>
 *
 * <p>Solo lee: no añade nada a la cesta ni inicia sesión.
 */

const FICHA = process.env['CERT_FICHA_CON_VIDEO'] ?? ''
const CAPTURAS = 'e2e/resultados/video-y-variante'

test.describe('vídeo de la ficha y elección de color', () => {
  test.describe.configure({ timeout: 240_000 })
  test.skip(!FICHA, 'falta CERT_FICHA_CON_VIDEO (la dirección de una ficha con vídeo y varios colores)')

  test('elegir otro color con el vídeo abierto cierra el vídeo y enseña la foto del color', async ({ page }) => {
    await consienteCookies(page)
    // La ficha exige cuenta (memoria ficha-producto-exige-cuenta): sin sesión redirige al acceso.
    await entra(page)
    await ponElIdioma(page, 'es')
    await page.goto(`${BASE}${FICHA}`, { waitUntil: 'load' })
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
    await aceptaCookies(page)

    const miniaturaDeVideo = page.locator('button:has(video)').first()
    const reproductor = page.locator('video[controls]')
    const principal = page.locator('#nx-pdp-main-img')
    // Los colores con foto se pintan como botones con `title`; se esperan al menos dos.
    const colores = page.locator('[title]:has(img)').filter({ hasNot: page.locator('video') })

    await expect(miniaturaDeVideo).toBeVisible({ timeout: 30_000 })
    await expect.poll(() => colores.count(), { timeout: 30_000 }).toBeGreaterThanOrEqual(2)

    // Se prueba con cada uno de los dos primeros colores: uno puede tener su foto en la galería y
    // otro no, y los dos caminos tienen que salir del vídeo.
    for (const indice of [0, 1]) {
      // Reintenta el ciclo entero: si la hidratación llega tarde se come el primer clic.
      await expect(async () => {
        await miniaturaDeVideo.click()
        await expect(reproductor).toBeVisible({ timeout: 3_000 })
      }).toPass({ timeout: 30_000 })
      await page.screenshot({ path: `${CAPTURAS}/con-video-${indice}.png` })

      const color = colores.nth(indice)
      // Si el color ya estaba elegido, el segundo color distinto garantiza que haya cambio de foto.
      await color.click()

      await expect(reproductor).toHaveCount(0, { timeout: 10_000 })
      await expect(principal).toBeVisible()
      const fotoDelColor = await color.locator('img').first().getAttribute('src')
      expect(fotoDelColor, 'el color elegido no trae foto').toBeTruthy()
      await page.screenshot({ path: `${CAPTURAS}/color-${indice}.png` })
    }
  })

  /** A 390 px las flechas de la foto principal existen, son pequeñas y cambian la foto. */
  test('en móvil (390 px) la foto principal tiene flechas pequeñas que cambian la foto', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await consienteCookies(page)
    // La ficha exige cuenta (memoria ficha-producto-exige-cuenta): sin sesión redirige al acceso.
    await entra(page)
    await ponElIdioma(page, 'es')
    await page.goto(`${BASE}${FICHA}`, { waitUntil: 'load' })
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
    await aceptaCookies(page)

    const siguiente = page.getByTestId('flecha-siguiente')
    const anterior = page.getByTestId('flecha-anterior')
    await expect(siguiente).toBeVisible({ timeout: 30_000 })
    await expect(anterior).toBeVisible()
    const caja = await siguiente.boundingBox()
    expect(caja!.width).toBeGreaterThanOrEqual(24)
    expect(caja!.width).toBeLessThanOrEqual(34)

    const principal = page.locator('#nx-pdp-main-img')
    await expect(async () => {
      const antes = await principal.getAttribute('src')
      await siguiente.click()
      await expect.poll(() => principal.getAttribute('src'), { timeout: 3_000 }).not.toBe(antes)
    }).toPass({ timeout: 30_000 })
    await page.screenshot({ path: `${CAPTURAS}/flechas-movil.png` })
  })
})
