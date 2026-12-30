import { DIA_CORTO, NOTAS_AUTOMATICAS } from '@/lib/labels'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { checkConflicts, preloadConflicts } from '@/lib/conflict-checker'
import { getSystemConfig } from '@/lib/system-config'
import { registrarPago } from '@/lib/domain/pagos'
import { diaDeLaSemanaCDMX } from '@/lib/domain/tiempo'
import type { SupabaseClient } from '@supabase/supabase-js'
import { safeDbError } from '@/lib/log'
import { getT, getTInstalacion } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

// P0-ter: after approving a room booking, cancel all other pending approvals that
// conflict with the same room. Only room conflicts trigger auto-discard; therapist
// conflicts remain a human-override decision per the agreed policy.
async function discardCompetingRoomApprovals(
  supabase: SupabaseClient,
  approvedId: string,
  roomId: string,
  startIso: string,
  durationMinutes?: number,
  endIso?: string,
) {
  const start = new Date(startIso)
  const end = endIso
    ? new Date(endIso)
    : new Date(start.getTime() + (durationMinutes ?? 50) * 60_000)

  // Fetch all other pending approvals that mention the same room
  const { data: candidates } = await supabase
    .from('pending_approvals')
    .select('id, type, payload_requested')
    .eq('status', 'pending')
    .neq('id', approvedId)

  if (!candidates?.length) return

  const toCancel: string[] = []
  for (const c of candidates) {
    const p = c.payload_requested as Record<string, unknown>
    if (p.room_id !== roomId) continue

    // Determine the time range of this candidate
    let cStart: Date | null = null
    let cEnd: Date | null = null
    if (p.scheduled_at && typeof p.scheduled_at === 'string') {
      cStart = new Date(p.scheduled_at)
      cEnd = new Date(cStart.getTime() + (Number(p.duration_minutes) || 50) * 60_000)
    } else if (p.starts_at && typeof p.starts_at === 'string') {
      cStart = new Date(p.starts_at)
      cEnd = p.ends_at ? new Date(p.ends_at as string) : new Date(cStart.getTime() + 60 * 60_000)
    }
    if (!cStart || !cEnd) continue

    // Strict overlap check (same formula as conflict-checker)
    if (start < cEnd && end > cStart) toCancel.push(c.id)
  }

  if (!toCancel.length) return

  await supabase
    .from('pending_approvals')
    .update({
      status: 'cancelled',
      reviewer_notes: NOTAS_AUTOMATICAS.salaOcupada,
      reviewed_at: new Date().toISOString(),
    })
    .in('id', toCancel)
}

