import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

import { BASE, aceptaCookies, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación: países donde está físicamente cada producto (web 0.1.0-alpha.7, servidor 0.1.0-alpha.9+).
 *
 * <p>El país sirve SOLO para mostrar y filtrar: sin filtro el catálogo enseña todos los productos, igual que antes.
 * Escenario: el administrador asigna ES+CN al producto A y CN al B. En el catálogo, sin filtro salen todos (el mismo
 * total que antes); con España sale A y no B; con China salen los dos; la ficha de A muestra los países; el panel
 * enseña la columna y filtra.
 *
 * <pre>
 * CERT_BASE=https://pre.nx036.com CERT_EMAIL=&lt;admin&gt; CERT_PASS=… \
 * CERT_PAIS_A=&lt;uuid del producto A&gt; CERT_PAIS_B=&lt;uuid del producto B&gt; \
 * npx playwright test --config e2e/playwright.config.ts paises-del-producto
 * </pre>
 *
 * <p>La cuenta es de ADMINISTRADOR. La asignación se hace con la API del panel y el token de la sesión (el mismo que
 * usa la pantalla al guardar la edición rápida); al terminar se RESTAURAN los países que tenían A y B.
 */

const PRODUCTO_A = process.env['CERT_PAIS_A'] ?? ''
const PRODUCTO_B = process.env['CERT_PAIS_B'] ?? ''
const CAPTURAS = 'e2e/resultados/paises-del-producto'

interface FichaAdmin { id: string; slug: string; title: string; stockCountries?: string[] | null }
interface Pagina { items: { id: string; slug: string }[]; totalElements: number }

async function testigo(page: Page): Promise<string> {
  const valor = (await page.evaluate(() => window.localStorage.getItem('nx-access-token'))) ?? ''
  expect(valor, 'la sesión no dejó token').toBeTruthy()
  return valor
}

async function fichaAdmin(api: APIRequestContext, token: string, id: string): Promise<FichaAdmin> {
  const r = await api.get(`${BASE}/api/admin/catalog/products/${id}?lang=es`, { headers: { Authorization: `Bearer ${token}` } })
  expect(r.ok(), `ficha de admin ${id}: ${r.status()}`).toBe(true)
  return (await r.json()) as FichaAdmin
}

async function asigna(api: APIRequestContext, token: string, id: string, paises: string[]) {
  const r = await api.put(`${BASE}/api/admin/catalog/products/${id}?lang=es`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { stockCountries: paises },
  })
  expect(r.ok(), `asignar ${paises.join('+') || '(nada)'} a ${id}: ${r.status()}`).toBe(true)
}

async function listado(api: APIRequestContext, token: string, titulo: string, pais?: string): Promise<Pagina> {
  const parametros = new URLSearchParams({ q: titulo, size: '60', page: '0', lang: 'es' })
  if (pais) parametros.set('stockCountry', pais)
  const r = await api.get(`${BASE}/api/catalog/products?${parametros}`, { headers: { Authorization: `Bearer ${token}` } })
  expect(r.ok(), `listado ${pais ?? 'sin filtro'}: ${r.status()}`).toBe(true)
  return (await r.json()) as Pagina
}

async function totalSinFiltro(api: APIRequestContext, token: string): Promise<number> {
  const r = await api.get(`${BASE}/api/catalog/products?size=1&page=0&lang=es`, { headers: { Authorization: `Bearer ${token}` } })
  expect(r.ok()).toBe(true)
  return ((await r.json()) as Pagina).totalElements
}

