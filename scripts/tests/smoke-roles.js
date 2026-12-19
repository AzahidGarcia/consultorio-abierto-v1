/**
 * C.1 — Humo por rol
 * Para cada rol: autentica y golpea endpoints clave, verifica código de estado esperado.
 * Seguro para ejecutar contra producción (solo GET).
 */

import 'dotenv/config'
import { pass, fail, summary, getSessionCookie, apiRequest } from './lib/runner.js'

const BASE = process.env.WEB_URL || 'http://localhost:3000'

async function runRole(roleName, username, password, checks) {
  let token
  try {
    token = await getSessionCookie(BASE, username, password)
  } catch (e) {
    fail(`[${roleName}] auth`, e.message)
    return
  }

  for (const { path, expectedStatus, label } of checks) {
    try {
      const res = await apiRequest(BASE, path, { token })
      if (res.status === expectedStatus) {
        pass(`[${roleName}] ${label} → ${expectedStatus}`)
      } else {
        fail(`[${roleName}] ${label}`, `esperado ${expectedStatus}, recibido ${res.status}`)
      }
    } catch (e) {
      fail(`[${roleName}] ${label}`, e.message)
    }
  }
}

console.log('\n═══ C.1 Smoke tests por rol ═══\n')

// Superadmin checks
await runRole('superadmin', process.env.ADMIN_USER, process.env.ADMIN_PASS, [
  { path: '/api/patients', expectedStatus: 200, label: 'GET /api/patients' },
  { path: '/api/therapists', expectedStatus: 200, label: 'GET /api/therapists' },
  { path: '/api/rooms', expectedStatus: 200, label: 'GET /api/rooms' },
  { path: '/api/payments', expectedStatus: 200, label: 'GET /api/payments' },
  { path: '/api/approvals', expectedStatus: 200, label: 'GET /api/approvals' },
  { path: '/api/users', expectedStatus: 200, label: 'GET /api/users' },
  { path: '/api/system-config', expectedStatus: 200, label: 'GET /api/system-config' },
  { path: '/api/events', expectedStatus: 200, label: 'GET /api/events' },
])

// Terapeutx checks
await runRole('terapeutx', process.env.TERAPEUTA_USER, process.env.TERAPEUTA_PASS, [
  { path: '/api/patients', expectedStatus: 200, label: 'GET /api/patients (propios)' },
  { path: '/api/rooms', expectedStatus: 200, label: 'GET /api/rooms' },
  { path: '/api/approvals', expectedStatus: 200, label: 'GET /api/approvals (propios)' },
  // Terapeutx should NOT access these admin-only endpoints
  { path: '/api/users', expectedStatus: 403, label: 'GET /api/users → 403' },
  { path: '/api/system-config', expectedStatus: 403, label: 'GET /api/system-config → 403' },
])

// Readonly checks
await runRole('readonly', process.env.READONLY_USER, process.env.READONLY_PASS, [
  // Readonly can read patients and basic data
  { path: '/api/patients', expectedStatus: 200, label: 'GET /api/patients' },
  // Readonly should NOT access admin-only endpoints
  { path: '/api/users', expectedStatus: 403, label: 'GET /api/users → 403' },
  { path: '/api/payments', expectedStatus: 403, label: 'GET /api/payments → 403' },
  { path: '/api/approvals', expectedStatus: 403, label: 'GET /api/approvals → 403' },
  { path: '/api/system-config', expectedStatus: 403, label: 'GET /api/system-config → 403' },
])

summary()
