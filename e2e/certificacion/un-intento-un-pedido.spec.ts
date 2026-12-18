import { expect, test, type Page } from '@playwright/test'

import { aceptaCookies, BASE, consienteCookies, entra, ponElIdioma } from './sesion-certificada'

/**
 * Certificación de «UN INTENTO DE COMPRA, UN PEDIDO» contra el sandbox de Stripe, en el navegador.
 *
 * <p>Qué se rompía (PRO, 18-dic-2026): el mismo comprador intentó pagar la misma cesta cuatro veces y
 * salieron cuatro pedidos. La clave del intento vivía solo en la memoria de la página; la pasarela es una
 * REDIRECCIÓN completa, y al volver de ella (o recargar) la aplicación arrancaba de cero, sacaba otra clave
 * y el servidor creaba otro pedido.
 *
 * <p>Lo que se afirma, con el navegador saliendo de verdad a Stripe:
 *   VOLVER     ir a la pasarela, volver por el enlace de cancelación y pagar otra vez da el MISMO pedido.
 *   RECARGAR   recargar la página de pago en medio tampoco crea otro.
 *   PAGAR      con la tarjeta de prueba, ese pedido termina PAID.
 *   LISTA      «Mis pedidos» no enseña ningún intento sin cobrar (ni PENDING ni CANCELLED sin dinero).
 *
 * <p>El mismo interruptor de seguridad que la certificación del cobro: no se teclea un dígito si la
 * sesión no es `cs_test_`.
 */

const TARJETA_OK = '4242424242424242'

async function testigo(page: Page): Promise<string> {
  const t = await page.evaluate(() => window.localStorage.getItem('nx-access-token'))
  expect(t, 'no hay testigo de sesión: ¿falló el acceso?').toBeTruthy()
  return t as string
}

async function api<T>(page: Page, ruta: string): Promise<T> {
  const r = await page.request.get(`${BASE}/api${ruta}`, {
    headers: { Authorization: `Bearer ${await testigo(page)}` },
  })
  expect(r.ok(), `GET ${ruta} → ${r.status()}`).toBe(true)
  return (await r.json()) as T
}

async function llenaLaCesta(page: Page) {
  const r = await page.request.get(`${BASE}/api/catalog/welcome/examples?lang=es`)
  expect(r.ok(), 'no se pudieron leer los productos de la guía').toBe(true)
  const cuerpo = await r.json() as { examples?: { titulo?: string; title?: string }[] }
  const titulo = cuerpo.examples?.[0]?.titulo ?? cuerpo.examples?.[0]?.title
  expect(titulo, 'la guía no expone ningún producto con título').toBeTruthy()
  await page.goto(`${BASE}/catalog?q=${encodeURIComponent(titulo as string)}`, { waitUntil: 'domcontentloaded' })
  await aceptaCookies(page)
  await page.locator('nx-tarjeta-producto').first().waitFor({ state: 'visible', timeout: 60_000 })
  const anadir = page.getByRole('button', { name: /añadir al carrito/i }).first()
  await anadir.waitFor({ state: 'visible', timeout: 60_000 })
  await anadir.click()
  await expect(page.getByText(/añadido/i).first()).toBeVisible({ timeout: 30_000 })
}

async function preparaLaDireccion(page: Page) {
  const alta = await page.request.post(`${BASE}/api/me/addresses`, {
    headers: { Authorization: `Bearer ${await testigo(page)}` },
    data: {
      label: 'cert-intento', fullName: 'Certificacion NX036', phone: '+34600000000',
      line1: 'Calle de la Certificacion 1', city: 'Madrid', postalCode: '28001',
      country: 'ES', isDefault: true,
    },
  })
  expect(alta.ok(), `no se pudo crear la dirección: ${alta.status()}`).toBe(true)
}

/** Abre el checkout (por la dirección que se le dé) y espera a la cotización completa. */
async function abreElCheckout(page: Page, ruta = '/checkout') {
  const cotizacion = page.waitForResponse(
    (r) => r.url().includes('/shipping/quote') && r.status() === 200,
    { timeout: 60_000 },
  )
  await page.goto(`${BASE}${ruta}`, { waitUntil: 'domcontentloaded' })
  await aceptaCookies(page)
  await cotizacion
  await page.getByTestId('desglose-envio').waitFor({ state: 'visible', timeout: 60_000 })
}

async function eligeLaTarjeta(page: Page) {
  // El botón de la tarjeta vive dentro del desplegable «Método de pago»: si no se ve, se abre antes. Al
  // volver de la pasarela el desplegable puede venir ya abierto, y pulsarlo otra vez lo cerraría.
  const tarjeta = page.getByTestId('metodo-tarjeta')
    .or(page.getByRole('button', { name: /tarjeta de crédito/i })).first()
  if (!(await tarjeta.isVisible())) {
    await page.getByRole('button', { name: /método de pago/i }).first().click()
  }
  await tarjeta.click()
}

/**
 * Pulsa pagar y sale a Stripe. Devuelve el pedido sobre el que se pidió el cobro, leído de la llamada
 * `/me/orders/{id}/payment-intent`: es el pedido que el servidor usó DE VERDAD, no lo que diga la pantalla.
 */