const patchSchema = z
  .object({
    decision: z.enum(['approve', 'reject', 'cancel']),
    reviewer_notes: z.string().max(2000).optional(),
    recurrence_action: z.enum(['transfer', 'cancel']).optional(),
    replace: z.boolean().optional(), // recurrence_request: true = cancel existing series atomically
  })
  .refine(
    (d) => d.decision === 'cancel' || (d.reviewer_notes !== undefined && d.reviewer_notes.length >= 3),
    { message: 'reviewer_notes must be at least 3 characters', path: ['reviewer_notes'] },
  )

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t, locale } = await getT()
  const { id } = await params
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
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const supabase = await createServerClient()
  const { data: approval } = await supabase
    .from('pending_approvals')
    .select('*')
    .eq('id', id)
    .single()
  if (!approval) {
    return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })
  }
  if (approval.status !== 'pending') {
    const resolvedDate = approval.reviewed_at
      ? new Date(approval.reviewed_at).toLocaleDateString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
      : t('fecha desconocida')
    const statusLabel: Record<string, string> = { approved: t('aprobada'), rejected: t('rechazada'), cancelled: t('cancelada') }
    return NextResponse.json(
      { error: t('Esta solicitud ya fue {estado} el {fecha}. Revisa el historial para ver el resultado.', { estado: statusLabel[approval.status] ?? approval.status, fecha: resolvedDate }) },
      { status: 409 },
    )
  }

  // Pre-check for recurrence_request: if patient has active series, either block or atomically replace.
  if (parsed.data.decision === 'approve' && approval.type === 'recurrence_request') {
    const rrPre = approval.payload_requested as { patient_id?: string }
    if (rrPre.patient_id) {
      const { data: existingS } = await supabase
        .from('recurrence_schedules')
        .select('id, day_of_week, time_of_day, series_status, interval_weeks, therapist_id')
        .eq('patient_id', rrPre.patient_id)
        .eq('is_active', true)
        .maybeSingle()
      if (existingS?.series_status === 'active') {
        if (!parsed.data.replace) {
          const { data: existingTh } = await supabase.from('therapists').select('preferred_name').eq('id', existingS.therapist_id).maybeSingle()
          const { count: futureCount } = await supabase.from('sessions')
            .select('id', { count: 'exact', head: true })
            .eq('recurrence_group_id', existingS.id).eq('status', 'scheduled').gt('scheduled_at', new Date().toISOString())
          return NextResponse.json(
            {
              error: t('Este registro de {persona} ya tiene una serie activa ({dia} {hora}). Aprueba con "Reemplazar" para cancelarla automáticamente.', { dia: t(DIA_CORTO[existingS.day_of_week as number] ?? ''), hora: String(existingS.time_of_day).slice(0, 5) }),
              conflict: 'active_series',
              existing_series: {
                id: existingS.id, day_of_week: existingS.day_of_week, time_of_day: existingS.time_of_day,
                interval_weeks: existingS.interval_weeks, future_sessions: futureCount ?? 0,
                therapist_name: existingTh?.preferred_name ?? '',
              },
            },
            { status: 409 },
          )
        }
        // replace=true: atomically cancel existing series before approval proceeds
        const now = new Date().toISOString()
        await supabase.from('sessions').update({ status: 'cancelled_free', cancelled_at: now, cancelled_reason: 'reemplazada' })
          .eq('recurrence_group_id', existingS.id).eq('status', 'scheduled').gt('scheduled_at', now)
        await supabase.from('recurrence_schedules').update({ series_status: 'cancelled', is_active: false, ended_at: now.slice(0, 10) })
          .eq('id', existingS.id)
      }
    }
  }

  // Conflict check for reschedule approvals: verify the requested slot is free (all 4 sources)
  if (
    parsed.data.decision === 'approve' &&
    (approval.type === 'reschedule_once' || approval.type === 'reschedule_permanent')
  ) {
    const payload = approval.payload_requested as {
      scheduled_at?: string
      duration_minutes?: number
      room_id?: string
      therapist_id?: string
    }
    if (payload.scheduled_at) {
      // Resolve therapist_id: from payload or from the original session
      let therapistId = payload.therapist_id
      if (!therapistId && approval.session_id) {
        const { data: sess } = await supabase
          .from('sessions')
          .select('therapist_id')
          .eq('id', approval.session_id)
          .single()
        therapistId = sess?.therapist_id ?? undefined
      }

      if (therapistId) {
        const sessionStart = new Date(payload.scheduled_at)
        const duration = payload.duration_minutes ?? 50
        const sessionEnd = new Date(sessionStart.getTime() + duration * 60000)

        let isUnlimitedCapacity = false
        if (payload.room_id) {
          const { data: roomRow } = await supabase
            .from('rooms')
            .select('unlimited_capacity')
            .eq('id', payload.room_id)
            .single()
          isUnlimitedCapacity = roomRow?.unlimited_capacity ?? false
        }

        const { roomConflict, therapistConflict } = await checkConflicts(supabase, {
          roomId: payload.room_id,
          therapistId,
          start: sessionStart,
          end: sessionEnd,
          excludeSessionId: approval.session_id ?? undefined,
          defaultDuration: duration,
          isUnlimitedCapacity,
        })

        if (roomConflict) {
          return NextResponse.json(
            { error: t('{Sala}: ya hay otra reserva en ese horario. No se puede aprobar.') },
            { status: 409 },
          )
        }
        if (therapistConflict) {
          return NextResponse.json(
            { error: t('{Profesional} ya tiene otra {sesion} en ese horario. No se puede aprobar.') },
            { status: 409 },
          )
        }
      }
    }
  }

  // Cancel path: just mark cancelled, no RPC, no side-effects.
  if (parsed.data.decision === 'cancel') {
    const { error: cancelErr } = await supabase
      .from('pending_approvals')
      .update({
        status: 'cancelled',
        reviewer_notes: parsed.data.reviewer_notes ?? '',
        reviewed_by_user_id: profile.user_id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id)
    if (cancelErr) {
      return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
    }
    const { ip, userAgent } = extractRequestMeta(request)
    await logAction({
      tableName: 'pending_approvals',
      recordId: id,
      action: 'cancel',
      userId: profile.user_id,
      role: profile.role,
      before: approval,
      after: { reviewer_notes: parsed.data.reviewer_notes ?? '' },
      ip,
      userAgent,
    })
    return NextResponse.json({ ok: true })
  }

  // Guard: every approve decision must have an implemented handler.
  // Unknown or unimplemented types must NOT be marked approved — they stay pending.
  // Add a type here only after its handler block is implemented below.
  const HANDLED_APPROVE_TYPES = new Set([
    'cancellation', 'patient_edit', 'fee_change', 'new_patient',
    'private_session_request', 'calendar_event_request', 'room_reservation',
    'session_request', 'recurrence_request', 'payment_request', 'therapist_change',
    'reschedule_once', 'reschedule_permanent', 'patient_discharge',
  ])
  if (parsed.data.decision === 'approve' && !HANDLED_APPROVE_TYPES.has(approval.type)) {
    console.error(`[approvals] unhandled approval type "${approval.type}" id=${id} — leaving pending`)
    return NextResponse.json(
      { error: t('El tipo "{tipo}" no tiene implementación de aprobación. La solicitud permanece pendiente. Contacta al equipo de desarrollo.', { tipo: approval.type }) },
      { status: 422 },
    )
  }

  // Pre-validate patient_edit: reject if payload contains fields outside the allowlist.
  // Silent discard of unknown fields is worse than an explicit rejection — the
  // reviewer believes the full proposal was applied when it wasn't.
  if (parsed.data.decision === 'approve' && approval.type === 'patient_edit') {
    const PATIENT_EDIT_ALLOWED = new Set([
      'preferred_name', 'full_name', 'phone', 'email', 'age_range',
      'emergency_contact_name', 'emergency_contact_phone', 'reason_for_consultation',
      'session_fee', 'coordinator_notes', 'therapist_notes', 'session_frequency',
      'frequency_notes', 'referred_by', 'is_internal_referral', 'onboarding_completed',
    ])
    const unknown = Object.keys(approval.payload_requested as Record<string, unknown>)
      .filter((k) => !PATIENT_EDIT_ALLOWED.has(k))
    if (unknown.length > 0) {
      console.error(`[patient_edit] unknown fields in approval ${id}: ${unknown.join(', ')}`)
      return NextResponse.json(
        { error: t('La solicitud contiene campos no permitidos: {campos}. La solicitud permanece pendiente — rechaza y solicita una nueva con solo los campos permitidos.', { campos: unknown.join(', ') }) },
        { status: 422 },
      )
    }
  }

  // Marca la solicitud como aprobada/rechazada. Los efectos de cada tipo se
  // aplican en TypeScript más abajo (antes se intentaba llamar a RPCs
  // `apply_approval` / `reject_approval` que nunca existieron en la BD; la
  // llamada siempre fallaba y se usaba este mismo UPDATE como respaldo).
  // El filtro status = 'pending' evita aplicar dos veces si hay dos revisiones simultáneas.
  const { data: updated, error: upErr } = await supabase
    .from('pending_approvals')
    .update({
      status: parsed.data.decision === 'approve' ? 'approved' : 'rejected',
      reviewer_notes: parsed.data.reviewer_notes ?? '',
      reviewed_by_user_id: profile.user_id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('status', 'pending')
    .select()
    .single()
  if (upErr || !updated) {
    if (upErr) console.error('[approvals] update:', upErr.message)
    return NextResponse.json({ error: t(GENERIC) }, { status: upErr ? 500 : 409 })
  }
  let result: unknown = updated

  // On approval of cancellation, update the session status.
  if (parsed.data.decision === 'approve' && approval.type === 'cancellation') {
    if (approval.session_id) {
      const payload = approval.payload_requested as { status?: string }
      const newStatus = payload.status === 'cancelled_billed' ? 'cancelled_billed' : 'cancelled_free'
      await supabase.from('sessions').update({
        status: newStatus,
        cancelled_at: new Date().toISOString(),
        late_cancel_charged: newStatus === 'cancelled_billed',
      }).eq('id', approval.session_id)
    }
  }

  // On approval of patient_edit, apply the patch to the patient record.
  if (parsed.data.decision === 'approve' && approval.type === 'patient_edit') {
    const payload = approval.payload_requested as Record<string, unknown>
    if (approval.patient_id && Object.keys(payload).length > 0) {
      // Only update allowed editable fields to prevent tampering
      const allowed = ['preferred_name', 'full_name', 'phone', 'email', 'age_range',
        'emergency_contact_name', 'emergency_contact_phone', 'reason_for_consultation',
        'session_fee', 'coordinator_notes', 'therapist_notes', 'session_frequency',
        'frequency_notes', 'referred_by', 'is_internal_referral', 'onboarding_completed']
      const patch: Record<string, unknown> = {}
      for (const k of allowed) {
        if (Object.prototype.hasOwnProperty.call(payload, k)) patch[k] = payload[k]
      }
      if (Object.keys(patch).length > 0) {
        await supabase.from('patients').update(patch).eq('id', approval.patient_id)
      }
    }
  }

  // On approval of fee_change, apply the new fee to the patient record.
  // is_free_tier is GENERATED ALWAYS AS (session_fee = 0) — never write it directly.
  if (parsed.data.decision === 'approve' && approval.type === 'fee_change') {
    const payload = approval.payload_requested as { session_fee?: number }
    if (approval.patient_id && payload.session_fee !== undefined) {
      const newFee = Number(payload.session_fee)
      const { error: feeErr } = await supabase
        .from('patients')
        .update({ session_fee: newFee })
        .eq('id', approval.patient_id)
      if (feeErr) {
        console.error('[fee_change] update failed:', JSON.stringify(feeErr))
      }
    }
  }

  // On approval of new_patient, create the patient record.
  if (parsed.data.decision === 'approve' && approval.type === 'new_patient') {
    const payload = approval.payload_requested as {
      full_name?: string
      preferred_name?: string
      phone?: string
      email?: string | null
      age_range?: string | null
      emergency_contact_name?: string
      emergency_contact_phone?: string
      reason_for_consultation?: string | null
      therapist_id?: string
      session_fee?: number
      coordinator_notes?: string | null
    }
    if (payload.full_name && payload.preferred_name && payload.phone && payload.therapist_id &&
        payload.emergency_contact_name && payload.emergency_contact_phone && payload.session_fee !== undefined) {
      await supabase.from('patients').insert({
        full_name: payload.full_name,
        preferred_name: payload.preferred_name,
        phone: payload.phone,
        email: payload.email ?? null,
        age_range: payload.age_range ?? null,
        emergency_contact_name: payload.emergency_contact_name,
        emergency_contact_phone: payload.emergency_contact_phone,
        reason_for_consultation: payload.reason_for_consultation ?? null,
        therapist_id: payload.therapist_id,
        session_fee: payload.session_fee,
        coordinator_notes: payload.coordinator_notes ?? null,
        intake_source: 'portal',
        onboarding_completed: false,
      })
    }
  }

  // On approval of private_session_request, create the private session.
  if (parsed.data.decision === 'approve' && approval.type === 'private_session_request') {
    const payload = approval.payload_requested as {
      therapist_id?: string
      room_id?: string
      scheduled_at?: string
      duration_minutes?: number
      session_type?: string
      event_notes?: string | null
    }
    if (payload.therapist_id && payload.room_id && payload.scheduled_at) {
      await supabase.from('private_sessions').insert({
        therapist_id: payload.therapist_id,
        room_id: payload.room_id,
        scheduled_at: payload.scheduled_at,
        duration_minutes: payload.duration_minutes ?? 50,
        session_type: payload.session_type ?? 'private',
        event_notes: payload.event_notes ?? null,
      })
      // P0-ter: auto-discard competing room-conflict approvals (room only, not therapist)
      await discardCompetingRoomApprovals(supabase, id, payload.room_id, payload.scheduled_at, payload.duration_minutes ?? 50)
    }
  }

  // On approval of calendar_event_request, create the event + room reservation.
  if (parsed.data.decision === 'approve' && approval.type === 'calendar_event_request') {
    const payload = approval.payload_requested as {
      title?: string
      description?: string | null
      starts_at?: string
      ends_at?: string
      room_id?: string | null
      is_public?: boolean
    }
    if (payload.title && payload.starts_at && payload.ends_at) {
      // Conflict check on room (if any) — direct query, no therapist involved
      if (payload.room_id) {
        const startISO = payload.starts_at
        const endISO   = payload.ends_at
        const TERMINAL = '("attended","no_show","cancelled","cancelled_free","cancelled_billed")'
        const [{ data: sessConflict }, { data: resConflict }] = await Promise.all([
          supabase.from('sessions')
            .select('id')
            .eq('room_id', payload.room_id)
            .not('status', 'in', TERMINAL)
            .lt('scheduled_at', endISO)
            .gte('scheduled_at', startISO)
            .limit(1),
          supabase.from('room_reservations')
            .select('id')
            .eq('room_id', payload.room_id)
            .eq('status', 'approved')
            .lt('starts_at', endISO)
            .gt('ends_at', startISO)
            .limit(1),
        ])
        if ((sessConflict?.length ?? 0) > 0 || (resConflict?.length ?? 0) > 0) {
          return NextResponse.json(
            { error: t('{Sala}: ya hay otra reserva en ese horario. No se puede aprobar.') },
            { status: 409 },
          )
        }
      }
      // Create calendar event
      const { error: evErr } = await supabase.from('calendar_events').insert({
        title:       payload.title,
        description: payload.description ?? null,
        starts_at:   payload.starts_at,
        ends_at:     payload.ends_at,
        is_public:   payload.is_public ?? true,
        created_by:  approval.requested_by_user_id,
      })
      if (evErr) {
        console.error('[calendar_event_request] event insert error:', JSON.stringify(evErr))
        return NextResponse.json(
          { error: t('No se pudo crear el evento al aprobar la solicitud.') },
          { status: 500 },
        )
      }
      // Create room reservation if room specified
      if (payload.room_id) {
        await supabase.from('room_reservations').insert({
          room_id:     payload.room_id,
          reserved_by: approval.requested_by_user_id,
          starts_at:   payload.starts_at,
          ends_at:     payload.ends_at,
          purpose:     payload.title,
          status:      'approved',
          approval_id: id,
        })
        await discardCompetingRoomApprovals(supabase, id, payload.room_id, payload.starts_at, undefined, payload.ends_at)
      }
    }
  }

  // On approval of room_reservation, create the reservation record.
  if (parsed.data.decision === 'approve' && approval.type === 'room_reservation') {
    const payload = approval.payload_requested as {
      room_id?: string
      starts_at?: string
      ends_at?: string
      purpose?: string
    }
    if (payload.room_id && payload.starts_at && payload.ends_at) {
      await supabase.from('room_reservations').insert({
        room_id: payload.room_id,
        reserved_by: approval.requested_by_user_id,
        starts_at: payload.starts_at,
        ends_at: payload.ends_at,
        purpose: payload.purpose ?? null,
        status: 'approved',
        approval_id: id,
      })
      // P0-ter: auto-discard competing room-conflict approvals (room only, not therapist)
      await discardCompetingRoomApprovals(supabase, id, payload.room_id, payload.starts_at, undefined, payload.ends_at)
    }
  }

  // D2: On approval of session_request, create the single session (re-verify conflicts).
  if (parsed.data.decision === 'approve' && approval.type === 'session_request') {
    const payload = approval.payload_requested as {
      patient_id?: string
      therapist_id?: string
      scheduled_at?: string
      duration_minutes?: number
      room_id?: string | null
    }
    if (payload.patient_id && payload.therapist_id && payload.scheduled_at) {
      const config = await getSystemConfig()
      const duration = payload.duration_minutes ?? config.session_duration_minutes
      const start = new Date(payload.scheduled_at)
      const end   = new Date(start.getTime() + duration * 60_000)
      const { roomConflict, therapistConflict } = await checkConflicts(supabase, {
        roomId: payload.room_id,
        therapistId: payload.therapist_id,
        start, end,
        defaultDuration: duration,
      })
      if (roomConflict) {
        return NextResponse.json(
          { error: t('{Sala}: ya hay otra reserva en ese horario. No se puede aprobar.') },
          { status: 409 },
        )
      }
      if (therapistConflict) {
        return NextResponse.json(
          { error: t('{Profesional} ya tiene una {sesion} en ese horario. No se puede aprobar.') },
          { status: 409 },
        )
      }
      await supabase.from('sessions').insert({
        patient_id:       payload.patient_id,
        therapist_id:     payload.therapist_id,
        scheduled_at:     payload.scheduled_at,
        duration_minutes: duration,
        room_id:          payload.room_id ?? null,
        status:           'scheduled',
      })
      // P0-ter: auto-discard competing room-conflict approvals
      if (payload.room_id) {
        await discardCompetingRoomApprovals(supabase, id, payload.room_id, payload.scheduled_at, duration)
      }
    }
  }

  // P2: On approval of recurrence_request, materialize the series.
  if (parsed.data.decision === 'approve' && approval.type === 'recurrence_request') {
    const payload = approval.payload_requested as {
      patient_id?: string
      therapist_id?: string
      first_session_at?: string
      interval_weeks?: number
      duration_minutes?: number
      room_id?: string | null
    }
    if (payload.patient_id && payload.therapist_id && payload.first_session_at) {
      const config = await getSystemConfig()
      const intervalWeeks = (payload.interval_weeks === 2 ? 2 : 1) as 1 | 2
      const duration = payload.duration_minutes ?? config.session_duration_minutes
      const totalInstances = Math.floor(52 / intervalWeeks)
      const firstDate = new Date(payload.first_session_at)
      // Día de la semana en hora de CDMX (una cita a las 19:00 CDMX es la 01:00 UTC del día siguiente)
      const dayOfWeek = diaDeLaSemanaCDMX(firstDate)
      const timeOfDay = firstDate.toISOString().slice(11, 16)

      const { data: series, error: seriesError } = await supabase
        .from('recurrence_schedules')
        .upsert({
          patient_id:      payload.patient_id,
          therapist_id:    payload.therapist_id,
          day_of_week:     dayOfWeek,
          time_of_day:     timeOfDay,
          is_active:       true,
          started_at:      firstDate.toISOString().slice(0, 10),
          interval_weeks:  intervalWeeks,
          total_instances: totalInstances,
          series_status:   'active',
          skipped_dates:   [],
          ended_at:        null,
        }, { onConflict: 'patient_id' })
        .select()
        .single()

      if (seriesError || !series) {
        return NextResponse.json({ error: t('No se pudo crear la serie.') }, { status: 500 })
      }

      const seriesEnd = new Date(
        firstDate.getTime() + (totalInstances - 1) * intervalWeeks * 7 * 24 * 3600_000 + duration * 60_000,
      )
      const preloaded = await preloadConflicts(supabase, {
        roomId: payload.room_id,
        therapistId: payload.therapist_id,
        rangeStart: firstDate,
        rangeEnd: seriesEnd,
        defaultDuration: duration,
      })

      const created: string[] = []
      const skipped: string[] = []
      const therapistSkipped: string[] = []

      for (let i = 0; i < totalInstances; i++) {
        const instanceStart = new Date(firstDate.getTime() + i * intervalWeeks * 7 * 24 * 60 * 60 * 1000)
        const instanceEnd   = new Date(instanceStart.getTime() + duration * 60 * 1000)
        const instanceDate  = instanceStart.toISOString().slice(0, 10)

        const hasRoomConflict = !!payload.room_id && preloaded.roomIntervals.some(
          (iv) => instanceStart < iv.end && instanceEnd > iv.start,
        )
        if (hasRoomConflict) { skipped.push(instanceDate); continue }

        const hasTherapistConflict = preloaded.therapistIntervals.some(
          (iv) => instanceStart < iv.end && instanceEnd > iv.start,
        )
        if (hasTherapistConflict) { therapistSkipped.push(instanceDate); continue }

        const { error: insertErr } = await supabase.from('sessions').insert({
          patient_id:          payload.patient_id,
          therapist_id:        payload.therapist_id,
          scheduled_at:        instanceStart.toISOString(),
          duration_minutes:    duration,
          room_id:             payload.room_id ?? null,
          status:              'scheduled',
          recurrence_group_id: series.id,
        })
        if (insertErr) skipped.push(instanceDate)
        else created.push(instanceDate)
      }

      const allSkipped = [...skipped, ...therapistSkipped]
      if (allSkipped.length > 0) {
        await supabase
          .from('recurrence_schedules')
          .update({ skipped_dates: allSkipped })
          .eq('id', series.id)
      }

      result = { series_id: series.id, created: created.length, skipped, therapist_skipped: therapistSkipped }
    }
  }

  // P3: On approval of payment_request, create the payment record with correct split.
  if (parsed.data.decision === 'approve' && approval.type === 'payment_request') {
    const payload = approval.payload_requested as {
      patient_id?: string
      session_id?: string | null
      amount?: number
      payment_method?: 'transfer' | 'cash'
      notes?: string | null
    }
    if (payload.patient_id && payload.amount && payload.payment_method) {
      const { data: pat } = await supabase
        .from('patients')
        .select('therapist_id, session_fee')
        .eq('id', payload.patient_id)
        .single()

      // Resolve therapist: use session's therapist (who attended) over patient's current one
      let payTherapistId: string | undefined = pat?.therapist_id
      let paySessionDate: string | null = null
      if (payload.session_id) {
        const { data: sess } = await supabase
          .from('sessions')
          .select('therapist_id, scheduled_at')
          .eq('id', payload.session_id)
          .single()
        if (sess?.therapist_id) payTherapistId = sess.therapist_id
        if (sess?.scheduled_at) paySessionDate = sess.scheduled_at
      }

      if (payTherapistId) {
        // Reparto y semana se calculan en el comando central (lib/domain/pagos.ts)
        await registrarPago(supabase, {
          patient_id:     payload.patient_id,
          session_id:     payload.session_id ?? null,
          therapist_id:   payTherapistId,
          amount:         payload.amount,
          payment_method: payload.payment_method,
          sessionFee:     pat?.session_fee,
          sessionDate:    paySessionDate,
          verified:       false,
        })
      }
    }
  }

  // On approval of therapist_change: re-assign patient, sessions, series; handle pending approvals.
  if (parsed.data.decision === 'approve' && approval.type === 'therapist_change') {
    const payload = approval.payload_requested as {
      patient_id?: string
      new_therapist_id?: string
      new_therapist_name?: string
    }
    const recurrenceAction = parsed.data.recurrence_action ?? 'transfer'

    if (payload.patient_id && payload.new_therapist_id) {
      const newTherapistId = payload.new_therapist_id
      const now = new Date().toISOString()
      // Este resumen se guarda en la base (reviewer_notes) y lo leen varias personas:
      // va en el idioma general de la plataforma, no en el de quien aprueba.
      const instalacion = await getTInstalacion()
      const summaryParts: string[] = []

      const { data: patientData } = await supabase
        .from('patients')
        .select('therapist_id, preferred_name, full_name')
        .eq('id', payload.patient_id)
        .single()

      const oldTherapistId = patientData?.therapist_id
      const newTherapistName = payload.new_therapist_name ?? newTherapistId
      const patientName = patientData?.preferred_name || patientData?.full_name || payload.patient_id

      // Get old therapist's profile user_id for pending approvals lookup
      const { data: oldThProfile } = oldTherapistId
        ? await supabase.from('profiles').select('user_id').eq('therapist_id', oldTherapistId).maybeSingle()
        : { data: null }

      // Individual future sessions (no series)
      const { data: individualSessions } = await supabase
        .from('sessions')
        .select('id, scheduled_at, duration_minutes')
        .eq('patient_id', payload.patient_id)
        .eq('therapist_id', oldTherapistId ?? '')
        .is('recurrence_group_id', null)
        .gt('scheduled_at', now)
        .in('status', ['scheduled', 'confirmed'])

      // Active series
      const { data: series } = await supabase
        .from('recurrence_schedules')
        .select('*')
        .eq('patient_id', payload.patient_id)
        .eq('is_active', true)
        .maybeSingle()

      // Update patient therapist_id
      await supabase.from('patients').update({ therapist_id: newTherapistId }).eq('id', payload.patient_id)

      // Re-assign individual future sessions, tagging conflicts
      const conflictingIds: string[] = []
      if (individualSessions && individualSessions.length > 0) {
        const rangeStart = individualSessions[0].scheduled_at
        const lastSess = individualSessions[individualSessions.length - 1]
        const rangeEnd = new Date(new Date(lastSess.scheduled_at).getTime() + (lastSess.duration_minutes ?? 50) * 60_000).toISOString()

        const { data: newThExisting } = await supabase
          .from('sessions')
          .select('scheduled_at, duration_minutes')
          .eq('therapist_id', newTherapistId)
          .gte('scheduled_at', rangeStart)
          .lte('scheduled_at', rangeEnd)
          .in('status', ['scheduled', 'confirmed'])

        for (const sess of individualSessions) {
          const sStart = new Date(sess.scheduled_at)
          const sEnd = new Date(sStart.getTime() + (sess.duration_minutes ?? 50) * 60_000)
          const hasConflict = newThExisting?.some(ex => {
            const exStart = new Date(ex.scheduled_at)
            const exEnd = new Date(exStart.getTime() + (ex.duration_minutes ?? 50) * 60_000)
            return sStart < exEnd && sEnd > exStart
          }) ?? false
          const patch: Record<string, unknown> = { therapist_id: newTherapistId }
          if (hasConflict) { patch.tag = 'conflict'; conflictingIds.push(sess.id) }
          await supabase.from('sessions').update(patch).eq('id', sess.id)
        }

        summaryParts.push(
          conflictingIds.length > 0
            ? instalacion.tn(
                individualSessions.length,
                '{n} {sesion} individual futura re-asignada a {nombre} (⚠️ {conflictos} en conflicto de horario — requiere reagendado manual).',
                '{n} {sesiones} individuales futuras re-asignadas a {nombre} (⚠️ {conflictos} en conflicto de horario — requiere reagendado manual).',
                { nombre: newTherapistName, conflictos: conflictingIds.length },
              )
            : instalacion.tn(individualSessions.length, '{n} {sesion} individual futura re-asignada a {nombre}.', '{n} {sesiones} individuales futuras re-asignadas a {nombre}.', { nombre: newTherapistName }),
        )
      }

      // Handle series
      if (series) {
        const { data: futureSeries } = await supabase
          .from('sessions')
          .select('id, scheduled_at, duration_minutes')
          .eq('recurrence_group_id', series.id)
          .gt('scheduled_at', now)
          .in('status', ['scheduled', 'confirmed'])

        const futureIds = futureSeries?.map(s => s.id) ?? []

        if (recurrenceAction === 'cancel') {
          if (futureIds.length > 0) {
            await supabase.from('sessions').update({
              status: 'cancelled_free',
              cancelled_at: now,
              cancelled_reason: 'therapist_change',
            }).in('id', futureIds)
          }
          await supabase.from('recurrence_schedules').update({
            is_active: false, series_status: 'cancelled',
            ended_at: new Date().toISOString().slice(0, 10),
          }).eq('id', series.id)
          summaryParts.push(instalacion.t('Serie recurrente cancelada ({n} {sesiones} futuras eliminadas). El horario quedó liberado.', { n: futureIds.length }))
        } else {
          // Transfer: re-assign each future series session, tagging conflicts
          let seriesConflicts = 0
          if (futureSeries && futureSeries.length > 0) {
            const rangeStart = futureSeries[0].scheduled_at
            const lastSess = futureSeries[futureSeries.length - 1]
            const rangeEnd = new Date(new Date(lastSess.scheduled_at).getTime() + (lastSess.duration_minutes ?? 50) * 60_000).toISOString()

            const { data: newThFuture } = await supabase
              .from('sessions')
              .select('scheduled_at, duration_minutes')
              .eq('therapist_id', newTherapistId)
              .gte('scheduled_at', rangeStart)
              .lte('scheduled_at', rangeEnd)
              .in('status', ['scheduled', 'confirmed'])

            for (const sess of futureSeries) {
              const sStart = new Date(sess.scheduled_at)
              const sEnd = new Date(sStart.getTime() + (sess.duration_minutes ?? 50) * 60_000)
              const hasConflict = newThFuture?.some(ex => {
                const exStart = new Date(ex.scheduled_at)
                const exEnd = new Date(exStart.getTime() + (ex.duration_minutes ?? 50) * 60_000)
                return sStart < exEnd && sEnd > exStart
              }) ?? false
              const patch: Record<string, unknown> = { therapist_id: newTherapistId }
              if (hasConflict) { patch.tag = 'conflict'; conflictingIds.push(sess.id); seriesConflicts++ }
              await supabase.from('sessions').update(patch).eq('id', sess.id)
            }
          }
          await supabase.from('recurrence_schedules').update({ therapist_id: newTherapistId }).eq('id', series.id)
          const dia = instalacion.t(DIA_CORTO[series.day_of_week] ?? '')
          const datosSerie = {
            horario: `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${String(series.time_of_day).slice(0, 5)}`,
            nombre: newTherapistName,
            n: futureIds.length,
            conflictos: seriesConflicts,
          }
          summaryParts.push(
            seriesConflicts > 0
              ? instalacion.t('Serie recurrente ({horario}) transferida a {nombre} — {n} {sesiones} futuras re-asignadas (⚠️ {conflictos} en conflicto — requieren reagendado manual).', datosSerie)
              : instalacion.t('Serie recurrente ({horario}) transferida a {nombre} — {n} {sesiones} futuras re-asignadas.', datosSerie)
          )
        }
      }

      // Handle pending approvals from old therapist for this patient
      let keptCount = 0; let rejectedCount = 0
      if (oldThProfile?.user_id) {
        const { data: pendingAps } = await supabase
          .from('pending_approvals')
          .select('id, type')
          .eq('status', 'pending')
          .eq('patient_id', payload.patient_id)
          .eq('requested_by_user_id', oldThProfile.user_id)

        const toKeep: string[] = []
        const toReject: string[] = []
        for (const ap of pendingAps ?? []) {
          if (ap.type === 'payment_request') toKeep.push(ap.id)
          else toReject.push(ap.id)
        }
        if (toKeep.length > 0) keptCount = toKeep.length
        if (toReject.length > 0) {
          await supabase.from('pending_approvals').update({
            status: 'rejected',
            reviewer_notes: NOTAS_AUTOMATICAS.cambioDeProfesional,
            reviewed_by_user_id: profile.user_id,
            reviewed_at: now,
          }).in('id', toReject)
          rejectedCount = toReject.length
        }
      }

      if (keptCount > 0) summaryParts.push(instalacion.tn(keptCount, '{n} solicitud de pago de {profesional} anterior conservada — pendiente de revisión.', '{n} solicitudes de pago de {profesional} anterior conservadas — pendientes de revisión.'))
      if (rejectedCount > 0) summaryParts.push(instalacion.tn(rejectedCount, '{n} solicitud no relacionada con pagos rechazada automáticamente.', '{n} solicitudes no relacionadas con pagos rechazadas automáticamente.'))

      // Build auto-summary and update reviewer_notes (visible to both therapists via "Mis solicitudes")
      const coordinatorNote = parsed.data.reviewer_notes?.trim() ?? ''
      const autoNotes = [
        instalacion.t('Reasignación de {nombre} aprobada.', { nombre: patientName }),
        summaryParts.join(' '),
      ].join(' ') + (coordinatorNote ? ` ${instalacion.t('Nota de coordinación: {comentario}', { comentario: coordinatorNote })}` : '')
      await supabase.from('pending_approvals').update({ reviewer_notes: autoNotes }).eq('id', id)

      result = {
        reassigned_individual: individualSessions?.length ?? 0,
        reassigned_series: recurrenceAction === 'transfer' ? (series ? 1 : 0) : 0,
        cancelled_series: recurrenceAction === 'cancel' ? (series ? 1 : 0) : 0,
        conflicting: conflictingIds.length,
        kept_approvals: keptCount,
        rejected_approvals: rejectedCount,
      }
    }
  }

  // On approval of reschedule_once: move this session to the requested slot.
  // Conflict pre-check already ran above; session must still be schedulable.
  if (parsed.data.decision === 'approve' && approval.type === 'reschedule_once') {
    const payload = approval.payload_requested as {
      scheduled_at?: string
      duration_minutes?: number
      room_id?: string | null
    }
    if (approval.session_id && payload.scheduled_at) {
      const { data: sess } = await supabase
        .from('sessions')
        .select('status')
        .eq('id', approval.session_id)
        .single()
      if (sess && ['scheduled', 'confirmed'].includes(sess.status)) {
        const patch: Record<string, unknown> = { scheduled_at: payload.scheduled_at }
        if (payload.duration_minutes !== undefined) patch.duration_minutes = payload.duration_minutes
        if (Object.prototype.hasOwnProperty.call(payload, 'room_id')) patch.room_id = payload.room_id ?? null
        const { error: rsErr } = await supabase.from('sessions').update(patch).eq('id', approval.session_id)
        if (rsErr) console.error('[reschedule_once] update failed:', JSON.stringify(rsErr))
      } else {
        console.warn(`[reschedule_once] session ${approval.session_id} is not schedulable (status=${sess?.status}) — skipping move`)
      }
    }
  }

  // On approval of reschedule_permanent: move this session AND update the
  // recurrence_schedule so the new time applies to all future generations.
  if (parsed.data.decision === 'approve' && approval.type === 'reschedule_permanent') {
    const payload = approval.payload_requested as {
      scheduled_at?: string
      duration_minutes?: number
      room_id?: string | null
    }
    if (approval.session_id && payload.scheduled_at) {
      const { data: sess } = await supabase
        .from('sessions')
        .select('status, patient_id, recurrence_group_id')
        .eq('id', approval.session_id)
        .single()
      if (sess && ['scheduled', 'confirmed'].includes(sess.status)) {
        const patch: Record<string, unknown> = { scheduled_at: payload.scheduled_at }
        if (payload.duration_minutes !== undefined) patch.duration_minutes = payload.duration_minutes
        if (Object.prototype.hasOwnProperty.call(payload, 'room_id')) patch.room_id = payload.room_id ?? null
        const { error: rspErr } = await supabase.from('sessions').update(patch).eq('id', approval.session_id)
        if (rspErr) {
          console.error('[reschedule_permanent] session update failed:', JSON.stringify(rspErr))
        } else if (sess.patient_id) {
          // Update the recurrence_schedule for this patient
          const newStart = new Date(payload.scheduled_at)
          // Día de la semana en hora de CDMX, no en UTC
          const newDayOfWeek = diaDeLaSemanaCDMX(newStart)
          const newTimeOfDay = newStart.toISOString().slice(11, 16)
          const { error: schedErr } = await supabase
            .from('recurrence_schedules')
            .update({ day_of_week: newDayOfWeek, time_of_day: newTimeOfDay })
            .eq('patient_id', sess.patient_id)
            .eq('is_active', true)
          if (schedErr) console.error('[reschedule_permanent] schedule update failed:', JSON.stringify(schedErr))
        }
      } else {
        console.warn(`[reschedule_permanent] session ${approval.session_id} is not schedulable (status=${sess?.status}) — skipping`)
      }
    }
  }

  // On approval of patient_discharge: update patient status to discharged.
  if (parsed.data.decision === 'approve' && approval.type === 'patient_discharge') {
    const payload = approval.payload_requested as { status?: string }
    if (approval.patient_id) {
      const newStatus = payload.status === 'discharged' ? 'discharged' : 'discharged'
      const { error: discErr } = await supabase
        .from('patients')
        .update({ status: newStatus })
        .eq('id', approval.patient_id)
      if (discErr) console.error('[patient_discharge] update failed:', JSON.stringify(safeDbError(discErr)))
    }
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'pending_approvals',
    recordId: id,
    action: parsed.data.decision === 'approve' ? 'approve' : 'reject',
    userId: profile.user_id,
    role: profile.role,
    before: approval,
    after: { reviewer_notes: parsed.data.reviewer_notes ?? '' },
    ip,
    userAgent,
  })

  return NextResponse.json({ ok: true, result })
}
