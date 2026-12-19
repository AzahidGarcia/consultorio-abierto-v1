// Pruebas de la revisión de variables del pago en línea.
// Corre con:  npm test  (desde web/)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { revisarConfigPagos, urlBaseSitio } from '../src/lib/pagos-en-linea/config.ts'

test('apagado por defecto', () => {
  const r = revisarConfigPagos({})
  assert.equal(r.proveedor, 'desactivado')
  assert.equal(r.listo, false)
  assert.equal(r.moneda, 'MXN')
  assert.equal(revisarConfigPagos({ PAGOS_EN_LINEA: 'Desactivado' }).proveedor, 'desactivado')
})

test('valor desconocido: apagado con aviso', () => {
  const r = revisarConfigPagos({ PAGOS_EN_LINEA: 'paypal' })
  assert.equal(r.proveedor, 'desactivado')
  assert.ok(r.aviso)
})

test('stripe pide llave, secreto del webhook y URL del sitio', () => {
  const r = revisarConfigPagos({ PAGOS_EN_LINEA: 'stripe', STRIPE_SECRET_KEY: 'sk_test_x' })
  assert.equal(r.listo, false)
  assert.deepEqual(r.faltan, ['NEXT_PUBLIC_SITE_URL', 'STRIPE_WEBHOOK_SECRET'])
  const listo = revisarConfigPagos({
    PAGOS_EN_LINEA: 'stripe', STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x',
    NEXT_PUBLIC_SITE_URL: 'https://tienda.mx', PAGOS_MONEDA: 'usd',
  })
  assert.equal(listo.listo, true)
  assert.equal(listo.moneda, 'USD')
})

test('mercadopago: el secreto del webhook es recomendado, no obligatorio', () => {
  const r = revisarConfigPagos({ PAGOS_EN_LINEA: 'mercadopago', MERCADOPAGO_ACCESS_TOKEN: 'TEST-x', NEXT_PUBLIC_SITE_URL: 'https://t.mx' })
  assert.equal(r.listo, true)
  assert.deepEqual(r.recomendadas, ['MERCADOPAGO_WEBHOOK_SECRET'])
})

test('urlBaseSitio quita la "/" final y rechaza lo que no es http(s)', () => {
  assert.equal(urlBaseSitio('https://tienda.mx/'), 'https://tienda.mx')
  assert.equal(urlBaseSitio('http://localhost:3000'), 'http://localhost:3000')
  assert.equal(urlBaseSitio('ftp://x'), null)
  assert.equal(urlBaseSitio(''), null)
})
