import { expect, test } from '@playwright/test'

import { BASE, ponElIdioma } from './sesion-certificada'

/**
 * Enviar un formulario antes de que la página responda no puede dejar lo escrito en la dirección.
 *
 * <p>Se corta el JavaScript, que es el mismo hueco pero para siempre: solo queda lo que hace el navegador por su cuenta.
 * El 24-dic-2026, con una red inestable, el acceso acabó en `/login?…contrasena=…`, y así quedó en el registro de nginx.
 */
const TESTIGO = 'dato-que-no-debe-salir'

for (const ruta of ['/login', '/password-reset', '/register', '/contact']) {
  test(`${ruta}: sin JavaScript, ni el botón ni Intro sacan lo escrito`, async ({ page }) => {
    await page.route(/\.js(\?|$)/, r => r.abort())
    const pedidas: string[] = []
    page.on('request', r => pedidas.push(r.url()))
    await page.goto(`${BASE}${ruta}`, { waitUntil: 'domcontentloaded' })

    const formulario = page.locator('main form, form').filter({ has: page.locator('input[type="email"]') }).first()
    await formulario.locator('input[type="email"]').first().fill(`${TESTIGO}@example.com`)
    const clave = formulario.locator('input[type="password"]')
    if (await clave.count()) await clave.first().fill(TESTIGO)

    await formulario.locator('input[type="email"]').first().press('Enter')
    await page.waitForTimeout(1_000)
    const boton = formulario.locator('button[type="submit"]')
    if (await boton.count()) await boton.first().click({ force: true, timeout: 3_000 }).catch(() => undefined)
    await page.waitForTimeout(1_000)

    expect([page.url(), ...pedidas].filter(u => u.includes(TESTIGO))).toEqual([])
  })
}

/** La otra mitad: con la página cargada el botón se activa. Con otro idioma no se hidrata, se vuelve a pintar. */
for (const idioma of ['es', 'de']) {
  for (const ruta of ['/login', '/password-reset', '/activate']) {
    test(`${ruta} en «${idioma}»: llega desactivado y se activa al cargar`, async ({ page }) => {
      const servido = await (await page.request.get(`${BASE}${ruta}`)).text()
      expect(servido).toMatch(/<button[^>]*type="submit"[^>]*disabled/)
      await ponElIdioma(page, idioma)
      await page.goto(`${BASE}${ruta}`, { waitUntil: 'domcontentloaded' })
      await expect(page.locator('form button[type="submit"]').first()).toBeEnabled({ timeout: 30_000 })
    })
  }
}
