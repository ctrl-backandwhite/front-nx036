import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

import { cabecerasDeSesion } from '../util/sesion'
import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * La sesión vive en el servidor: el navegador no guarda ningún testigo y, al salir o al cerrarla desde otro
 * dispositivo, la cookie copiada deja de valer.
 *
 * <p>Qué se rompería: un testigo de vuelta en `localStorage` se lo lleva cualquier script inyectado, y un «cerrar
 * sesión» que solo borrase la cookie dejaría viva la copia de quien la hubiera robado.
 */
async function loQueGuardaElNavegador(page: Page): Promise<string> {
  return page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]))
}

/**
 * Si quien pregunta tiene sesión. Se mira el CUERPO: sin sesión `/api/me` responde 200 vacío a propósito, así que
 * mirar solo el código daba por viva una sesión cerrada.
 */
async function dentro(peticion: APIRequestContext): Promise<boolean> {
  const r = await peticion.get(`${BASE}/api/me`)
  return r.status() === 200 && (await r.text()).includes('"email"')
}

test.describe('Sesión en el servidor', () => {
  test.setTimeout(180_000)

  test.beforeEach(async ({ page }) => {
    await consienteCookies(page)
    await ponElIdioma(page, 'es')
  })

  test('entrar no deja ningún testigo en el navegador, y salir mata también la cookie copiada', async ({ page, browser }) => {
    const violaciones: string[] = []
    page.on('console', (m) => {
      if (/content security policy/i.test(m.text())) violaciones.push(m.text())
    })
    await entra(page)

    const guardado = await loQueGuardaElNavegador(page)
    expect(guardado, 'hay un JWT al alcance de la página').not.toMatch(/eyJ[\w-]{10,}\./)
    expect(guardado, 'la credencial de sesión es legible').not.toContain('nx_sesion')
    expect(await dentro(page.request), 'no ha entrado').toBe(true)
    await page.reload()
    expect(await dentro(page.request), 'al recargar sigue dentro').toBe(true)

    const copia = await browser.newContext({ storageState: await page.context().storageState() })
    try {
      expect(await dentro(copia.request), 'la copia vale mientras la sesión vive').toBe(true)
      await page.goto(`${BASE}/`, { waitUntil: 'load' })
      await expect(async () => {
        // En escritorio está en el menú de la cuenta; en móvil, solo en el cajón de navegación.
        const salir = page.getByText('Cerrar sesión', { exact: true }).filter({ visible: true }).first()
        if (!(await salir.isVisible())) {
          const cuenta = page.locator('.dropdown.sm\\:block > button').first()
          const menu = page.getByRole('button', { name: 'Menú', exact: true })
          await ((await cuenta.isVisible()) ? cuenta : menu).click({ timeout: 3_000 })
        }
        await salir.click({ timeout: 3_000 })
      }).toPass({ timeout: 60_000 })
      await expect.poll(() => dentro(page.request), { timeout: 20_000 }).toBe(false)
      expect(await dentro(copia.request), 'la cookie copiada sigue viva').toBe(false)
    } finally {
      await copia.close()
    }
    expect(violaciones, 'la política de contenido bloquea algo').toEqual([])
  })

  test('cerrar la sesión de otro dispositivo la corta en el acto y no toca la propia', async ({ page, browser }) => {
    await entra(page)
    const otro = await browser.newContext()
    try {
      const otraPestana = await otro.newPage()
      await consienteCookies(otraPestana)
      await entra(otraPestana)
      const suyas = await (await otraPestana.request.get(`${BASE}/api/me/sessions`)).json() as { id: string; current?: boolean }[]
      const suya = suyas.find((s) => s.current)
      expect(suya, 'la API no dice cuál es la sesión actual').toBeTruthy()

      const r = await page.request.post(`${BASE}/api/me/sessions/${suya?.id}/revoke`, { headers: (await cabecerasDeSesion(page)) ?? {} })
      expect(r.ok(), `no se pudo cerrar la otra sesión: ${r.status()}`).toBe(true)

      await expect.poll(() => dentro(otraPestana.request), { timeout: 20_000 }).toBe(false)
      expect(await dentro(page.request), 'se ha cerrado también la propia').toBe(true)
    } finally {
      await otro.close()
    }
  })
})
