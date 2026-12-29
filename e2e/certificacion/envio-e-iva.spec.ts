import { expect, test, type Page } from '@playwright/test'

import { cabecerasDeSesion } from '../util/sesion'
import { aceptaCookies, BASE, consienteCookies, cotizacionDelCheckout, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación de lo que se COBRA por envío e impuestos, país por país, en el navegador.
 *
 * <p>Se hace aquí y no solo contra la API porque el país de entrega no viaja como un parámetro: sale
 * de la DIRECCIÓN del comprador. Probar con una cabecera `X-Country` no vale —detrás de Cloudflare ni
 * siquiera se respeta, porque `CF-IPCountry` manda sobre ella—, así que la única forma de ejercer el
 * camino real es cambiar la dirección y mirar el checkout.
 *
 * <p>Lo que se afirma de cada país:
 *   IVA        va DENTRO de los precios: no hay línea, lo dice «IVA incluido» junto al total, y el total es
 *              lo mismo sin impuesto (mercancía, envío y arancel cobrados) por (1 + tipo del país).
 *   ARANCEL    sale a su importe oficial, 5 € por partida: su IVA va en el precio del producto (29-dic-2026).
 *   TOTAL      es la suma de las líneas que se ven. Nadie vuelve a sumar el impuesto.
 *   AL RECIBIR en Colombia el total no lleva IVA y debajo sale la estimación.
 */

interface Destino { codigo: string; nombre: string; ivaBps: number; cp: string; ciudad: string }

interface Cotizacion {
  subtotalUsdCents: number
  /** Porte y arancel que paga el comprador, sin IVA. */
  amountUsdCents: number
  discountCents: number
  purchaseDiscountUsdCents?: number
  customsHandlingUsdCents: number
  customsSubsidyFormatted: string
  totalUsdCents: number
  subtotalFormatted: string
  saleTax: { mode: string; rateBps: number }
}

/**
 * Solo destinos a los que se envía de verdad: Chile, Japón y Estados Unidos se apagaron el 8-dic-2026.
 * Tipos oficiales, en puntos básicos. Si uno cambia en origen, esta prueba lo caza.
 */
const PAISES: Destino[] = [
  { codigo: 'ES', nombre: 'España', ivaBps: 2100, cp: '28001', ciudad: 'Madrid' },
  { codigo: 'DE', nombre: 'Alemania', ivaBps: 1900, cp: '10115', ciudad: 'Berlín' },
  { codigo: 'HU', nombre: 'Hungría', ivaBps: 2700, cp: '1011', ciudad: 'Budapest' },
  { codigo: 'LU', nombre: 'Luxemburgo', ivaBps: 1700, cp: '1111', ciudad: 'Luxemburgo' },
  { codigo: 'MT', nombre: 'Malta', ivaBps: 1800, cp: 'VLT 1117', ciudad: 'La Valeta' },
  { codigo: 'MX', nombre: 'México', ivaBps: 3350, cp: '06000', ciudad: 'Ciudad de México' },
]

const COLOMBIA: Destino = { codigo: 'CO', nombre: 'Colombia', ivaBps: 1900, cp: '110111', ciudad: 'Bogotá' }

/** Los importes se pintan como «1.234,56 €»: punto de millar y coma decimal. */
function aNumero(texto: string): number {
  const limpio = texto.replace(/[^\d.,-]/g, '').replace(/\./g, '').replace(',', '.')
  const n = Number(limpio)
  expect(Number.isFinite(n), `no se puede leer un importe de «${texto}»`).toBe(true)
  return n
}

async function importeDe(page: Page, testid: string): Promise<number> {
  const fila = page.getByTestId(testid)
  await fila.waitFor({ state: 'visible', timeout: 30_000 })
  const texto = (await fila.innerText()).trim().split('\n').pop() ?? ''
  // «Envío gratis»: cuesta cero, y se dice con palabras.
  return /\d/.test(texto) ? aNumero(texto) : 0
}

/**
 * Mete en la cesta UN producto CONOCIDO, por la interfaz.
 *
 * <p>Dos cosas que parecen detalles y no lo son. La primera: el producto tiene que ser SIEMPRE EL
 * MISMO. Tomar «la primera tarjeta del catálogo» no vale, porque el listado se baraja y cada prueba
 * metía un artículo distinto; el arancel depende de los datos aduaneros de lo que se compra, así que
 * España falló en producción y pasó en preproducción por puro sorteo. Se usa el producto de la guía
 * de bienvenida, que cada entorno expone y es estable.
 *
 * <p>La segunda: se añade pulsando el botón, no llamando a la API. La línea que acepta el backend
 * pide slug, título, precio de origen y divisa; armarla a mano sería inventar datos y dejaría de
 * comprobar el camino real.
 */
async function llenaLaCesta(page: Page) {
  // La cesta se VACÍA antes: es de la cuenta, no de la prueba, y cada caso añadía una unidad sobre
  // las de todos los anteriores. El 19-nov-2026 llevaba 30 unidades y 158 USD tras un día de tandas,
  // por encima del tope de valor de Chile (destino apagado después), y Chile respondía «envío no disponible» —lo correcto—
  // mientras la prueba acusaba al checkout de no cobrar el IVA.
  const cabeceras = await cabecerasDeSesion(page)
  expect(cabeceras, 'no hay sesión: ¿falló el acceso?').toBeTruthy()
  const vaciado = await page.request.delete(`${BASE}/api/me/cart`, { headers: cabeceras! })
  expect(vaciado.ok(), `no se pudo vaciar la cesta: ${vaciado.status()}`).toBe(true)

  const r = await page.request.get(`${BASE}/api/catalog/welcome/examples?lang=es`)
  expect(r.ok(), 'no se pudieron leer los productos de la guía').toBe(true)
  const cuerpo = await r.json() as { examples?: { slug?: string; titulo?: string; title?: string }[] }
  const ejemplo = cuerpo.examples?.[0]
  const titulo = ejemplo?.titulo ?? ejemplo?.title
  expect(titulo, 'la guía no expone ningún producto con título').toBeTruthy()

  // Se añade desde la TARJETA del catálogo, no desde la ficha: la ficha obliga a elegir color y
  // talla antes de dejar añadir, y la tarjeta resuelve la variante sola. Se llega a ella buscando
  // por el TÍTULO —el criterio viaja en la dirección—; por el slug no se encuentra, el buscador
  // no indexa esa forma.
  await page.goto(`${BASE}/catalog?q=${encodeURIComponent(titulo as string)}`, { waitUntil: 'domcontentloaded' })
  await aceptaCookies(page)
  await page.locator('nx-tarjeta-producto').first().waitFor({ state: 'visible', timeout: 60_000 })
  const anadir = page.getByRole('button', { name: /añadir al carrito/i }).first()
  await anadir.waitFor({ state: 'visible', timeout: 60_000 })
  await anadir.click()
  // El botón confirma con «Añadido»: es la señal de que el backend aceptó la línea.
  await expect(page.getByText(/añadido/i).first()).toBeVisible({ timeout: 30_000 })
}

/** Deja una sola dirección predeterminada en ese país y recarga el checkout. */
async function entregaEn(page: Page, p: Destino): Promise<Cotizacion> {
  const cabeceras = await cabecerasDeSesion(page)
  expect(cabeceras, 'no hay sesión: ¿falló el acceso?').toBeTruthy()
  const alta = await page.request.post(`${BASE}/api/me/addresses`, {
    headers: cabeceras!,
    data: {
      label: `cert-${p.codigo}`, fullName: 'Certificacion NX036', phone: '+34600000000',
      line1: 'Calle de la Certificacion 1', city: p.ciudad, postalCode: p.cp,
      country: p.codigo, isDefault: true,
    },
  })
  expect(alta.ok(), `no se pudo crear la dirección de ${p.nombre}: ${alta.status()}`).toBe(true)
  // Se espera a la RESPUESTA de la cotización, no a que aparezca una fila. Esperar al rótulo del
  // envío no basta: el resumen lo pinta en cuanto hay país, y durante ese instante el arancel
  // todavía no está — un backend recién reiniciado tarda lo suficiente como para que la prueba
  // lea el desglose a medias y acuse de no cobrar aranceles a un país que sí los cobra. Pasó con
  // España en la tanda del 16-oct, y sola volvía a pasar.
  const cuerpo = await cotizacionDelCheckout<Cotizacion>(page)
  await page.getByTestId('desglose-envio').waitFor({ state: 'visible', timeout: 60_000 })
  await expect.poll(async () => (await page.getByTestId('desglose-total').innerText()).replace(/\s/g, ''),
    { timeout: 60_000 }).toMatch(/\d/)
  return cuerpo
}

/** Suma lo que el comprador ve encima del total y lo compara con él. Devuelve el total. */
async function elTotalEsLaSumaDeLoQueSeVe(page: Page): Promise<number> {
  const total = await importeDe(page, 'desglose-total')
  expect(total, 'el checkout tiene que dar un total').toBeGreaterThan(0)
  let suma = await importeDe(page, 'desglose-subtotal') + await importeDe(page, 'desglose-envio')
  if (await page.getByTestId('desglose-aranceles').count()) suma += await importeDe(page, 'desglose-aranceles')
  if (await page.getByTestId('desglose-descuento-compra').count()) {
    suma -= Math.abs(await importeDe(page, 'desglose-descuento-compra'))
  }
  expect(suma, 'el total no es la suma de lo que se ve').toBeCloseTo(total, 1)
  return total
}

test.describe('Envío e impuestos por país', () => {
  test.use({ viewport: { width: 1440, height: 900 } })
  test.describe.configure({ timeout: 300_000 })

  test.beforeEach(async ({ page }) => {
    await consienteCookies(page)
    await entra(page)
    await ponElIdioma(page, 'es')
    await llenaLaCesta(page)
  })

  for (const p of PAISES) {
    test(`${p.codigo} — ${p.nombre}: el IVA va dentro y no se vuelve a sumar`, async ({ page }) => {
      const cotizacion = await entregaEn(page, p)

      await expect(page.getByTestId('iva-incluido')).toHaveText(/IVA incluido/)
      expect(await page.getByTestId('iva-al-recibir').count()).toBe(0)
      expect(cotizacion.saleTax.mode).toBe('INCLUDED')

      // El tipo: los importes en céntimos van sin IVA y el total, con él.
      const total = await elTotalEsLaSumaDeLoQueSeVe(page)
      const base = cotizacion.subtotalUsdCents - cotizacion.discountCents + cotizacion.amountUsdCents
      // Este descuento llega ya con su IVA, al revés que los demás céntimos: se devuelve al total antes de comparar.
      const conDescuento = cotizacion.totalUsdCents + (cotizacion.purchaseDiscountUsdCents ?? 0)
      expect(conDescuento / base, `el total de ${p.nombre} no lleva el ${p.ivaBps / 100} %`)
        .toBeCloseTo(1 + p.ivaBps / 10_000, 2)
      expect(total).toBeGreaterThan(0)

      // El arancel, a su importe oficial: 5 € cuando no lo cubre nada. Con subsidio parcial es menos, nunca más.
      const arancel = page.getByTestId('desglose-aranceles')
      if (cotizacion.customsSubsidyFormatted === '' && cotizacion.customsHandlingUsdCents > 0) {
        await expect(arancel).toContainText(/5,00\s?€/)
      } else if (await arancel.count()) {
        expect(await importeDe(page, 'desglose-aranceles')).toBeLessThan(5)
      }
    })
  }

  test('CO — Colombia: el total va sin IVA y la estimación sale debajo', async ({ page }) => {
    const cotizacion = await entregaEn(page, COLOMBIA)

    expect(cotizacion.saleTax.mode).toBe('ON_DELIVERY')
    expect(cotizacion.saleTax.rateBps).toBe(COLOMBIA.ivaBps)
    expect(await page.getByTestId('iva-incluido').count()).toBe(0)
    await expect(page.getByTestId('iva-al-recibir')).toContainText('IVA estimado (19 %)')
    await expect(page.getByTestId('iva-al-recibir')).toContainText('se paga al recibir')
    await elTotalEsLaSumaDeLoQueSeVe(page)
  })
})
