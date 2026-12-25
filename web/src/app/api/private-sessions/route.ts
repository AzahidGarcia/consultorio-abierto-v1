import { ERROR } from '@/lib/labels'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { getSystemConfig } from '@/lib/system-config'
import { checkConflicts } from '@/lib/conflict-checker'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const createSchema = z.object({
  room_id: z.string().uuid(),
  scheduled_at: z.string(),
  duration_minutes: z.number().int().min(15).max(480).default(50),
  session_type: z.enum(['private', 'special_event']).default('private'),
  event_notes: z.string().max(1000).nullable().optional(),
})

export async function GET(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }

  const supabase = await createServerClient()
  let query = supabase
    .from('private_sessions')
    .select('*, therapist:therapists(preferred_name, full_name), room:rooms(name)')
    .order('scheduled_at', { ascending: false })
    .limit(200)

  if (profile.role === 'admin' && profile.therapist_id) {
    query = query.eq('therapist_id', profile.therapist_id)
  }

  const from = request.nextUrl.searchParams.get('from')
  const to = request.nextUrl.searchParams.get('to')
  if (from) query = query.gte('scheduled_at', from)
  if (to) query = query.lt('scheduled_at', to)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  // Determine therapist_id: superadmin must supply it; therapist uses their own
  let therapistId: string | null = null
  if (profile.role === 'superadmin') {
    const tId = (body as Record<string, unknown>)?.therapist_id
    if (typeof tId !== 'string') {
      return NextResponse.json({ error: t('Falta therapist_id.') }, { status: 400 })
    }
    therapistId = tId
  } else {
    therapistId = profile.therapist_id ?? null
    if (!therapistId) return NextResponse.json({ error: t(ERROR.profileNotLinked) }, { status: 403 })
  }

  const [supabase, config] = await Promise.all([createServerClient(), getSystemConfig()])
  const defaultDuration = config.session_duration_minutes

  const sessionStart = new Date(parsed.data.scheduled_at)
  const sessionEnd = new Date(sessionStart.getTime() + parsed.data.duration_minutes * 60000)

  const { roomConflict } = await checkConflicts(supabase, {
    roomId: parsed.data.room_id,
    therapistId: therapistId!,
    start: sessionStart,
    end: sessionEnd,
    defaultDuration,
  })

  if (roomConflict) {
    return NextResponse.json(
      { error: t('{Sala}: ya hay otra reserva en ese horario.') },
      { status: 409 },
    )
  }

  const { data, error } = await supabase
    .from('private_sessions')
    .insert({
      therapist_id: therapistId,
      room_id: parsed.data.room_id,
      scheduled_at: parsed.data.scheduled_at,
      duration_minutes: parsed.data.duration_minutes,
      session_type: parsed.data.session_type,
      event_notes: parsed.data.event_notes ?? null,
    })
    .select()
    .single()

  if (error || !data) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
