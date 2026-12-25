import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getSystemConfig } from '@/lib/system-config'
import { checkConflicts } from '@/lib/conflict-checker'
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
    .from('sessions')
    .select(
      'id, scheduled_at, duration_minutes, status, payment_due, late_cancel_charged, patient:patients(id, preferred_name, full_name, session_fee, is_free_tier), therapist:therapists(id, preferred_name, full_name)',
    )
    .order('scheduled_at', { ascending: true })
    .limit(500)

  const from = request.nextUrl.searchParams.get('from')
  const to = request.nextUrl.searchParams.get('to')
  if (from) query = query.gte('scheduled_at', from)
  if (to) query = query.lt('scheduled_at', to)

  // §F: list sessions with payment_due=true (attended but no payment yet).
  // Used by /admin/pagos to surface candidates for retroactive payment.
  if (request.nextUrl.searchParams.get('payment_due') === 'true') {
    query = query.eq('payment_due', true)
  }

  if (profile.role === 'admin') {
    if (!profile.therapist_id) return NextResponse.json([])
    query = query.eq('therapist_id', profile.therapist_id)
  }

  const patientId = request.nextUrl.searchParams.get('patient_id')
  if (patientId) query = query.eq('patient_id', patientId)

  const statusParam = request.nextUrl.searchParams.get('status')
  if (statusParam) {
    const statuses = statusParam.split(',').filter(Boolean)
    if (statuses.length > 0) query = query.in('status', statuses)
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

const createSchema = z.object({
  patient_id: z.string().uuid(),
  therapist_id: z.string().uuid(),
  scheduled_at: z.string(),
  duration_minutes: z.number().int().min(15).max(180).default(50),
  room_id: z.string().uuid().nullable().optional(),
  force_therapist: z.boolean().optional(), // bypass therapist-warn after explicit confirmation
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
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const [supabase, config] = await Promise.all([createServerClient(), getSystemConfig()])
  const defaultDuration = config.session_duration_minutes

  const sessionStart = new Date(parsed.data.scheduled_at)
  const duration = parsed.data.duration_minutes ?? defaultDuration
  const sessionEnd = new Date(sessionStart.getTime() + duration * 60000)

  // Check if the selected room has unlimited capacity (e.g. Virtual)
  let isUnlimitedCapacity = false
  if (parsed.data.room_id) {
    const { data: room } = await supabase
      .from('rooms')
      .select('unlimited_capacity')
      .eq('id', parsed.data.room_id)
      .single()
    isUnlimitedCapacity = room?.unlimited_capacity ?? false
  }

  const { roomConflict, therapistConflict } = await checkConflicts(supabase, {
    roomId: parsed.data.room_id,
    therapistId: parsed.data.therapist_id,
    start: sessionStart,
    end: sessionEnd,
    defaultDuration,
    isUnlimitedCapacity,
  })

  if (roomConflict) {
    return NextResponse.json(
      { error: t('{Sala}: ya hay otra reserva en ese horario. Elige otro horario o {sala}.') },
      { status: 409 },
    )
  }

  // Therapist conflict without a room: warn and require explicit confirmation.
  // Caller re-sends with force_therapist: true to proceed.
  if (therapistConflict && !parsed.data.force_therapist) {
    return NextResponse.json(
      {
        error: t('{Profesional} ya tiene una {sesion} en ese horario.'),
        therapist_warn: true,
      },
      { status: 409 },
    )
  }

  const { force_therapist: _, ...sessionData } = parsed.data
  const { data, error } = await supabase
    .from('sessions')
    .insert({ ...sessionData, status: 'scheduled' })
    .select()
    .single()
  if (error || !data) {
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }
  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'sessions',
    recordId: data.id,
    action: 'create',
    userId: profile.user_id,
    role: profile.role,
    after: { ...data, therapist_conflict_overridden: therapistConflict },
    ip,
    userAgent,
  })
  return NextResponse.json(data, { status: 201 })
}
