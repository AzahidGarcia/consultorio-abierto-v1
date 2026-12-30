import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { registrarPago } from '@/lib/domain/pagos'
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
    .from('payments')
    .select(
      '*, patient:patients(id, preferred_name), therapist:therapists(id, preferred_name, full_name)',
    )
    .order('created_at', { ascending: false })
    .limit(500)

  const week = request.nextUrl.searchParams.get('week')
  if (week) query = query.eq('week_label', week)

  if (profile.role === 'admin') {
    if (!profile.therapist_id) return NextResponse.json([])
    query = query.eq('therapist_id', profile.therapist_id)
  } else if (profile.role !== 'superadmin' && profile.role !== 'readonly') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

const createSchema = z.object({
  patient_id: z.string().uuid(),
  session_id: z.string().uuid().nullable().optional(),
  amount: z.number().min(0.01).max(50000),
  payment_method: z.enum(['transfer', 'cash']),
  receipt_url: z.string().max(1000).nullable().optional(),
  verification_notes: z.string().max(1000).nullable().optional(),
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
    console.error('[POST /api/payments] validation failed:', parsed.error.issues)
    const first = parsed.error.issues[0]
    const field = first?.path.join('.') || 'campo'
    return NextResponse.json({ error: t('Datos inválidos: {campo}.', { campo: field }) }, { status: 400 })
  }
  const supabase = await createServerClient()

  const { data: patient } = await supabase
    .from('patients')
    .select('id, therapist_id, session_fee')
    .eq('id', parsed.data.patient_id)
    .single()
  if (!patient) {
    return NextResponse.json({ error: t('{Persona}: registro no encontrado.') }, { status: 404 })
  }

  // Use the session's therapist_id (who attended) rather than the patient's current
  // therapist — patients can be reassigned, and payments must follow who gave the session.
  let therapistId: string = patient.therapist_id
  let sessionDate: string | null = null
  if (parsed.data.session_id) {
    const { data: sess } = await supabase
      .from('sessions')
      .select('scheduled_at, therapist_id')
      .eq('id', parsed.data.session_id)
      .single()
    if (sess?.therapist_id) therapistId = sess.therapist_id
    if (sess?.scheduled_at) sessionDate = sess.scheduled_at
  }

  // Reparto y semana se calculan en el comando central (lib/domain/pagos.ts)
  const { data, error } = await registrarPago(supabase, {
    patient_id: parsed.data.patient_id,
    session_id: parsed.data.session_id,
    therapist_id: therapistId,
    amount: parsed.data.amount,
    payment_method: parsed.data.payment_method,
    sessionFee: patient.session_fee,
    sessionDate,
    receipt_url: parsed.data.receipt_url,
    verification_notes: parsed.data.verification_notes,
    verified: false,
  })

  if (error || !data) {
    console.error('[POST /api/payments] insert failed:', JSON.stringify(safeDbError(error)))
    if (error?.code === '23514') {
      return NextResponse.json({ error: t('El monto registrado no es válido (debe ser mayor a $0).') }, { status: 400 })
    }
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'payments',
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
