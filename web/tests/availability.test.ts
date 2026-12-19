// Pruebas del horario en CDMX (lib/availability.ts): evitan el error de
// calcular la disponibilidad en UTC (riesgo de doble reserva).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { businessDayBounds, minutesSince, dayOfWeek, slotLabel, slotIso, businessHours } from '../src/lib/availability.ts'

test('el día local empieza a las 06:00 UTC (UTC-6 fijo)', () => {
  const { start, end } = businessDayBounds('2026-03-10')
  assert.equal(start.toISOString(), '2026-03-10T06:00:00.000Z')
  assert.equal(end.toISOString(), '2026-03-11T06:00:00.000Z')
})

test('las 10:00 de CDMX son el minuto 600 del día', () => {
  const { start } = businessDayBounds('2026-03-10')
  assert.equal(minutesSince(start, '2026-03-10T16:00:00.000Z'), 600)
})

test('día de la semana sin depender de la zona del servidor', () => {
  assert.equal(dayOfWeek('2026-12-18'), 5) // viernes
})

test('etiquetas e instantes de bloque', () => {
  assert.equal(slotLabel(570), '09:30')
  assert.equal(slotIso('2026-03-10', 600), '2026-03-10T10:00:00-06:00')
})

test('la última cita termina a la hora de cierre', () => {
  assert.deepEqual(businessHours({ calendar_start_hour: 9, calendar_end_hour: 20 }, 60), { firstSlot: 540, lastSlot: 1140 })
  // valores fuera de rango se limitan al día
  assert.deepEqual(businessHours({ calendar_start_hour: -3, calendar_end_hour: 30 }, 60), { firstSlot: 0, lastSlot: 1380 })
})
