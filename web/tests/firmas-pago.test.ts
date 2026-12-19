// Pruebas de la verificación de firmas de Stripe y Mercado Pago.
// Los secretos y cuerpos se inventan aquí: no se llama a ninguna API real.
// Si fallan, el sistema podría aceptar avisos de pago falsos o rechazar los buenos.
// Corre con:  npm test  (desde web/)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  verificarFirmaStripe, firmarComoStripe, verificarFirmaMercadoPago, firmarComoMercadoPago,
  manifiestoMercadoPago, hmacSha256Hex, igualesSeguro,
} from '../src/lib/pagos-en-linea/firmas.ts'

const SECRETO_STRIPE = 'whsec_prueba_' + 'x'.repeat(24)
const cuerpo = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed', data: { object: { id: 'cs_1' } } })
const ahora = 1_800_000_000

test('Stripe: acepta una firma correcta y reciente', () => {
  const cabecera = firmarComoStripe(cuerpo, SECRETO_STRIPE, ahora)
  assert.deepEqual(verificarFirmaStripe({ cuerpoCrudo: cuerpo, cabecera, secreto: SECRETO_STRIPE, ahoraSegundos: ahora + 10 }), { ok: true })
})

test('Stripe: rechaza cuerpo cambiado, secreto equivocado y cabecera vacía', () => {
  const cabecera = firmarComoStripe(cuerpo, SECRETO_STRIPE, ahora)
  assert.equal(verificarFirmaStripe({ cuerpoCrudo: cuerpo + ' ', cabecera, secreto: SECRETO_STRIPE, ahoraSegundos: ahora }).ok, false)
  assert.equal(verificarFirmaStripe({ cuerpoCrudo: cuerpo, cabecera, secreto: 'whsec_otro', ahoraSegundos: ahora }).ok, false)
  assert.equal(verificarFirmaStripe({ cuerpoCrudo: cuerpo, cabecera: '', secreto: SECRETO_STRIPE, ahoraSegundos: ahora }).ok, false)
  assert.equal(verificarFirmaStripe({ cuerpoCrudo: cuerpo, cabecera: 't=abc,v1=00', secreto: SECRETO_STRIPE, ahoraSegundos: ahora }).ok, false)
})

test('Stripe: rechaza un aviso viejo (más de 300 s) aunque la firma sea buena', () => {
  const cabecera = firmarComoStripe(cuerpo, SECRETO_STRIPE, ahora)
  const r = verificarFirmaStripe({ cuerpoCrudo: cuerpo, cabecera, secreto: SECRETO_STRIPE, ahoraSegundos: ahora + 301 })
  assert.deepEqual(r, { ok: false, motivo: 'aviso fuera de tiempo' })
})

test('Stripe: acepta si cualquiera de varias v1 coincide e ignora v0', () => {
  const buena = hmacSha256Hex(SECRETO_STRIPE, `${ahora}.${cuerpo}`)
  const cabecera = `t=${ahora},v1=${'0'.repeat(64)},v1=${buena},v0=${'f'.repeat(64)},payload=abc`
  assert.equal(verificarFirmaStripe({ cuerpoCrudo: cuerpo, cabecera, secreto: SECRETO_STRIPE, ahoraSegundos: ahora }).ok, true)
  // Solo v0 (esquema falso de pruebas) no basta
  const soloV0 = `t=${ahora},v0=${buena}`
  assert.equal(verificarFirmaStripe({ cuerpoCrudo: cuerpo, cabecera: soloV0, secreto: SECRETO_STRIPE, ahoraSegundos: ahora }).ok, false)
})

test('Mercado Pago: el manifest omite los valores que faltan', () => {
  assert.equal(manifiestoMercadoPago('123', 'req-1', '1700'), 'id:123;request-id:req-1;ts:1700;')
  assert.equal(manifiestoMercadoPago('123', null, '1700'), 'id:123;ts:1700;')
  assert.equal(manifiestoMercadoPago(null, null, '1700'), 'ts:1700;')
})

test('Mercado Pago: acepta firma correcta y rechaza cualquier cambio', () => {
  const secreto = 'secreto-mp-de-prueba'
  const cabecera = firmarComoMercadoPago('987654321', 'bb56a2f1-6aae-46ac-982e-9dcd3581d08e', '1742505638683', secreto)
  const base = { dataId: '987654321', requestId: 'bb56a2f1-6aae-46ac-982e-9dcd3581d08e', cabecera, secreto }
  assert.deepEqual(verificarFirmaMercadoPago(base), { ok: true })
  assert.equal(verificarFirmaMercadoPago({ ...base, dataId: '987654322' }).ok, false)
  assert.equal(verificarFirmaMercadoPago({ ...base, requestId: 'otro' }).ok, false)
  assert.equal(verificarFirmaMercadoPago({ ...base, secreto: 'otro' }).ok, false)
  assert.equal(verificarFirmaMercadoPago({ ...base, cabecera: 'ts=1742505638683' }).ok, false)
  assert.equal(verificarFirmaMercadoPago({ ...base, cabecera: null }).ok, false)
})

test('igualesSeguro compara sin fallar con largos distintos', () => {
  assert.equal(igualesSeguro('abc', 'abc'), true)
  assert.equal(igualesSeguro('abc', 'abcd'), false)
  assert.equal(igualesSeguro('', ''), true)
})