test.describe('países donde está el producto', () => {
  test.describe.configure({ timeout: 360_000 })
  test.use({ viewport: { width: 1500, height: 1000 } })
  test.skip(!PRODUCTO_A || !PRODUCTO_B, 'faltan CERT_PAIS_A y CERT_PAIS_B')

  test('asignar ES+CN a A y CN a B: el filtro del catálogo, la ficha y el panel lo reflejan', async ({ page }) => {
    await consienteCookies(page)
    await entra(page)
    await ponElIdioma(page, 'es')
    const token = await testigo(page)
    const api = page.request

    const antesA = await fichaAdmin(api, token, PRODUCTO_A)
    const antesB = await fichaAdmin(api, token, PRODUCTO_B)
    const totalAntes = await totalSinFiltro(api, token)

    try {
      await asigna(api, token, PRODUCTO_A, ['ES', 'CN'])
      await asigna(api, token, PRODUCTO_B, ['CN'])

      // La lectura de admin devuelve lo asignado.
      expect((await fichaAdmin(api, token, PRODUCTO_A)).stockCountries?.slice().sort()).toEqual(['CN', 'ES'])
      expect((await fichaAdmin(api, token, PRODUCTO_B)).stockCountries).toEqual(['CN'])

      // Catálogo por API: sin filtro, el mismo total; con filtro, exactamente los asignados.
      expect(await totalSinFiltro(api, token), 'sin filtro el catálogo enseña todos').toBe(totalAntes)
      const tituloA = antesA.title
      const tituloB = antesB.title
      const ids = (p: Pagina) => p.items.map((i) => i.id)
      expect(ids(await listado(api, token, tituloA))).toContain(PRODUCTO_A)
      expect(ids(await listado(api, token, tituloB))).toContain(PRODUCTO_B)
      expect(ids(await listado(api, token, tituloA, 'ES'))).toContain(PRODUCTO_A)
      expect(ids(await listado(api, token, tituloB, 'ES')), 'B no está en España').not.toContain(PRODUCTO_B)
      expect(ids(await listado(api, token, tituloA, 'CN'))).toContain(PRODUCTO_A)
      expect(ids(await listado(api, token, tituloB, 'CN'))).toContain(PRODUCTO_B)

      // Catálogo en pantalla: el filtro «País» existe, ofrece España y China y viaja en la dirección como `pais`.
      await page.goto(`${BASE}/catalog?q=${encodeURIComponent(tituloA)}&pais=ES`, { waitUntil: 'load' })
      await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
      await aceptaCookies(page)
      const contador = page.getByTestId('contador-del-catalogo')
      await expect(contador).toBeVisible({ timeout: 60_000 })
      await expect(page.locator(`a[href*="${antesA.slug}"]`).first()).toBeVisible({ timeout: 60_000 })
      await expect(page.locator(`a[href*="${antesB.slug}"]`)).toHaveCount(0)
      await page.screenshot({ path: `${CAPTURAS}/catalogo-espana.png` })

      await page.goto(`${BASE}/catalog?q=${encodeURIComponent(tituloB)}&pais=CN`, { waitUntil: 'load' })
      await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
      await expect(page.locator(`a[href*="${antesB.slug}"]`).first()).toBeVisible({ timeout: 60_000 })
      await page.screenshot({ path: `${CAPTURAS}/catalogo-china.png` })

      // Ficha pública de A: «Está en: 🇪🇸 España · 🇨🇳 China».
      await page.goto(`${BASE}/catalog/${antesA.slug}`, { waitUntil: 'load' })
      await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
      const linea = page.getByTestId('esta-en')
      await expect(linea).toBeVisible({ timeout: 60_000 })
      await expect(linea).toContainText('Está en')
      await expect(linea).toContainText('España')
      await expect(linea).toContainText('China')
      await page.screenshot({ path: `${CAPTURAS}/ficha-con-paises.png` })

      // Panel: la columna «Países» enseña las banderas y el filtro por país acota la lista.
      await page.goto(`${BASE}/admin/catalog?q=${encodeURIComponent(tituloA)}&stockCountry=ES`, { waitUntil: 'load' })
      await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
      const celdas = page.getByTestId('paises-del-producto')
      await expect(celdas.first()).toBeVisible({ timeout: 60_000 })
      await expect(celdas.first()).toContainText('🇪🇸')
      await expect(page.getByRole('link', { name: tituloA }).first()).toBeVisible()
      await page.screenshot({ path: `${CAPTURAS}/panel-espana.png` })
    } finally {
      // Se deja cada producto como estaba: la certificación no puede cambiar el catálogo.
      await asigna(api, token, PRODUCTO_A, antesA.stockCountries ?? [])
      await asigna(api, token, PRODUCTO_B, antesB.stockCountries ?? [])
    }
  })
})
