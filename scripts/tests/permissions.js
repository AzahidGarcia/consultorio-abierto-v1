/**
 * C.2 — Pruebas negativas de permisos
 * Envía IDs a mano para verificar que el servidor rechaza accesos no autorizados.
 * Seguro para producción (no modifica datos reales; usa IDs configurables).
 *
 * Requiere en .env: TEST_PATIENT_OWN, TEST_PATIENT_OTHER, TEST_THERAPIST_OWN,
 *                   TEST_THERAPIST_OTHER, TEST_ROOM_ID, TEST_SERIES_OWN, TEST_SERIES_OTHER
 */

import 'dotenv/config'
import { pass, fail, summary, getSessionCookie, apiRequest, env } from './lib/runner.js'

const BASE = process.env.WEB_URL || 'http://localhost:3000'

console.log('\n═══ C.2 Pruebas negativas de permisos ═══\n')

let terapeutaToken, readonlyToken, adminToken
try {
  terapeutaToken = await getSessionCookie(BASE, env('TERAPEUTA_USER'), env('TERAPEUTA_PASS'))
  readonlyToken = await getSessionCookie(BASE, env('READONLY_USER'), env('READONLY_PASS'))
  adminToken = await getSessionCookie(BASE, env('ADMIN_USER'), env('ADMIN_PASS'))
} catch (e) {
  console.error('ERROR autenticando:', e.message)
  process.exit(1)
}

const patientOwn = env('TEST_PATIENT_OWN')
const patientOther = env('TEST_PATIENT_OTHER')
const therapistOther = env('TEST_THERAPIST_OTHER')
const roomId = env('TEST_ROOM_ID')
const seriesOther = env('TEST_SERIES_OTHER')

// ── Terapeutx accede a paciente ajeno ────────────────────────────────────────

async function check(label, res, expectedStatus) {
  if (res.status === expectedStatus) {
    pass(label)
  } else {
    const body = await res.text().catch(() => '')
    fail(label, `esperado ${expectedStatus}, recibido ${res.status} — ${body.slice(0, 120)}`)
  }
}

let res

// Terapeutx lee paciente ajeno
res = await apiRequest(BASE, `/api/patients/${patientOther}`, { token: terapeutaToken })
await check('Terapeutx lee paciente ajeno → 403', res, 403)

// Terapeutx edita paciente ajeno
res = await apiRequest(BASE, `/api/patients/${patientOther}`, {
  method: 'PATCH', token: terapeutaToken,
  body: { therapist_notes: 'hack' },
})
await check('Terapeutx edita paciente ajeno → 403', res, 403)

// Terapeutx sube documento a paciente ajeno
res = await apiRequest(BASE, `/api/patients/${patientOther}/documents`, {
  method: 'POST', token: terapeutaToken,
  body: {},
})
// POST with JSON won't parse as formData — expect 400 or 403
const badUploadStatus = [400, 403].includes(res.status)
if (badUploadStatus) pass('Terapeutx sube docs a paciente ajeno → 400/403')
else fail('Terapeutx sube docs a paciente ajeno', `esperado 400/403, recibido ${res.status}`)

// Terapeutx cancela serie ajena
res = await apiRequest(BASE, `/api/sessions/recurrence/${seriesOther}`, {
  method: 'PATCH', token: terapeutaToken,
  body: { action: 'cancel' },
})
await check('Terapeutx cancela serie ajena → 403', res, 403)

// Terapeutx envía therapist_id ajeno en aprobación
res = await apiRequest(BASE, '/api/approvals', {
  method: 'POST', token: terapeutaToken,
  body: {
    type: 'session_request',
    patient_id: patientOwn,
    payload_requested: {
      patient_id: patientOwn,
      therapist_id: therapistOther, // ajeno — debe ignorarse o rechazarse
      scheduled_at: '2099-01-01T15:00:00.000Z',
      duration_minutes: 50,
    },
    requester_notes: 'prueba de seguridad — 10 chars ok',
  },
})
// Should either 403 (rejected outright) or 201 with therapist_id replaced by own
// We accept 201 here since the server should override therapist_id — but log what happened
if (res.status === 403) {
  pass('Terapeutx fuerza therapist_id ajeno → 403')
} else if (res.status === 201) {
  const j = await res.json().catch(() => ({}))
  const savedTherapist = j?.payload_requested?.therapist_id
  if (savedTherapist !== therapistOther) {
    pass('Terapeutx fuerza therapist_id ajeno → 201 pero server sobrescribe con el propio')
  } else {
    fail('Terapeutx fuerza therapist_id ajeno', `server guardó therapist_id ajeno en la aprobación`)
  }
} else {
  fail('Terapeutx fuerza therapist_id ajeno', `esperado 403 o 201, recibido ${res.status}`)
}

// ── Readonly accede a datos sensibles ────────────────────────────────────────

res = await apiRequest(BASE, '/api/payments', { token: readonlyToken })
await check('Readonly ve pagos → 403', res, 403)

res = await apiRequest(BASE, `/api/patients/${patientOwn}`, { token: readonlyToken })
// Readonly should NOT see clinical data directly
if ([200, 403].includes(res.status)) {
  if (res.status === 403) {
    pass('Readonly ve ficha paciente → 403')
  } else {
    const j = await res.json().catch(() => ({}))
    if (j.therapist_notes !== undefined || j.coordinator_notes !== undefined) {
      fail('Readonly ve ficha paciente', 'expone notas clínicas — debería estar restringido')
    } else {
      pass('Readonly ve ficha paciente → 200 pero sin datos clínicos')
    }
  }
}

res = await apiRequest(BASE, '/api/approvals', { token: readonlyToken })
await check('Readonly ve aprobaciones → 403', res, 403)

// Readonly intenta reservar un consultorio
res = await apiRequest(BASE, `/api/rooms/${roomId}/availability?date=2026-09-01&duration=50`, {
  token: readonlyToken,
})
await check('Readonly consulta disponibilidad de consultorio → 403', res, 403)

// ── No-admin aprueba solicitud ────────────────────────────────────────────────

// Use a fake approval ID — should fail with 403 before even checking if it exists
res = await apiRequest(BASE, '/api/approvals/00000000-0000-0000-0000-000000000001', {
  method: 'PATCH', token: terapeutaToken,
  body: { decision: 'approve' },
})
await check('Terapeutx aprueba solicitud → 403', res, 403)

res = await apiRequest(BASE, '/api/approvals/00000000-0000-0000-0000-000000000001', {
  method: 'PATCH', token: readonlyToken,
  body: { decision: 'approve' },
})
await check('Readonly aprueba solicitud → 403', res, 403)

// ── force_therapist override ────────────────────────────────────────────────

res = await apiRequest(BASE, '/api/sessions', {
  method: 'POST', token: terapeutaToken,
  body: {
    patient_id: patientOwn,
    therapist_id: therapistOther,
    scheduled_at: '2099-01-01T15:00:00.000Z',
    duration_minutes: 50,
    force_therapist: true,
  },
})
// Terapeutx should NOT be able to use force_therapist
const forceStatus = res.status
if ([403, 409].includes(forceStatus)) {
  pass(`Terapeutx usa force_therapist → ${forceStatus}`)
} else {
  fail('Terapeutx usa force_therapist', `esperado 403/409, recibido ${forceStatus}`)
}

summary()
