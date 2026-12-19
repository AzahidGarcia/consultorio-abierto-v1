// Pruebas de la regla de reparto de pagos (lib/domain/reglas-pago.ts).
// Correr: npm test (desde web/)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeShares, porcentajeOrganizacion } from '../src/lib/domain/reglas-pago.ts'

const config = { transfer_therapist_pct: 80, fee_threshold: 200 }

test('debajo del umbral, todo el pago es del terapeuta', () => {
  assert.deepEqual(computeShares(150, 'transfer', config, 150), { therapist_share: 150, association_share: 0 })
})

test('en el umbral o arriba, aplica el porcentaje', () => {
  assert.deepEqual(computeShares(200, 'transfer', config, 200), { therapist_share: 160, association_share: 40 })
  assert.deepEqual(computeShares(500, 'cash', config, 500), { therapist_share: 400, association_share: 100 })
})

test('el umbral se compara con la tarifa, no con el monto pagado', () => {
  // un pago de 400 que cubre dos sesiones de 150 no paga reparto
  assert.deepEqual(computeShares(400, 'transfer', config, 150), { therapist_share: 400, association_share: 0 })
})

test('las dos partes siempre suman el monto, con centavos', () => {
  const r = computeShares(333.33, 'transfer', config, 333.33)
  assert.equal(Math.round((r.therapist_share + r.association_share) * 100) / 100, 333.33)
})

test('porcentaje de la organización', () => {
  assert.equal(porcentajeOrganizacion(config), 20)
})
