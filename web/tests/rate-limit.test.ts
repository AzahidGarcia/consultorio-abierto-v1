// Pruebas del limitador en memoria (lib/rate-limit.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rateLimit, getClientIp } from '../src/lib/rate-limit.ts'

test('permite hasta el máximo y luego bloquea', () => {
  const key = `t:${Math.random()}`
  for (let i = 0; i < 3; i++) assert.equal(rateLimit({ key, max: 3, windowMs: 60_000 }).ok, true)
  assert.equal(rateLimit({ key, max: 3, windowMs: 60_000 }).ok, false)
})

test('toma la primera IP de x-forwarded-for', () => {
  const req = new Request('http://x', { headers: { 'x-forwarded-for': '1.2.3.4, 10.0.0.1' } })
  assert.equal(getClientIp(req), '1.2.3.4')
})
