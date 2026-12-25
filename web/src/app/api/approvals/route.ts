import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getSystemConfig } from '@/lib/system-config'
import { safeDbError } from '@/lib/log'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

export async function GET(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  const supabase = await createServerClient()
  let query = supabase
    .from('pending_approvals')
    .select(
      '*, patient:patients(id, preferred_name, full_name), requester:profiles!pending_approvals_requested_by_user_id_fkey(full_name, role)',
    )
    .order('created_at', { ascending: false })
    .limit(200)

  if (profile.role === 'admin') {
    query = query.eq('requested_by_user_id', profile.user_id)
  } else if (profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const status = request.nextUrl.searchParams.get('status')
  if (status) query = query.eq('status', status)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

const createSchema = z.object({
  type: z.enum([
    'reschedule_once',
    'reschedule_permanent',
    'patient_discharge',
    'fee_change',
    'cancellation',
    'patient_edit',
    'private_session_request',
    'session_request',      // D2: terapeuta requests single ad-hoc session
    'recurrence_request',   // P2: terapeuta requests weekly series
    'payment_request',      // P3: terapeuta requests payment registration
    'new_patient',          // P1: terapeuta requests patient registration
    'therapist_change',     // reasignación de terapeutx (requiere aprobación)
  ]),
  patient_id: z.string().uuid().nullable().optional(),
  session_id: z.string().uuid().nullable().optional(),
  payload_before: z.record(z.string(), z.unknown()).nullable().optional(),
  payload_requested: z.record(z.string(), z.unknown()),
  requester_notes: z.string().min(3).max(2000),
})

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    console.error('[POST /api/approvals] validation failed:', parsed.error.issues)
    const first = parsed.error.issues[0]
    const field = first?.path.join('.') || 'campo'
    return NextResponse.json({ error: t('Datos inválidos: {campo}.', { campo: field }) }, { status: 400 })
  }
  const [supabase, config] = await Promise.all([createServerClient(), getSystemConfig()])

  // P1: for admin (terapeuta) role, verify patient_id and session_id belong to them
  if (profile.role === 'admin' && profile.therapist_id) {
    if (parsed.data.patient_id) {
      const { data: pat } = await supabase
        .from('patients')
        .select('therapist_id')
        .eq('id', parsed.data.patient_id)
        .single()
      if (!pat || pat.therapist_id !== profile.therapist_id) {
        return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
      }
    }
    if (parsed.data.session_id) {
      const { data: sess } = await supabase
        .from('sessions')
        .select('therapist_id')
        .eq('id', parsed.data.session_id)
        .single()
      if (!sess || sess.therapist_id !== profile.therapist_id) {
        return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
      }
    }
  }

  // Idempotency: reject duplicate payment_request for the same session
  if (parsed.data.type === 'payment_request' && parsed.data.session_id) {
    const { data: existing } = await supabase
      .from('pending_approvals')
      .select('id')
      .eq('type', 'payment_request')
      .eq('session_id', parsed.data.session_id)
      .in('status', ['pending', 'approved'])
      .maybeSingle()
    if (existing) {
      return NextResponse.json(
        { error: t('Ya existe una solicitud de pago para esta {sesion}.') },
        { status: 409 },
      )
    }
  }

  // For new_patient requests, enforce that therapist_id in payload matches the requester
  let payloadToStore = parsed.data.payload_requested
  if (parsed.data.type === 'new_patient' && profile.role === 'admin' && profile.therapist_id) {
    payloadToStore = { ...payloadToStore, therapist_id: profile.therapist_id }
  }

  const expiresAt = new Date(Date.now() + config.approval_expiry_hours * 3600_000).toISOString()
  const { data, error } = await supabase
    .from('pending_approvals')
    .insert({
      type: parsed.data.type,
      status: 'pending',
      requested_by_user_id: profile.user_id,
      requested_by_role: profile.role,
      patient_id: parsed.data.patient_id || null,
      session_id: parsed.data.session_id || null,
      payload_before: parsed.data.payload_before || null,
      payload_requested: payloadToStore,
      requester_notes: parsed.data.requester_notes,
      expires_at: expiresAt,
    })
    .select()
    .single()

  if (error || !data) {
    console.error('[POST /api/approvals] insert failed:', JSON.stringify(safeDbError(error)))
    return NextResponse.json({ error: t('No se pudo registrar la solicitud. Verifica que todos los campos sean correctos e intenta de nuevo.') }, { status: 500 })
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'pending_approvals',
    recordId: data.id,
    action: 'create',
    userId: profile.user_id,
    role: profile.role,
    after: data,
    ip,
    userAgent,
  })

  return NextResponse.json(data, { status: 201 })
}
