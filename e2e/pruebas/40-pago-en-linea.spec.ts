// Pago en línea SIMULADO: no hay cuenta real de Stripe. Se crea un cobro
// en la base y se manda al sistema un aviso firmado igual que Stripe (con
// el STRIPE_WEBHOOK_SECRET de prueba del CI). Así se prueba de verdad la
// ruta /api/pagos-en-linea/aviso: firma, monto, registro e idempotencia.
import { test, expect } from '@playwright/test'
import { createHmac } from 'node:crypto'
import { rest, soloEscritorioChromium } from './ayuda'

const SECRETO = process.env.STRIPE_WEBHOOK_SECRET ?? ''

function firmar(cuerpo: string) {
  const t = Math.floor(Date.now() / 1000)
  const v1 = createHmac('sha256', SECRETO).update(`${t}.${cuerpo}`).digest('hex')
  return `t=${t},v1=${v1}`
}

test('un aviso firmado de Stripe registra el pago una sola vez', async ({ request }, info) => {
  test.skip(!soloEscritorioChromium(info), 'cambia datos: solo en un proyecto')
  test.skip(!SECRETO, 'falta STRIPE_WEBHOOK_SECRET de prueba')

  const [paciente] = await rest('patients?select=id,therapist_id&status=eq.active&limit=1')
  const [cobro] = await rest('cobros_en_linea', {
    method: 'POST',
    body: JSON.stringify({ patient_id: paciente.id, therapist_id: paciente.therapist_id, amount: 350, proveedor: 'stripe' }),
  })

  const evento = JSON.stringify({
    id: 'evt_prueba', type: 'checkout.session.completed',
    data: { object: { object: 'checkout.session', id: 'cs_prueba', client_reference_id: cobro.id, payment_status: 'paid', amount_total: 35000, currency: 'mxn' } },
  })

  // Firma inválida: se rechaza y no se registra nada
  const malo = await request.post('/api/pagos-en-linea/aviso', { data: evento, headers: { 'stripe-signature': 't=1,v1=00', 'content-type': 'application/json' } })
  expect(malo.status()).toBe(400)

  // Firma válida: se registra el pago
  const bueno = await request.post('/api/pagos-en-linea/aviso', { data: evento, headers: { 'stripe-signature': firmar(evento), 'content-type': 'application/json' } })
  expect(bueno.status(), await bueno.text()).toBe(200)
  const [despues] = await rest(`cobros_en_linea?id=eq.${cobro.id}&select=estado,payment_id`)
  expect(despues.estado).toBe('pagado')
  expect(despues.payment_id).toBeTruthy()
  const [pago] = await rest(`payments?id=eq.${despues.payment_id}&select=amount,receipt_verified,verification_notes`)
  expect(Number(pago.amount)).toBe(350)
  expect(pago.receipt_verified).toBe(true)

  // El mismo aviso otra vez: no se duplica
  const repetido = await request.post('/api/pagos-en-linea/aviso', { data: evento, headers: { 'stripe-signature': firmar(evento), 'content-type': 'application/json' } })
  expect(repetido.status()).toBe(200)
  const pagos = await rest(`payments?verification_notes=like.*cs_prueba*&select=id`)
  expect(pagos.length).toBe(1)
})

test('un aviso con otro monto no se registra', async ({ request }, info) => {
  test.skip(!soloEscritorioChromium(info), 'cambia datos: solo en un proyecto')
  test.skip(!SECRETO, 'falta STRIPE_WEBHOOK_SECRET de prueba')
  const [paciente] = await rest('patients?select=id,therapist_id&status=eq.active&limit=1')
  const [cobro] = await rest('cobros_en_linea', {
    method: 'POST',
    body: JSON.stringify({ patient_id: paciente.id, therapist_id: paciente.therapist_id, amount: 500, proveedor: 'stripe' }),
  })
  const evento = JSON.stringify({
    id: 'evt_prueba2', type: 'checkout.session.completed',
    data: { object: { object: 'checkout.session', id: 'cs_prueba2', client_reference_id: cobro.id, payment_status: 'paid', amount_total: 100, currency: 'mxn' } },
  })
  const res = await request.post('/api/pagos-en-linea/aviso', { data: evento, headers: { 'stripe-signature': firmar(evento), 'content-type': 'application/json' } })
  expect(res.status()).toBe(200)
  const [despues] = await rest(`cobros_en_linea?id=eq.${cobro.id}&select=estado`)
  expect(despues.estado).toBe('pendiente')
})
