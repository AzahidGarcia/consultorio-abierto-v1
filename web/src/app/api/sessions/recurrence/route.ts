import { ERROR, DIA_CORTO } from '@/lib/labels'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { getSystemConfig } from '@/lib/system-config'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { preloadConflicts } from '@/lib/conflict-checker'
import { diaDeLaSemanaCDMX } from '@/lib/domain/tiempo'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const createSchema = z.object({
  patient_id:       z.string().uuid(),
  therapist_id:     z.string().uuid(),
  first_session_at: z.string().datetime(),          // ISO – first occurrence
  interval_weeks:   z.literal(1).or(z.literal(2)), // 1=weekly 2=biweekly
  duration_minutes: z.number().int().min(15).max(180).optional(),
  room_id:          z.string().uuid().nullable().optional(),
  replace:          z.boolean().optional(),         // true → cancel existing series atomically
})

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
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })

  const [supabase, config] = await Promise.all([createServerClient(), getSystemConfig()])
  const duration = parsed.data.duration_minutes ?? config.session_duration_minutes

  // P1: for admin (terapeuta) role, derive therapist_id from session — ignore body value
  let { patient_id, therapist_id, first_session_at, interval_weeks, room_id, replace } = parsed.data
  if (profile.role === 'admin') {
    if (!profile.therapist_id) {
      return NextResponse.json({ error: t(ERROR.profileNotLinked) }, { status: 403 })
    }
    therapist_id = profile.therapist_id
    // Validate patient belongs to this therapist
    const { data: pat } = await supabase
      .from('patients')
      .select('therapist_id')
      .eq('id', patient_id)
      .single()
    if (!pat || pat.therapist_id !== profile.therapist_id) {
      return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
    }
  }

  // Check if patient already has an active series
  const { data: existing } = await supabase
    .from('recurrence_schedules')
    .select('id, series_status, day_of_week, time_of_day, interval_weeks, therapist_id')
    .eq('patient_id', patient_id)
    .eq('is_active', true)
    .maybeSingle()

  if (existing && existing.series_status === 'active') {
    if (!replace) {
      // Return existing series info so the UI can offer a replace dialog
      const { data: existingTh } = await supabase.from('therapists').select('preferred_name').eq('id', existing.therapist_id).maybeSingle()
      const { count: futureCount } = await supabase.from('sessions')
        .select('id', { count: 'exact', head: true })
        .eq('recurrence_group_id', existing.id)
        .eq('status', 'scheduled')
        .gt('scheduled_at', new Date().toISOString())
      return NextResponse.json(
        {
          error: t('Este registro de {persona} ya tiene una serie activa ({dia} {hora}). Cancélala o selecciona "Reemplazar".', { dia: t(DIA_CORTO[existing.day_of_week as number] ?? ''), hora: String(existing.time_of_day).slice(0, 5) }),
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
    // replace=true: atomically cancel old series before creating new one
    const now = new Date().toISOString()
    await supabase.from('sessions').update({ status: 'cancelled_free', cancelled_at: now, cancelled_reason: 'reemplazada' })
      .eq('recurrence_group_id', existing.id).eq('status', 'scheduled').gt('scheduled_at', now)
    await supabase.from('recurrence_schedules').update({ series_status: 'cancelled', is_active: false, ended_at: now.slice(0, 10) })
      .eq('id', existing.id)
  }

  // Check if the selected room has unlimited capacity (e.g. Virtual)
  let isUnlimitedCapacity = false
  if (room_id) {
    const { data: roomRow } = await supabase
      .from('rooms')
      .select('unlimited_capacity')
      .eq('id', room_id)
      .single()
    isUnlimitedCapacity = roomRow?.unlimited_capacity ?? false
  }

  // Derive day_of_week and time_of_day from first_session_at
  const firstDate = new Date(first_session_at)
  // Día de la semana en hora de CDMX (una cita a las 19:00 CDMX es la 01:00 UTC del día siguiente)
  const dayOfWeek = diaDeLaSemanaCDMX(firstDate)
  const timeOfDay = firstDate.toISOString().slice(11, 16) // "HH:MM"

  // Total instances: hard cap to 1-year horizon (CHECK: interval_weeks * total <= 52)
  const total_instances = Math.floor(52 / interval_weeks)

  // Create/update the recurrence_schedules record
  const { data: series, error: seriesError } = await supabase
    .from('recurrence_schedules')
    .upsert(
      {
        patient_id,
        therapist_id,
        day_of_week:     dayOfWeek,
        time_of_day:     timeOfDay,
        is_active:       true,
        started_at:      firstDate.toISOString().slice(0, 10),
        interval_weeks,
        total_instances,
        series_status:   'active',
        skipped_dates:   [],
        ended_at:        null,
      },
      { onConflict: 'patient_id' },
    )
    .select()
    .single()

  if (seriesError || !series) {
    console.error('[POST /api/sessions/recurrence] series upsert failed:', JSON.stringify(seriesError))
    return NextResponse.json({ error: t('No se pudo crear la serie. Si {persona} ya tiene una serie activa, primero da de baja la serie anterior.') }, { status: 500 })
  }

  // Generate and insert instances ────────────────────────────────
  // Preload all conflicts for the full series range in one round-trip (4 sources)
  const seriesEnd = new Date(firstDate.getTime() + (total_instances - 1) * interval_weeks * 7 * 24 * 3600_000 + duration * 60_000)
  const preloaded = await preloadConflicts(supabase, {
    roomId: room_id,
    therapistId: therapist_id,
    rangeStart: firstDate,
    rangeEnd: seriesEnd,
    defaultDuration: duration,
    isUnlimitedCapacity,
  })

  const created: string[] = []
  const skipped: string[] = []           // room conflict or insert error
  const therapistSkipped: string[] = []  // therapist conflict (no room blocking it)

  for (let i = 0; i < total_instances; i++) {
    const instanceStart = new Date(firstDate.getTime() + i * interval_weeks * 7 * 24 * 60 * 60 * 1000)
    const instanceEnd   = new Date(instanceStart.getTime() + duration * 60 * 1000)
    const instanceDate  = instanceStart.toISOString().slice(0, 10)

    // Check room conflict first — blocks hard
    const hasRoomConflict = !!room_id && preloaded.roomIntervals.some(
      (i) => instanceStart < i.end && instanceEnd > i.start,
    )
    if (hasRoomConflict) {
      skipped.push(instanceDate)
      continue
    }

    // Therapist conflict — skips with separate reason so UI can distinguish
    const hasTherapistConflict = preloaded.therapistIntervals.some(
      (i) => instanceStart < i.end && instanceEnd > i.start,
    )
    if (hasTherapistConflict) {
      therapistSkipped.push(instanceDate)
      continue
    }

    // Insert — status: 'scheduled', no computeShares, no payment record
    const { error: insertError } = await supabase.from('sessions').insert({
      patient_id,
      therapist_id,
      scheduled_at:        instanceStart.toISOString(),
      duration_minutes:    duration,
      room_id:             room_id ?? null,
      status:              'scheduled',
      recurrence_group_id: series.id,
    })

    if (insertError) {
      skipped.push(instanceDate)
    } else {
      created.push(instanceDate)
    }
  }

  // Persist all skipped dates on the series record for UI display
  const allSkipped = [...skipped, ...therapistSkipped]
  if (allSkipped.length > 0) {
    await supabase
      .from('recurrence_schedules')
      .update({ skipped_dates: allSkipped })
      .eq('id', series.id)
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'recurrence_schedules',
    recordId:  series.id,
    action:    'create',
    userId:    profile.user_id,
    role:      profile.role,
    after: {
      series_id: series.id, interval_weeks, total_instances,
      created: created.length,
      skipped_room: skipped.length,
      skipped_therapist: therapistSkipped.length,
    },
    ip, userAgent,
  })

  return NextResponse.json(
    {
      series_id: series.id,
      created: created.length,
      skipped,
      therapist_skipped: therapistSkipped,
    },
    { status: 201 },
  )
}
