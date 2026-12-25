import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { getSystemConfig } from '@/lib/system-config'
import {
  BUSINESS_TIMEZONE, BUSINESS_UTC_OFFSET, SLOT_STEP,
  businessDayBounds, businessHours, dayOfWeek, minutesSince, slotIso, slotLabel,
} from '@/lib/availability'
import { getT } from '@/lib/idiomas/servidor'

// Todos los minutos de este archivo son "minutos desde la medianoche en CDMX"
// de la fecha pedida (ver lib/availability.ts). Antes se calculaban en UTC y
// los bloques ocupados quedaban desfasados 6 horas.

/**
 * GET /api/availability?date=YYYY-MM-DD&duration=50&room_id=UUID&therapist_id=UUID
 *
 * Returns:
 *   available       — slots free of room AND therapist conflict
 *   therapist_busy  — slots free of room conflict but therapist is already booked
 *                     (shown in UI with a warning marker; require force_therapist to create)
 *
 * Room conflict rules:
 *   - Only the SELECTED room generates room conflicts (not other rooms).
 *   - Rooms with unlimited_capacity=true NEVER generate room conflicts.
 *
 * Therapist conflict rule:
 *   - Never hides a slot. Slots where the therapist is busy are returned in
 *     therapist_busy so the UI can mark them and ask for confirmation.
 */
export async function GET(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }

  const { searchParams } = request.nextUrl
  const date = searchParams.get('date')
  const roomId = searchParams.get('room_id') || null
  const therapistId = searchParams.get('therapist_id') || null
  const durationRaw = searchParams.get('duration')
  const duration = Math.max(15, Math.min(240, Number(durationRaw) || 50))

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: t('Parámetro date requerido (YYYY-MM-DD).') }, { status: 400 })
  }

  const supabase = await createServerClient()

  // Enforce ownership for therapist role: can only query their own availability
  if (profile.role === 'admin') {
    if (therapistId && therapistId !== profile.therapist_id) {
      return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
    }
  }

  // Check if selected room has unlimited capacity (Virtual, etc.)
  let isUnlimitedCapacity = false
  if (roomId) {
    const { data: room } = await supabase
      .from('rooms')
      .select('unlimited_capacity')
      .eq('id', roomId)
      .single()
    isUnlimitedCapacity = room?.unlimited_capacity ?? false
  }

  const dow = dayOfWeek(date)
  const isWeekend = dow === 0 || dow === 6
  // Horario configurable (system_config: calendar_start_hour / calendar_end_hour)
  const config = await getSystemConfig()
  const { firstSlot: SLOT_START, lastSlot: LAST_SLOT } = businessHours(config, duration)

  // Límites del día en CDMX expresados como instantes UTC
  const { start: dayStart, end: dayEnd } = businessDayBounds(date)

  // Build separate busy intervals for room and therapist
  const busyRoom: Array<[number, number]> = []
  const busyTherapist: Array<[number, number]> = []

  const [sessionsRes, reservationsRes, privateRes, eventsRes] = await Promise.all([
    supabase
      .from('sessions')
      .select('scheduled_at, duration_minutes, room_id, therapist_id')
      .gte('scheduled_at', dayStart.toISOString())
      .lt('scheduled_at', dayEnd.toISOString())
      .not('status', 'in', '("cancelled","cancelled_free","cancelled_billed","no_show")'),
    // Room reservations: only query if room is provided AND not unlimited
    roomId && !isUnlimitedCapacity
      ? supabase
          .from('room_reservations')
          .select('starts_at, ends_at, room_id')
          .eq('room_id', roomId)
          .lt('starts_at', dayEnd.toISOString())
          .eq('status', 'approved')
      : Promise.resolve({ data: [] }),
    supabase
      .from('private_sessions')
      .select('scheduled_at, duration_minutes, room_id, therapist_id')
      .gte('scheduled_at', dayStart.toISOString())
      .lt('scheduled_at', dayEnd.toISOString()),
    supabase
      .from('calendar_events')
      .select('starts_at, ends_at')
      .lt('starts_at', dayEnd.toISOString())
      .or(`ends_at.is.null,ends_at.gt.${dayStart.toISOString()}`),
  ])

  for (const s of sessionsRes.data || []) {
    const startMin = minutesSince(dayStart, s.scheduled_at)
    const endMin = startMin + (s.duration_minutes || 50)

    // Room conflict: only the selected room, and only if not unlimited capacity
    if (roomId && !isUnlimitedCapacity && s.room_id === roomId) {
      busyRoom.push([startMin, endMin])
    }

    // Therapist conflict: therapist is booked in ANY room (or virtual)
    if (therapistId && s.therapist_id === therapistId) {
      busyTherapist.push([startMin, endMin])
    }
  }

  for (const r of (reservationsRes as { data: Array<{ starts_at: string; ends_at: string }> | null }).data || []) {
    if (new Date(r.ends_at) > dayStart) {
      busyRoom.push([minutesSince(dayStart, r.starts_at), minutesSince(dayStart, r.ends_at)])
    }
  }

  for (const p of privateRes.data || []) {
    const startMin = minutesSince(dayStart, p.scheduled_at)
    const endMin = startMin + (p.duration_minutes || 50)

    if (roomId && !isUnlimitedCapacity && p.room_id === roomId) {
      busyRoom.push([startMin, endMin])
    }
    if (therapistId && p.therapist_id === therapistId) {
      busyTherapist.push([startMin, endMin])
    }
  }

  // Calendar events block all rooms institution-wide
  for (const e of eventsRes.data || []) {
    const startMin = minutesSince(dayStart, e.starts_at)
    // Evento sin hora de fin: bloquea el resto del día
    const endMin = e.ends_at ? minutesSince(dayStart, e.ends_at) : 24 * 60
    busyRoom.push([startMin, endMin])
    busyTherapist.push([startMin, endMin])
  }

  const isRoomBusy = (slot: number) =>
    busyRoom.some(([bs, be]) => slot < be && slot + duration > bs)

  const isTherapistBusy = (slot: number) =>
    busyTherapist.some(([bs, be]) => slot < be && slot + duration > bs)

  const available: number[] = []
  const therapistBusy: number[] = []

  for (let slot = SLOT_START; slot <= LAST_SLOT; slot += SLOT_STEP) {
    if (isRoomBusy(slot)) continue // hidden — room is physically occupied

    if (isTherapistBusy(slot)) {
      therapistBusy.push(slot) // visible but marked — therapist is busy
    } else {
      available.push(slot)
    }
  }

  return NextResponse.json({
    date,
    room_id: roomId,
    therapist_id: therapistId,
    duration,
    // Etiquetas "HH:MM" en hora local de CDMX (compatibilidad con la UI)
    available: available.map(slotLabel),
    therapist_busy: therapistBusy.map(slotLabel),
    // Los mismos bloques como instantes ISO con desplazamiento explícito
    available_iso: available.map((m) => slotIso(date, m)),
    therapist_busy_iso: therapistBusy.map((m) => slotIso(date, m)),
    timezone: BUSINESS_TIMEZONE,
    utc_offset: BUSINESS_UTC_OFFSET,
    is_weekend: isWeekend,
    is_unlimited_capacity: isUnlimitedCapacity,
  })
}
