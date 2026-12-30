import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const DAY_NAMES = [marca('Dom'), marca('Lun'), marca('Mar'), marca('Mié'), marca('Jue'), marca('Vie'), marca('Sáb')]

export async function GET(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const { searchParams } = request.nextUrl
  const patientId = searchParams.get('patient_id')
  const newTherapistId = searchParams.get('new_therapist_id')

  if (!patientId || !newTherapistId) {
    return NextResponse.json({ error: t('Faltan parámetros.') }, { status: 400 })
  }

  const supabase = await createServerClient()
  const now = new Date().toISOString()

  const [patientRes, newTherapistRes] = await Promise.all([
    supabase.from('patients').select('id, preferred_name, full_name, therapist_id').eq('id', patientId).single(),
    supabase.from('therapists').select('id, full_name, preferred_name').eq('id', newTherapistId).single(),
  ])

  if (!patientRes.data) return NextResponse.json({ error: t('{Persona}: registro no encontrado.') }, { status: 404 })
  if (!newTherapistRes.data) return NextResponse.json({ error: t('{Profesional}: registro no encontrado.') }, { status: 404 })

  const oldTherapistId = patientRes.data.therapist_id

  const [oldTherapistRes, seriesRes, oldTherapistProfileRes] = await Promise.all([
    supabase.from('therapists').select('id, full_name, preferred_name').eq('id', oldTherapistId).single(),
    supabase.from('recurrence_schedules').select('*').eq('patient_id', patientId).eq('is_active', true).maybeSingle(),
    supabase.from('profiles').select('user_id').eq('therapist_id', oldTherapistId).maybeSingle(),
  ])

  // Individual future sessions (no series)
  const { data: individualSessions } = await supabase
    .from('sessions')
    .select('id, scheduled_at, duration_minutes')
    .eq('patient_id', patientId)
    .eq('therapist_id', oldTherapistId)
    .is('recurrence_group_id', null)
    .gt('scheduled_at', now)
    .in('status', ['scheduled', 'confirmed'])

  // Check conflicts for individual sessions with new therapist
  let individualConflicts = 0
  if (individualSessions && individualSessions.length > 0) {
    const rangeStart = individualSessions[0].scheduled_at
    const lastSess = individualSessions[individualSessions.length - 1]
    const rangeEnd = new Date(new Date(lastSess.scheduled_at).getTime() + (lastSess.duration_minutes ?? 50) * 60_000).toISOString()

    const { data: newTherapistExisting } = await supabase
      .from('sessions')
      .select('scheduled_at, duration_minutes')
      .eq('therapist_id', newTherapistId)
      .gte('scheduled_at', rangeStart)
      .lte('scheduled_at', rangeEnd)
      .in('status', ['scheduled', 'confirmed'])

    if (newTherapistExisting) {
      for (const sess of individualSessions) {
        const sStart = new Date(sess.scheduled_at)
        const sEnd = new Date(sStart.getTime() + (sess.duration_minutes ?? 50) * 60_000)
        const conflict = newTherapistExisting.some(ex => {
          const exStart = new Date(ex.scheduled_at)
          const exEnd = new Date(exStart.getTime() + (ex.duration_minutes ?? 50) * 60_000)
          return sStart < exEnd && sEnd > exStart
        })
        if (conflict) individualConflicts++
      }
    }
  }

  // Series data + transfer conflict check
  let seriesInfo: {
    id: string; day_label: string; future_count: number; transfer_conflicts: number
  } | null = null

  if (seriesRes.data) {
    const series = seriesRes.data
    const { data: futureSeries } = await supabase
      .from('sessions')
      .select('id, scheduled_at, duration_minutes')
      .eq('recurrence_group_id', series.id)
      .gt('scheduled_at', now)
      .in('status', ['scheduled', 'confirmed'])

    let seriesConflicts = 0
    if (futureSeries && futureSeries.length > 0) {
      const rangeStart = futureSeries[0].scheduled_at
      const lastSess = futureSeries[futureSeries.length - 1]
      const rangeEnd = new Date(new Date(lastSess.scheduled_at).getTime() + (lastSess.duration_minutes ?? 50) * 60_000).toISOString()

      const { data: newTherapistFuture } = await supabase
        .from('sessions')
        .select('scheduled_at, duration_minutes')
        .eq('therapist_id', newTherapistId)
        .gte('scheduled_at', rangeStart)
        .lte('scheduled_at', rangeEnd)
        .in('status', ['scheduled', 'confirmed'])

      if (newTherapistFuture) {
        for (const sess of futureSeries) {
          const sStart = new Date(sess.scheduled_at)
          const sEnd = new Date(sStart.getTime() + (sess.duration_minutes ?? 50) * 60_000)
          const conflict = newTherapistFuture.some(ex => {
            const exStart = new Date(ex.scheduled_at)
            const exEnd = new Date(exStart.getTime() + (ex.duration_minutes ?? 50) * 60_000)
            return sStart < exEnd && sEnd > exStart
          })
          if (conflict) seriesConflicts++
        }
      }
    }

    seriesInfo = {
      id: series.id,
      day_label: `${t(DAY_NAMES[series.day_of_week])} ${String(series.time_of_day).slice(0, 5)}`,
      future_count: futureSeries?.length ?? 0,
      transfer_conflicts: seriesConflicts,
    }
  }

  // Pending approvals from old therapist for this patient
  let paymentRequestCount = 0
  let otherCount = 0
  const otherTypes: string[] = []

  if (oldTherapistProfileRes.data?.user_id) {
    const { data: pendingApprovals } = await supabase
      .from('pending_approvals')
      .select('id, type')
      .eq('status', 'pending')
      .eq('patient_id', patientId)
      .eq('requested_by_user_id', oldTherapistProfileRes.data.user_id)

    for (const ap of pendingApprovals ?? []) {
      if (ap.type === 'payment_request') {
        paymentRequestCount++
      } else {
        otherCount++
        if (!otherTypes.includes(ap.type)) otherTypes.push(ap.type)
      }
    }
  }

  return NextResponse.json({
    patient: { id: patientRes.data.id, preferred_name: patientRes.data.preferred_name, full_name: patientRes.data.full_name },
    old_therapist: { id: oldTherapistId, full_name: oldTherapistRes.data?.full_name ?? oldTherapistId },
    new_therapist: { id: newTherapistId, full_name: newTherapistRes.data.full_name },
    individual_sessions: { count: individualSessions?.length ?? 0, conflicts: individualConflicts },
    series: seriesInfo,
    pending: { payment_requests: paymentRequestCount, others: otherCount, other_types: otherTypes },
  })
}
