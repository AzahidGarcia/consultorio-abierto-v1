// Pruebas de la regla de quién puede exportar a CSV (lib/permisos-exportar.ts).
// La usan el servidor (/api/export) y las pantallas que muestran el botón.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { puedeExportar } from '../src/lib/permisos-exportar.ts'

test('solo coordinación con cuenta activa puede exportar', () => {
  assert.equal(puedeExportar({ role: 'superadmin', is_active: true }), true)
})

test('lectura, terapeuta y calendario no pueden exportar', () => {
  for (const role of ['readonly', 'admin', 'calendar']) {
    assert.equal(puedeExportar({ role, is_active: true }), false, role)
  }
})

test('una cuenta desactivada o sin sesión no puede exportar', () => {
  assert.equal(puedeExportar({ role: 'superadmin', is_active: false }), false)
  assert.equal(puedeExportar(null), false)
  assert.equal(puedeExportar(undefined), false)
})
