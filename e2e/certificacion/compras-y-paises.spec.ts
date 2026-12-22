import { expect, test, type Page } from '@playwright/test'

import { cabecerasDeSesion } from '../util/sesion'
import { BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación (22-dic-2026, web alpha.16 y backend alpha.17): Compras agrupada por comprador, el filtro por país del
 * catálogo según el entorno, y los países editables desde la ficha.
 *
 * <pre>
 * CERT_BASE=… CERT_EMAIL=&lt;admin&gt; CERT_PASS=… CERT_SLUG=&lt;producto&gt; [CERT_SOLO_LECTURA=1] \
 * npx playwright test --config e2e/playwright.config.ts compras-y-paises
 * </pre>
 *
 * <p>Con `CERT_SOLO_LECTURA` (PRO) el editor de países se abre pero no guarda nada. En PRE se guarda y al terminar el
 * producto queda como estaba. Ninguna compra se avanza.
 */
const SLUG = process.env['CERT_SLUG'] ?? ''
const SOLO_LECTURA = process.env['CERT_SOLO_LECTURA'] === '1'
/** En PRO el filtro está apagado; en el resto, encendido. */
const CON_FILTRO = BASE !== 'https://nx036.com'
const CAPTURAS = `e2e/resultados/compras-y-paises/${CON_FILTRO ? 'pre' : 'pro'}`

interface Compra { id: string; orderNumber: string; buyerId?: string; buyerName?: string; buyerEmail?: string; buyerPurchases?: number }
interface Pagina<T> { items: T[]; totalElements: number }

async function abre(page: Page, ruta: string) {
  await page.goto(`${BASE}${ruta}`, { waitUntil: 'load' })
  await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
}

async function lee<T>(page: Page, ruta: string): Promise<T> {
  const r = await page.request.get(`${BASE}${ruta}`, { headers: (await cabecerasDeSesion(page))! })
  expect(r.ok(), `${ruta}: ${r.status()}`).toBe(true)
  return (await r.json()) as T
}

const sinBarraHorizontal = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)