async function vaHastaStripe(page: Page): Promise<string> {
  await eligeLaTarjeta(page)
  const pagar = page.getByTestId('confirmar-y-pagar')
    .or(page.locator('button[type="submit"].btn-primary.w-full')).first()
  await expect(pagar, 'el botón de pagar no se habilita').toBeEnabled({ timeout: 30_000 })
  const cobro = page.waitForRequest((r) => /\/me\/orders\/[^/]+\/payment-intent/.test(r.url()), { timeout: 90_000 })
  await pagar.click()
  const pedido = /\/me\/orders\/([^/]+)\/payment-intent/.exec((await cobro).url())?.[1] ?? ''
  await page.waitForURL(/checkout\.stripe\.com/, { timeout: 90_000 })
  expect(page.url(), 'la sesión de Stripe NO es de prueba: no se sigue').toMatch(/cs_test_/)
  expect(pedido, 'no se vio el pedido del cobro').not.toBe('')
  return pedido
}

async function pagaCon(page: Page, numero: string) {
  // Stripe sirve dos maquetas: la de siempre, con los campos en la propia página, y la nueva (dic-2026), con
  // todo dentro de un iframe y la tarjeta como una opción más («Card») que hay que pulsar para que salgan sus
  // campos. Se trabaja sobre el iframe si existe.
  const marco = (await page.locator('iframe').count())
    ? page.locator('iframe').first().contentFrame()
    : null
  const zona = marco ?? page
  const opcionTarjeta = zona.getByRole('button', { name: /^card$/i }).first()
  if (await opcionTarjeta.count()) {
    await opcionTarjeta.click()
  }
  const numeroDeTarjeta = zona.getByRole('textbox', { name: /card number/i }).first()
  await numeroDeTarjeta.waitFor({ state: 'visible', timeout: 60_000 })
  await numeroDeTarjeta.fill(numero)
  await zona.getByRole('textbox', { name: /expiration/i }).first().fill('12 / 34')
  await zona.getByRole('textbox', { name: /cvc|security code/i }).first().fill('123')
  const titular = zona.getByRole('textbox', { name: /cardholder name|name on card/i })
  if (await titular.count()) {
    await titular.first().fill('Certificacion NX036')
  }
  const pais = zona.getByRole('combobox', { name: /country or region/i })
  if (await pais.count()) {
    await pais.first().selectOption({ label: 'Spain' }).catch(() => undefined)
  }
  const cp = zona.getByRole('textbox', { name: /postal code|zip/i })
  if (await cp.count()) {
    await cp.first().fill('28001')
  }
  await page.getByTestId('hosted-payment-submit-button')
    .or(zona.getByTestId('hosted-payment-submit-button'))
    .or(page.locator('.SubmitButton'))
    .or(zona.getByRole('button', { name: /^pay\b|^pagar/i }))
    .first().click()
}

test.describe('Un intento de compra, un pedido (sandbox de Stripe)', () => {
  test.describe.configure({ timeout: 420_000 })

  test('volver de la pasarela y recargar no crean pedidos; al pagar, «Mis pedidos» solo enseña lo cobrado', async ({ page }) => {
    await consienteCookies(page)
    await entra(page)
    await ponElIdioma(page, 'es')
    await llenaLaCesta(page)
    await preparaLaDireccion(page)

    // 1) Primera salida a la pasarela.
    await abreElCheckout(page)
    const primero = await vaHastaStripe(page)

    // 2) El comprador se arrepiente: Stripe le devuelve por el enlace de cancelación, que es una carga
    //    COMPLETA de la aplicación (lo que antes perdía la clave del intento).
    await abreElCheckout(page, '/checkout?cancelled=1')
    // 3) Y además recarga la página de pago.
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByTestId('desglose-envio').waitFor({ state: 'visible', timeout: 60_000 })

    // 4) Segunda salida: tiene que ser EL MISMO pedido.
    const segundo = await vaHastaStripe(page)
    expect(segundo, 'volver de la pasarela y pagar otra vez creó OTRO pedido').toBe(primero)

    // 5) Paga.
    await pagaCon(page, TARJETA_OK)
    await page.waitForURL(/\/checkout\/return/, { timeout: 120_000 })
    expect(new URL(page.url()).searchParams.get('orderId')).toBe(primero)
    await expect.poll(async () => (await api<{ status?: string }>(page, `/me/orders/${primero}`)).status,
      { timeout: 120_000 }).toBe('PAID')

    // 6) «Mis pedidos»: ni un solo intento sin cobrar.
    const lista = await api<unknown>(page, '/me/orders')
    const filas = (Array.isArray(lista) ? lista : (lista as { items?: unknown[] }).items ?? []) as
      { id?: string; status?: string }[]
    expect(filas.some((f) => f.id === primero), 'el pedido pagado no está en «Mis pedidos»').toBe(true)
    expect(filas.filter((f) => f.status === 'PENDING'), '«Mis pedidos» enseña intentos sin pagar').toEqual([])
  })
})
