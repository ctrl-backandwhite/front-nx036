import { expect, test, type Page } from '@playwright/test'

import { cabecerasDeSesion } from '../util/sesion'
import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación (29-dic-2026, web alpha.24 y backend alpha.34): juntar en un paquete los pedidos de un comprador.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=&lt;admin&gt; CERT_PASS=… CERT_COMPRADOR=&lt;correo&gt; [CERT_APAGADO=1] \
 * npx playwright test --config e2e/playwright.config.ts envio-conjunto
 * </pre>
 *
 * <p>Junta los pedidos de la primera propuesta y los vuelve a separar. NO avanza ninguna compra ni emite guías. Con
 * `CERT_APAGADO` (PRO) comprueba que no se propone nada y que juntar se rechaza.
 */
const COMPRADOR = process.env['CERT_COMPRADOR'] ?? ''
const APAGADO = process.env['CERT_APAGADO'] === '1'
const CAPTURAS = `e2e/resultados/envio-conjunto/${APAGADO ? 'pro' : 'pre'}`
const RUTA = '/api/admin/purchases/joint-shipments'

interface Grupo { orders: { orderId: string; orderNumber: string }[]; status: string }
interface Envios { enabled: boolean; proposals: Grupo[]; joined: Grupo[]; splits: unknown[] }
interface Cola { items: { orderId: string }[] }

async function lee<T>(page: Page, ruta: string): Promise<T> {
  const r = await page.request.get(`${BASE}${ruta}`, { headers: (await cabecerasDeSesion(page))! })
  expect(r.ok(), `${ruta}: ${r.status()}`).toBe(true)
  return (await r.json()) as T
}

const importe = (texto: string, rotulo: string) =>
  Number(new RegExp(`${rotulo}:\\s*([\\d.]+,\\d{2})`).exec(texto)?.[1].replace('.', '').replace(',', '.'))

const sinBarraHorizontal = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)

for (const [nombre, viewport] of [
  ['escritorio', { width: 1500, height: 1000 }],
  ['movil', { width: 390, height: 844 }],
] as const) {
  test.describe(nombre, () => {
    test.describe.configure({ timeout: 360_000 })
    test.use({ viewport })

    test('juntar y separar pedidos desde la cola de compras', async ({ page }) => {
      await consienteCookies(page)
      await entra(page)
      await ponElIdioma(page, 'es')
      const cola = await lee<Cola>(page, `/api/admin/purchases?size=25&search=${encodeURIComponent(COMPRADOR)}`)
      const ids = [...new Set(cola.items.map((c) => c.orderId))]
      const envios = () => lee<Envios>(page, `${RUTA}?orderIds=${ids.join(',')}`)

      if (APAGADO) {
        const estado = ids.length ? await envios() : { enabled: false, proposals: [] }
        expect(estado).toMatchObject({ enabled: false, proposals: [] })
        await page.goto(`${BASE}/admin/purchases`, { waitUntil: 'load' })
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 60_000 })
        await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
        await expect(page.getByTestId('envio-conjunto')).toHaveCount(0)
        const rechazo = await page.request.post(`${BASE}${RUTA}/join`, {
          headers: (await cabecerasDeSesion(page))!,
          data: { orderIds: ['00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002'] },
        })
        expect(rechazo.ok()).toBe(false)
        await page.screenshot({ path: `${CAPTURAS}/${nombre}-apagado.png`, fullPage: true })
        return
      }

      const antes = await envios()
      expect(antes.enabled).toBe(true)
      expect(antes.proposals.length, 'sin propuestas no se certifica nada').toBeGreaterThan(0)
      const grupo = antes.proposals[0]
      const numeros = grupo.orders.map((o) => o.orderNumber).join(' + ')

      await page.goto(`${BASE}/admin/purchases`, { waitUntil: 'load' })
      await page.getByPlaceholder(/Buscar por comprador/).fill(COMPRADOR)
      const tarjeta = page.getByTestId('envio-conjunto').filter({ hasText: numeros })
      await expect(tarjeta).toBeVisible({ timeout: 60_000 })
      await expect(tarjeta).toContainText(`Estos ${grupo.orders.length} pedidos caben en un paquete`)
      const texto = await tarjeta.innerText()
      // Contra la propia tarjeta y no contra la llamada de arriba: tras cambiar el tipo de cambio, dos réplicas
      // pueden dar céntimos distintos durante cinco minutos.
      const [separado, junto, ahorro] = ['Por separado', 'Juntos', 'Ahorro'].map((rotulo) => importe(texto, rotulo))
      expect(Math.abs(separado - junto - ahorro), `${separado} − ${junto} ≠ ${ahorro}`).toBeLessThan(0.02)
      expect(ahorro).toBeGreaterThan(0)
      expect(await sinBarraHorizontal(page), 'cabe a lo ancho').toBe(true)
      await tarjeta.scrollIntoViewIfNeeded()
      await page.screenshot({ path: `${CAPTURAS}/${nombre}-propuesta.png` })

      await tarjeta.getByRole('button', { name: 'Juntar' }).click()
      await expect(tarjeta).toContainText('a la espera de la guía', { timeout: 60_000 })
      await expect(tarjeta.getByRole('button', { name: 'Juntar' })).toHaveCount(0)
      expect((await envios()).joined.map((g) => g.status)).toContain('JOINED')
      await page.screenshot({ path: `${CAPTURAS}/${nombre}-juntos.png` })
      console.log(`JUNTOS ${grupo.orders.map((o) => o.orderId).join(',')}`)

      if (process.env['CERT_DEJA_JUNTOS'] === '1') {
        return
      }
      await tarjeta.getByRole('button', { name: 'Enviar por separado' }).click()
      const dialogo = page.getByRole('dialog').or(page.getByRole('alertdialog')).last()
      await expect(dialogo).toContainText('no se volverá a proponer')
      await page.screenshot({ path: `${CAPTURAS}/${nombre}-separar.png` })
      await dialogo.getByRole('button').last().click()
      await expect(tarjeta).toHaveCount(0, { timeout: 60_000 })
      const despues = await envios()
      const siguen = [...despues.proposals, ...despues.joined].flatMap((g) => g.orders.map((o) => o.orderNumber))
      for (const o of grupo.orders) {
        expect(siguen, 'separado no se vuelve a proponer').not.toContain(o.orderNumber)
      }
    })
  })
}