for (const [nombre, viewport] of [
  ['escritorio', { width: 1500, height: 1000 }],
  ['movil', { width: 390, height: 844 }],
] as const) {
  test.describe(nombre, () => {
    test.describe.configure({ timeout: 360_000 })
    test.use({ viewport })

    test('compras por comprador, filtro por país y países desde la ficha', async ({ page }) => {
      expect(SLUG, 'falta CERT_SLUG').toBeTruthy()
      await consienteCookies(page)
      await entra(page)
      await ponElIdioma(page, 'es')

      await test.step('Compras dice de quién es cada pedido', async () => {
        const cola = await lee<Pagina<Compra>>(page, '/api/admin/purchases?size=25')
        expect(cola.items.length, 'sin compras no se certifica nada').toBeGreaterThan(0)
        const duenos = cola.items.map((c) => c.buyerId)
        const cambios = duenos.filter((d, i) => i === 0 || d !== duenos[i - 1]).length
        expect(cambios, 'cada comprador sale una sola vez').toBe(new Set(duenos).size)

        await abre(page, '/admin/purchases')
        const bloques = page.getByTestId('comprador')
        await expect(bloques).toHaveCount(new Set(duenos).size, { timeout: 60_000 })
        const primera = cola.items[0]
        await expect(bloques.first()).toContainText(primera.buyerName ?? primera.buyerEmail!)
        await expect(bloques.first()).toContainText(primera.buyerEmail!)
        await expect(bloques.first()).toContainText(primera.orderNumber)
        expect(await sinBarraHorizontal(page), 'cabe a lo ancho').toBe(true)
        await bloques.first().scrollIntoViewIfNeeded()
        await page.screenshot({ path: `${CAPTURAS}/${nombre}-compras.png` })

        await page.getByPlaceholder(/Buscar por comprador/).fill(primera.buyerEmail!)
        await expect(bloques).toHaveCount(1, { timeout: 30_000 })
        await expect(bloques.first()).toContainText(primera.buyerEmail!)
        await page.getByPlaceholder(/Buscar por comprador/).fill('nadie-con-este-nombre')
        await expect(bloques).toHaveCount(0, { timeout: 30_000 })
      })

      await test.step(CON_FILTRO ? 'el filtro por país sigue' : 'sin filtro por país', async () => {
        const total = async () => {
          const contador = page.getByTestId('contador-del-catalogo')
          await expect(contador).toContainText(/\d/, { timeout: 60_000 })
          return Number((await contador.innerText()).replace(/\D/g, ''))
        }
        const pedidas: string[] = []
        page.on('request', (r) => pedidas.push(r.url()))
        await abre(page, '/catalog')
        const todos = await total()
        pedidas.length = 0
        await abre(page, '/catalog?pais=ES')
        const conPais = await total()
        await page.screenshot({ path: `${CAPTURAS}/${nombre}-catalogo.png` })
        if (CON_FILTRO) {
          expect(conPais).toBeLessThan(todos)
        } else {
          expect(conPais, '«?pais=» no recorta el catálogo').toBe(todos)
          expect(pedidas.filter((u) => /stockCountry=|stock-countries/.test(u))).toEqual([])
          await abre(page, '/catalog?pais=ES&hasVideo=1')
          expect(await total(), 'el resto de filtros sigue valiendo').toBeLessThan(todos)
        }
      })

      await test.step('los países se editan desde la ficha', async () => {
        await abre(page, `/catalog/${SLUG}`)
        const linea = page.getByTestId('esta-en')
        await expect(linea).toBeVisible({ timeout: 60_000 })
        const id = (await lee<{ id: string }>(page, `/api/catalog/products/${SLUG}?lang=es`)).id
        const guardados = async () =>
          (await lee<{ stockCountries: string[] }>(page, `/api/admin/catalog/products/${id}?lang=es`)).stockCountries
        const antes = await guardados()

        const editor = page.getByTestId('editor-de-paises')
        const abreEditor = async () => {
          await page.getByTestId('edita-paises').click()
          await expect(editor).toBeVisible({ timeout: 30_000 })
        }
        const guarda = async (paises: number) => {
          await editor.getByRole('button', { name: 'Guardar' }).click()
          await expect(editor).toHaveCount(0, { timeout: 30_000 })
          expect(await guardados()).toHaveLength(paises)
        }

        await abreEditor()
        await expect(page.getByTestId('paises-marcados')).toHaveText(`${antes.length} / 249`)
        expect(await sinBarraHorizontal(page), 'cabe a lo ancho').toBe(true)
        await page.screenshot({ path: `${CAPTURAS}/${nombre}-editor.png` })
        if (SOLO_LECTURA) {
          await editor.getByRole('button', { name: 'Cancelar' }).click()
          await expect(editor).toHaveCount(0)
          expect(await guardados()).toEqual(antes)
          return
        }

        try {
          await editor.getByRole('button', { name: 'Marcar todos' }).click()
          await guarda(249)
          await expect(linea).toContainText('Todos los países')

          await abreEditor()
          await editor.getByRole('button', { name: 'Quitar todos' }).click()
          await guarda(0)
          await expect(linea).toContainText('—')

          await abreEditor()
          for (const pais of ['España', 'Italia']) {
            await editor.getByRole('searchbox').fill(pais)
            await editor.locator(`input[value=${pais === 'España' ? 'ES' : 'IT'}]`).check()
          }
          await guarda(2)
          await abre(page, `/catalog/${SLUG}`)
          await expect(linea).toContainText('España', { timeout: 60_000 })
          await expect(linea).toContainText('Italia')
        } finally {
          const r = await page.request.put(`${BASE}/api/admin/catalog/products/${id}?lang=es`, {
            headers: (await cabecerasDeSesion(page))!,
            data: { stockCountries: antes },
          })
          expect(r.ok(), 'el producto vuelve a como estaba').toBe(true)
        }
        expect(await guardados()).toEqual(antes)
      })
    })
  })
}
