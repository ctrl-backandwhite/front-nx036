import { createHmac } from 'node:crypto'

import { expect, test, type Page } from '@playwright/test'

import { cabecerasDeSesion } from '../util/sesion'
import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * El segundo factor de punta a punta: se activa recién identificado, el acceso siguiente pide el código, uno malo no
 * entra, y no se quita sin la contraseña.
 */
function codigoDe(secreto: string, cuando = Date.now()): string {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const bits = [...secreto.replace(/[\s=]/g, '')].map((c) => abc.indexOf(c).toString(2).padStart(5, '0')).join('')
  const clave = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)))
  const contador = Buffer.alloc(8)
  contador.writeBigUInt64BE(BigInt(Math.floor(cuando / 30_000)))
  const h = createHmac('sha1', clave).update(contador).digest()
  const desde = h[h.length - 1] & 0xf
  return String((h.readUInt32BE(desde) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}

async function abreElPerfil(page: Page) {
  await page.goto(`${BASE}/profile?section=security`, { waitUntil: 'load' })
  await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined)
}

test('activar, entrar con código y desactivar', async ({ page, browser }) => {
  test.setTimeout(240_000)
  const clave = process.env['CERT_PASS'] ?? ''
  await consienteCookies(page)
  await ponElIdioma(page, 'es')
  await entra(page)
  await abreElPerfil(page)

  const interruptor = page.getByRole('switch', { name: /^(activar|desactivar)$/i }).first()
  const dialogo = page.getByRole('dialog')
  let activado = false
  try {
    await expect(async () => {
      if (!(await dialogo.isVisible())) await interruptor.click({ timeout: 3_000 })
      await expect(dialogo).toBeVisible({ timeout: 4_000 })
    }).toPass({ timeout: 40_000 })

    // Recién identificado no se vuelve a pedir la contraseña; pasado el cuarto de hora, sí.
    await expect(page.locator('#perfil-2fa-otp')).toBeVisible({ timeout: 15_000 })
    const secreto = (await dialogo.locator('span.font-mono').first().innerText()).trim()
    await page.locator('#perfil-2fa-otp').fill(codigoDe(secreto))
    await dialogo.getByRole('button', { name: 'Activar' }).click()
    await expect(dialogo.locator('pre')).toBeVisible({ timeout: 15_000 })
    activado = true
    expect((await dialogo.locator('pre').innerText()).trim().split(/\s+/).length, 'códigos de respaldo').toBe(10)

    const sinClave = await page.request.post(`${BASE}/api/me/2fa/disable`, {
      headers: (await cabecerasDeSesion(page)) ?? {}, data: { password: `${clave}x` },
    })
    expect(sinClave.ok(), 'se quita con una contraseña que no es').toBe(false)

    const nuevo = await browser.newContext()
    try {
      const otra = await nuevo.newPage()
      await consienteCookies(otra)
      await ponElIdioma(otra, 'es')
      await otra.goto(`${BASE}/login`, { waitUntil: 'load' })
      await otra.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined)
      const otp = otra.locator('input[autocomplete="one-time-code"]').first()
      await expect(async () => {
        await otra.locator('input[type="email"]').first().fill(process.env['CERT_EMAIL'] ?? '')
        await otra.locator('input[type="password"]').first().fill(clave)
        await otra.locator('button[type="submit"]').first().click()
        await expect(otp).toBeVisible({ timeout: 8_000 })
      }).toPass({ timeout: 60_000 })

      await otp.fill('000000')
      await otra.locator('button[type="submit"]').first().click()
      await expect(otra.getByRole('alert').first()).toBeVisible({ timeout: 10_000 })
      await expect(otra).toHaveURL(/\/login/)

      // El código del alta ya está gastado: se espera al siguiente intervalo.
      await otra.waitForTimeout(30_000 - (Date.now() % 30_000) + 1_000)
      await otp.fill(codigoDe(secreto))
      await otra.locator('button[type="submit"]').first().click()
      await expect(otra).not.toHaveURL(/\/login/, { timeout: 20_000 })
    } finally {
      await nuevo.close()
    }
  } finally {
    // La cuenta se reutiliza: con el segundo factor puesto, la siguiente certificación no podría entrar.
    if (activado) {
      const r = await page.request.post(`${BASE}/api/me/2fa/disable`, {
        headers: (await cabecerasDeSesion(page)) ?? {}, data: { password: clave },
      })
      expect(r.status(), 'no se pudo desactivar').toBe(204)
    }
  }
})
