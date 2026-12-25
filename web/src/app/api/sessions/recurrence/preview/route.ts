import { DIA_CORTO } from '@/lib/labels'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { getSystemConfig } from '@/lib/system-config'
import { preloadConflicts } from '@/lib/conflict-checker'
import { getT } from '@/lib/idiomas/servidor'

const previewSchema = z.object({
  patient_id:       z.string().uuid(),
  therapist_id:     z.string().uuid(),
  first_session_at: z.string().datetime(),
  interval_weeks:   z.literal(1).or(z.literal(2)),
  duration_minutes: z.number().int().min(15).max(180).optional(),
  room_id:          z.string().uuid().nullable().optional(),
})

/**
 * POST /api/sessions/recurrence/preview
 * Computes which sessions would be created vs skipped without writing anything.
 * Used by the approvals board before the coordinator confirms a recurrence_request.
 */
export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (profile.role !== 'superadmin' && profile.role !== 'admin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = previewSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })

  const [supabase, config] = await Promise.all([createServerClient(), getSystemConfig()])
  const { patient_id, therapist_id, first_session_at, interval_weeks, room_id } = parsed.data
  const duration = parsed.data.duration_minutes ?? config.session_duration_minutes
  const total_instances = Math.floor(52 / interval_weeks)
  const firstDate = new Date(first_session_at)

  const seriesEnd = new Date(
    firstDate.getTime() + (total_instances - 1) * interval_weeks * 7 * 24 * 3600_000 + duration * 60_000,
  )

  // Check patient doesn't already have an active series
  const { data: existing } = await supabase
    .from('recurrence_schedules')
    .select('id, series_status, day_of_week, time_of_day, interval_weeks, therapist_id')
    .eq('patient_id', patient_id)
    .eq('is_active', true)
    .maybeSingle()

  if (existing?.series_status === 'active') {
    const { data: existingTh } = await supabase.from('therapists').select('preferred_name').eq('id', existing.therapist_id).maybeSingle()
    const { count: futureCount } = await supabase.from('sessions')
      .select('id', { count: 'exact', head: true })
      .eq('recurrence_group_id', existing.id)
      .eq('status', 'scheduled')
      .gt('scheduled_at', new Date().toISOString())
    return NextResponse.json(
      {
        error: t('Este registro de {persona} ya tiene una serie activa ({dia} {hora}).', { dia: t(DIA_CORTO[existing.day_of_week as number] ?? ''), hora: String(existing.time_of_day).slice(0, 5) }),
        conflict: 'active_series',
        existing_series: {
          id: existing.id,
          day_of_week: existing.day_of_week,
          time_of_day: existing.time_of_day,
          interval_weeks: existing.interval_weeks,
          future_sessions: futureCount ?? 0,
          therapist_name: existingTh?.preferred_name ?? '',
        },
      },
      { status: 409 },
    )
  }

  const preloaded = await preloadConflicts(supabase, {
    roomId: room_id,
    therapistId: therapist_id,
    rangeStart: firstDate,
    rangeEnd: seriesEnd,
    defaultDuration: duration,
  })

  const would_create: string[] = []
  const would_skip_room: string[] = []
  const would_skip_therapist: string[] = []

  for (let i = 0; i < total_instances; i++) {
    const instanceStart = new Date(firstDate.getTime() + i * interval_weeks * 7 * 24 * 60 * 60 * 1000)
    const instanceEnd   = new Date(instanceStart.getTime() + duration * 60 * 1000)
    const instanceDate  = instanceStart.toISOString().slice(0, 10)

    const hasRoomConflict = !!room_id && preloaded.roomIntervals.some(
      (iv) => instanceStart < iv.end && instanceEnd > iv.start,
    )
    if (hasRoomConflict) { would_skip_room.push(instanceDate); continue }

    const hasTherapistConflict = preloaded.therapistIntervals.some(
      (iv) => instanceStart < iv.end && instanceEnd > iv.start,
    )
    if (hasTherapistConflict) { would_skip_therapist.push(instanceDate); continue }

    would_create.push(instanceDate)
  }

  return NextResponse.json({ would_create, would_skip_room, would_skip_therapist, total_instances })
}
