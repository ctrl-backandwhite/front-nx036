import { expect, test, type Page } from '@playwright/test'

import { BASE, aceptaCookies, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación: un pedido de más de 150 € a la UE se paga dividido en paquetes (servidor 0.1.0-alpha.35), sin que el
 * comprador vea la división (web 0.1.0-alpha.28), y el «Descuento por tu compra» paga primero el arancel.
 *
 * <p><b>No escribe en la cesta ni crea pedidos</b>: la lectura de `/me/cart` se contesta con la línea de la prueba y sus
 * escrituras se rechazan. La cotización sí es la de verdad.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=… CERT_PASS=… CERT_VP_PRODUCTO=… CERT_VP_VARIANTE=… CERT_VP_CARO=… CERT_VP_CARO_VARIANTE=… \
 * npx playwright test --config e2e/playwright.config.ts pedido-en-varios-paquetes
 * </pre>
 */

const PRODUCTO = process.env['CERT_VP_PRODUCTO'] ?? 'a2dadbcd-46ee-4cc6-ad08-80db8727aad6'
const VARIANTE = process.env['CERT_VP_VARIANTE'] ?? 'adb1d7b9-5d95-4681-bd1c-732d9bcbf4e6'
/** Un artículo que él solo pasa del límite de un paquete. */
const CARO = process.env['CERT_VP_CARO'] ?? 'a32a7382-3d30-42d0-a65e-aefc99ef5b48'
const CARO_VARIANTE = process.env['CERT_VP_CARO_VARIANTE'] ?? '1ec9ebbb-fae4-403c-83e8-9bab751f71bb'
const CAPTURAS = 'e2e/resultados/pedido-en-varios-paquetes'

const centimos = (texto: string): number => {
  const cifra = texto.replace('−', '-').match(/-?[\d.]+,\d{2}/)
  return cifra ? Math.round(Number(cifra[0].replace(/\./g, '').replace(',', '.')) * 100) : 0
}

async function pagoCon(page: Page, productId: string, variantId: string, quantity: number): Promise<void> {
  await consienteCookies(page)
  await entra(page)
  await ponElIdioma(page, 'es')
  await page.route('**/api/me/cart**', async (ruta) => {
    if (ruta.request().method() !== 'GET') {
      return ruta.fulfill({ status: 503, body: '' })
    }
    return ruta.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        { productId, variantId, quantity, title: 'Producto de certificación', slug: 'certificacion', moq: 1 },
      ]),
    })
  })
  await page.goto(`${BASE}/checkout`, { waitUntil: 'load' })
  await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
  await aceptaCookies(page)
  // La dirección predeterminada de la cuenta puede ser de otro país: manda la de España.
  const espana = page.getByRole('radio', { name: /28001 · ES/ }).first()
  await espana.check({ timeout: 60_000 })
  await expect(page.getByTestId('desglose-en-espera')).toHaveCount(0, { timeout: 60_000 })
}

const importe = async (page: Page, id: string): Promise<number> => {
  const fila = page.getByTestId(id)
  return (await fila.count()) === 0 ? 0 : centimos(await fila.locator('> span').last().innerText())
}

test.describe('pedido en varios paquetes', () => {
  test.describe.configure({ timeout: 240_000 })

  for (const pantalla of [
    { nombre: 'escritorio', viewport: { width: 1400, height: 1000 } },
    { nombre: 'movil', viewport: { width: 390, height: 844 } },
  ]) {
    test.describe(pantalla.nombre, () => {
      test.use({ viewport: pantalla.viewport })

      for (const cantidad of [2, 8, 30]) {
        test(`${cantidad} unidades: la suma cuadra y el descuento paga antes el arancel`, async ({ page }) => {
          await pagoCon(page, PRODUCTO, VARIANTE, cantidad)
          await expect(page.getByTestId('desglose-aranceles')).toBeVisible({ timeout: 60_000 })
          await expect(page.getByTestId('iva-incluido').first()).toBeVisible()
          await page.screenshot({ path: `${CAPTURAS}/${pantalla.nombre}-${cantidad}.png`, fullPage: true })

          const subtotal = await importe(page, 'desglose-subtotal')
          const descuento = Math.abs(await importe(page, 'desglose-descuento-compra'))
          const envio = await importe(page, 'desglose-envio')
          const arancel = await importe(page, 'desglose-aranceles')
          const total = await importe(page, 'desglose-total')
          expect(subtotal).toBeGreaterThan(0)
          expect(subtotal - descuento + envio + arancel).toBe(total)
          expect(descuento > 0 && arancel > 0, 'descuento y arancel no se cobran a la vez').toBe(false)

          // Aunque salga en varios envíos, para quien compra es una sola compra (30-dic-2026).
          expect(await page.locator('nx-desglose-del-pedido').first().innerText()).not.toMatch(/paquetes|\d+ envíos/i)
          if (cantidad === 30) {
            await expect(page.getByTestId('confirmar-y-pagar').first()).toBeVisible()
          }
        })
      }

      test('un artículo que no cabe en ningún paquete se explica y no se deja pagar', async ({ page }) => {
        test.skip(!CARO, 'este catálogo no tiene ningún artículo que pase del límite')
        await pagoCon(page, CARO, CARO_VARIANTE, 1)
        await expect(page.getByText('Uno de tus artículos, él solo, llega al límite').first()).toBeVisible({
          timeout: 60_000,
        })
        const pagar = page.getByTestId('confirmar-y-pagar').first()
        if (await pagar.count()) {
          await expect(pagar).toBeDisabled()
        }
        await page.screenshot({ path: `${CAPTURAS}/${pantalla.nombre}-no-cabe.png`, fullPage: true })
      })
    })
  }
})
