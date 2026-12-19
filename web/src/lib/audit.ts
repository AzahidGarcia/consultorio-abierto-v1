import { createAdminClient } from './supabase/server'
import type { AuditAction } from '@/types/database'

// Campos con información clínica o personal sensible. En la bitácora solo
// queda constancia de que el campo estaba presente/cambió, nunca su contenido
// (la bitácora la leen perfiles administrativos y no debe duplicar notas clínicas).
const SENSITIVE_KEYS = new Set([
  'session_notes', 'therapist_notes', 'coordinator_notes', 'reason_for_consultation',
  'frequency_notes', 'event_notes', 'requester_notes', 'additional_info', 'notes',
  'reason', 'dispute_notes', 'verification_notes', 'emergency_contact_name',
  'emergency_contact_phone', 'ine_url', 'agreement_url', 'receipt_url',
  'password', 'new_password', 'current_password',
])

/** Copia el payload reemplazando los valores sensibles por '[omitido]'. */
function redact(value: unknown, depth = 0): unknown {
  if (depth > 3 || value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1))
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = SENSITIVE_KEYS.has(k) && v !== null && v !== undefined && v !== ''
      ? '[omitido]'
      : redact(v, depth + 1)
  }
  return out
}

/**
 * Registra una acción en audit_log.
 * Escribe con el cliente service role: desde la migración 045 el rol
 * `authenticated` ya no puede insertar en audit_log (evita registros falsos).
 * Nunca lanza: un fallo de auditoría se reporta en consola pero no rompe la
 * operación principal.
 */
export async function logAction({
  tableName,
  recordId,
  action,
  userId,
  role,
  before,
  after,
  ip,
  userAgent,
}: {
  tableName: string
  recordId: string
  action: AuditAction
  userId?: string | null
  role?: string | null
  before?: Record<string, unknown> | null
  after?: Record<string, unknown> | null
  ip?: string | null
  userAgent?: string | null
}) {
  const supabase = createAdminClient()
  const { error } = await supabase.from('audit_log').insert({
    table_name: tableName,
    record_id: recordId,
    action,
    changed_by_user_id: userId ?? null,
    changed_by_role: role ?? null,
    payload_before: before ? redact(before) : null,
    payload_after: after ? redact(after) : null,
    ip_address: ip ?? null,
    user_agent: userAgent ?? null,
  })
  if (error) console.error('[audit] no se pudo registrar la acción:', error.message)
}

export function extractRequestMeta(request: Request) {
  const headers = request.headers
  const forwarded = headers.get('x-forwarded-for') || ''
  const ip =
    forwarded.split(',')[0]?.trim() ||
    headers.get('x-real-ip') ||
    null
  const userAgent = headers.get('user-agent') || null
  return { ip, userAgent }
}
