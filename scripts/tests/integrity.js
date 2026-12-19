/**
 * C.5 — Integridad de datos
 * Consultas de solo lectura a Supabase. Reporta, nunca borra.
 * Seguro para producción.
 *
 * Requiere en .env: SUPABASE_URL, SUPABASE_SERVICE_KEY
 */

import 'dotenv/config'
import { pass, fail, summary, env } from './lib/runner.js'

const SUPABASE_URL = env('SUPABASE_URL')
const SERVICE_KEY = env('SUPABASE_SERVICE_KEY')

async function q(table, params = '') {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}${params}`, {
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'count=exact',
    },
  })
  const data = await res.json()
  const count = parseInt(res.headers.get('content-range')?.split('/')[1] ?? '-1', 10)
  return { data, count, ok: res.ok }
}

console.log('\n═══ C.5 Integridad de datos ═══\n')

// ── 1. Pacientes sin terapeuta asignado ─────────────────────────────────────
{
  const { data, count } = await q('patients', '?therapist_id=is.null&select=id,full_name,status')
  if (count === 0) {
    pass('Pacientes sin terapeuta: ninguno')
  } else {
    fail('Pacientes sin terapeuta', `${count} encontrados: ${data.slice(0, 3).map(p => p.full_name).join(', ')}`)
  }
}

// ── 2. Series colgadas (is_active=true pero series_status=cancelled) ────────
{
  const { data, count } = await q('recurrence_schedules', '?is_active=eq.true&series_status=eq.cancelled&select=id,patient_id')
  if (count === 0) {
    pass('Series colgadas (active=true + cancelled): ninguna')
  } else {
    fail('Series colgadas', `${count} encontradas — revisar recurrence_schedules`)
  }
}

// ── 3. Registros de documentos sin archivo (no podemos verificar Storage aquí) ─
{
  const { data, count } = await q('patient_documents', '?file_path=eq.&select=id,patient_id,file_name')
  if (count === 0) {
    pass('Documentos con file_path vacío: ninguno')
  } else {
    fail('Documentos con file_path vacío', `${count} registros sin path de archivo`)
  }
}

// ── 4. Sesiones sin paciente (patient_id huérfano) ───────────────────────────
{
  // Check for sessions with patient_id not in patients table
  const { data: sessions } = await q('sessions', '?select=id,patient_id,status&status=neq.cancelled&limit=1000')
  const { data: patients } = await q('patients', '?select=id')
  const patientIds = new Set(patients.map(p => p.id))
  const orphaned = (sessions || []).filter(s => !patientIds.has(s.patient_id))
  if (orphaned.length === 0) {
    pass('Sesiones huérfanas (sin paciente): ninguna')
  } else {
    fail('Sesiones huérfanas', `${orphaned.length} sesiones con patient_id sin registro`)
  }
}

// ── 5. Sesiones sin terapeuta (therapist_id huérfano) ────────────────────────
{
  const { data: sessions } = await q('sessions', '?select=id,therapist_id,status&status=neq.cancelled&limit=1000')
  const { data: therapists } = await q('therapists', '?select=id')
  const therapistIds = new Set(therapists.map(t => t.id))
  const orphaned = (sessions || []).filter(s => !therapistIds.has(s.therapist_id))
  if (orphaned.length === 0) {
    pass('Sesiones sin terapeuta (huérfanas): ninguna')
  } else {
    fail('Sesiones sin terapeuta', `${orphaned.length} sesiones con therapist_id sin registro`)
  }
}

// ── 6. Pagos con split inconsistente (therapist_share + association_share ≠ amount) ─
{
  const { data: payments } = await q('payments', '?select=id,amount,therapist_share,association_share&limit=500')
  const bad = (payments || []).filter(p => {
    if (p.amount == null || p.therapist_share == null || p.association_share == null) return false
    const diff = Math.abs(p.amount - (p.therapist_share + p.association_share))
    return diff > 0.01
  })
  if (bad.length === 0) {
    pass('Splits de pago consistentes (therapist_share + association_share = amount)')
  } else {
    fail('Splits inconsistentes', `${bad.length} pagos con diferencia > $0.01 — IDs: ${bad.slice(0,3).map(p=>p.id).join(', ')}`)
  }
}

// ── 7. Seed data mezclado (UUIDs falsos 00000000-...) ────────────────────────
{
  const { data, count } = await q('therapists', '?id=like.00000000-0000-0000-*&select=id,full_name')
  if (count === 0) {
    pass('Sin terapeutas con UUIDs seed (fake 00000000-...)')
  } else {
    console.log(`  [INFO] ${count} terapeuta(s) con UUID seed (fake):`)
    data.forEach(t => console.log(`    · ${t.id} — ${t.full_name}`))
    // Not a failure — this is known from setup
    pass(`UUIDs seed presentes (${count}) — datos de ejemplo de supabase/seed.sql`)
  }
}

// ── 8. patient_documents total (Bug 0.1 causa) ───────────────────────────────
{
  const { count } = await q('patient_documents', '?select=id')
  if (count === 0) {
    fail('patient_documents count > 0', 'CERO documentos — Bug 0.1: ningún upload ha llegado a BD')
  } else {
    pass(`patient_documents: ${count} registros`)
  }
}

// ── 9. Pacientes con múltiples series activas (UNIQUE constraint en patient_id) ─
{
  // The UNIQUE constraint prevents this, but let's verify
  const { data } = await q('recurrence_schedules', '?is_active=eq.true&series_status=eq.active&select=patient_id')
  const counts = {}
  ;(data || []).forEach(r => { counts[r.patient_id] = (counts[r.patient_id] || 0) + 1 })
  const multi = Object.entries(counts).filter(([, c]) => c > 1)
  if (multi.length === 0) {
    pass('Sin pacientes con múltiples series activas')
  } else {
    fail('Pacientes con múltiples series activas', `${multi.length} casos — patient_ids: ${multi.map(([id]) => id).join(', ')}`)
  }
}

// ── 10. Pacientes activos con serie activa (count informativo) ────────────────
{
  const { count } = await q('recurrence_schedules', '?is_active=eq.true&series_status=eq.active&select=id')
  console.log(`  [INFO] Pacientes con serie activa en producción: ${count}`)
  pass(`Series activas en BD: ${count}`)
}

summary()
