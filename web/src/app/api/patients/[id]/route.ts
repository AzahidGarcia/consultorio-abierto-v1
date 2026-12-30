import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { patientPhone, patientAgeRange, patientSessionFee, patientEmergencyPhone } from '@/lib/validation/patient-fields'
import { safeDbError } from '@/lib/log'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  const supabase = await createServerClient()

  const { data: patient, error } = await supabase
    .from('patients')
    .select(
      '*, therapist:therapists(id, full_name, preferred_name, whatsapp, email)',
    )
    .eq('id', id)
    .single()
  if (error || !patient) {
    return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })
  }

  // Therapists can only see their own patients.
  if (
    profile.role === 'admin' &&
    patient.therapist_id !== profile.therapist_id
  ) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const [{ data: sessions }, { data: payments }, { data: approvals }] =
    await Promise.all([
      supabase
        .from('sessions')
        .select('id, scheduled_at, status, duration_minutes')
        .eq('patient_id', id)
        .order('scheduled_at', { ascending: false })
        .limit(50),
      supabase
        .from('payments')
        .select(
          'id, amount, created_at, payment_method, receipt_verified, receipt_url',
        )
        .eq('patient_id', id)
        .order('created_at', { ascending: false })
        .limit(50),
      supabase
        .from('pending_approvals')
        .select('id, type, status, created_at')
        .eq('patient_id', id)
        .order('created_at', { ascending: false })
        .limit(20),
    ])

  return NextResponse.json({
    patient,
    sessions: sessions || [],
    payments: payments || [],
    approvals: approvals || [],
  })
}

const therapistNoteSchema = z.object({
  therapist_notes: z.string().max(5000).nullable().optional(),
  onboarding_completed: z.boolean().optional(),
})

const patchSchema = z.object({
  preferred_name: z.string().min(1).max(80).optional(),
  phone: patientPhone.optional(),
  email: z.string().email().max(160).nullable().optional(),
  reason_for_consultation: z.string().max(2000).nullable().optional(),
  session_fee: patientSessionFee.optional(),
  // is_free_tier is GENERATED ALWAYS AS (session_fee = 0) — cannot be patched directly
  status: z.enum(['active', 'paused', 'discharged', 'archived']).optional(),
  onboarding_completed: z.boolean().optional(),
  coordinator_notes: z.string().max(2000).nullable().optional(),
  ine_url: z.string().nullable().optional(),
  agreement_url: z.string().nullable().optional(),
  session_frequency: z.enum(['weekly', 'biweekly']).nullable().optional(),
  frequency_notes: z.string().max(1000).nullable().optional(),
  referred_by: z.string().max(200).nullable().optional(),
  is_internal_referral: z.boolean().optional(),
  therapist_id: z.string().uuid().optional(),
  age_range: patientAgeRange,
  emergency_contact_name: z.string().max(160).optional(),
  emergency_contact_phone: patientEmergencyPhone.optional(),
  full_name: z.string().max(160).optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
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

  // Therapists can only update therapist_notes on their own patients
  if (profile.role === 'admin') {
    if (!profile.therapist_id) {
      return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
    }
    const notesParsed = therapistNoteSchema.safeParse(body)
    if (!notesParsed.success) {
      return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
    }
    const supabase = await createServerClient()
    const { data: patient } = await supabase
      .from('patients')
      .select('therapist_id')
      .eq('id', id)
      .single()
    if (!patient || patient.therapist_id !== profile.therapist_id) {
      return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
    }
    const adminPatch: Record<string, unknown> = {}
    if (notesParsed.data.therapist_notes !== undefined) adminPatch.therapist_notes = notesParsed.data.therapist_notes
    if (notesParsed.data.onboarding_completed !== undefined) adminPatch.onboarding_completed = notesParsed.data.onboarding_completed

    const { data: updated, error } = await supabase
      .from('patients')
      .update(adminPatch)
      .eq('id', id)
      .select()
      .single()
    if (error || !updated) {
      return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
    }
    return NextResponse.json(updated)
  }

  if (profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    console.error('[PATCH /api/patients/:id] validation failed:', parsed.error.issues)
    const first = parsed.error.issues[0]
    const field = first?.path.join('.') || 'campo'
    return NextResponse.json({ error: t('Datos inválidos: {campo}.', { campo: field }) }, { status: 400 })
  }

  const supabase = await createServerClient()

  // Validate that the assigned therapist (if changing) is active
  if (parsed.data.therapist_id) {
    const { data: th } = await supabase
      .from('therapists').select('status').eq('id', parsed.data.therapist_id).single()
    if (!th || th.status !== 'active') {
      return NextResponse.json({ error: t('El registro de {profesional} seleccionado no está activo.') }, { status: 400 })
    }
  }

  const { data: before } = await supabase
    .from('patients')
    .select('*')
    .eq('id', id)
    .single()
  if (!before) {
    return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })
  }

  const patch: Record<string, unknown> = { ...parsed.data }
  if (parsed.data.status === 'discharged') {
    patch.discharged_at = new Date().toISOString()
  } else if (parsed.data.status === 'archived') {
    patch.archived_at = new Date().toISOString()
  }

  const { data: after, error } = await supabase
    .from('patients')
    .update(patch)
    .eq('id', id)
    .select()
    .single()
  if (error || !after) {
    console.error('[PATCH /api/patients/:id] update failed:', JSON.stringify(safeDbError(error)))
    if (error?.code === '23505' && error.message?.includes('phone')) {
      return NextResponse.json({ error: t('El número de teléfono ya está registrado en el sistema.') }, { status: 409 })
    }
    if (error?.code === '23514') {
      return NextResponse.json({ error: t('Uno de los campos supera el límite permitido.') }, { status: 400 })
    }
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }

  // §G: auto-mark onboarding complete when both required docs are present.
  // Only set to true, never auto-unset (per business rule).
  if (!after.onboarding_completed && after.ine_url && after.agreement_url) {
    const { data: autoUpdated } = await supabase
      .from('patients')
      .update({ onboarding_completed: true })
      .eq('id', id)
      .select()
      .single()
    if (autoUpdated) Object.assign(after, autoUpdated)
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'patients',
    recordId: id,
    action: 'update',
    userId: profile.user_id,
    role: profile.role,
    before,
    after,
    ip,
    userAgent,
  })

  return NextResponse.json(after)
}
