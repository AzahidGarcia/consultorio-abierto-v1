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

export async function GET() {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  const supabase = await createServerClient()
  let query = supabase
    .from('patients')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500)

  if (profile.role === 'admin') {
    if (!profile.therapist_id) return NextResponse.json([])
    query = query.eq('therapist_id', profile.therapist_id)
  } else if (profile.role !== 'superadmin' && profile.role !== 'readonly') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const { data, error } = await query
  if (error)
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

const createSchema = z.object({
  full_name: z.string().min(2).max(160),
  preferred_name: z.string().min(1).max(80),
  phone: patientPhone,
  email: z.string().email().max(160).nullable().optional(),
  age_range: patientAgeRange,
  emergency_contact_name: z.string().min(2).max(160),
  emergency_contact_phone: patientEmergencyPhone,
  reason_for_consultation: z.string().max(2000).nullable().optional(),
  therapist_id: z.string().uuid(),
  session_fee: patientSessionFee,
  // is_free_tier is GENERATED ALWAYS AS (session_fee = 0) — cannot be inserted directly
  intake_source: z.string().max(60).default('manual'),
  coordinator_notes: z.string().max(2000).nullable().optional(),
})

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    console.error('[POST /api/patients] validation failed:', parsed.error.issues)
    const first = parsed.error.issues[0]
    const field = first?.path.join('.') || 'campo'
    return NextResponse.json({ error: t('Datos inválidos: {campo}.', { campo: field }) }, { status: 400 })
  }
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('patients')
    .insert(parsed.data)
    .select()
    .single()
  if (error || !data) {
    console.error('[POST /api/patients] insert failed:', JSON.stringify(safeDbError(error)))
    // 23505 = unique_violation (phone already registered)
    if (error?.code === '23505' && error.message?.includes('phone')) {
      return NextResponse.json({ error: t('El número de teléfono ya está registrado en el sistema.') }, { status: 409 })
    }
    // 23514 = check_violation (field too long, bad value)
    if (error?.code === '23514') {
      return NextResponse.json({ error: t('Uno de los campos supera el límite permitido.') }, { status: 400 })
    }
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }
  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'patients',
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
