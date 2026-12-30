import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { getSystemConfig } from '@/lib/system-config'
import {
  BUSINESS_TIMEZONE, BUSINESS_UTC_OFFSET, SLOT_STEP,
  businessDayBounds, businessHours, dayOfWeek, minutesSince, slotIso, slotLabel,
} from '@/lib/availability'
import { getT } from '@/lib/idiomas/servidor'

// Minutos = "minutos desde la medianoche en CDMX" de la fecha pedida
// (ver lib/availability.ts). El horario sale de system_config.

/**
 * GET /api/rooms/[id]/availability?date=YYYY-MM-DD&duration=50
 * Returns available time slots for a room on a given date,
 * respecting the clinic's working hours.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }

  const { id: roomId } = await params
  const supabase = await createServerClient()

  // Calendar role may only query availability for non-consultorio rooms
  const { data: room } = await supabase.from('rooms').select('type, unlimited_capacity').eq('id', roomId).single()
  if (profile.role === 'calendar') {
    if (!room || room.type === 'consultorio') {
      return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
    }
  }

  // Unlimited-capacity rooms (e.g. Virtual) have no room-level conflicts —
  // return all working-hour slots without querying busy intervals for the room.
  const isUnlimitedCapacity = room?.unlimited_capacity ?? false

  const date = request.nextUrl.searchParams.get('date')
  const durationRaw = request.nextUrl.searchParams.get('duration')
  const duration = Math.max(15, Math.min(240, Number(durationRaw) || 50))

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: t('Parámetro date requerido (YYYY-MM-DD).') }, { status: 400 })
  }

  // Horario de atención configurable y límites del día en CDMX
  const dow = dayOfWeek(date) // 0=Sun, 6=Sat
  const isWeekend = dow === 0 || dow === 6
  const config = await getSystemConfig()
  const { firstSlot: SLOT_START, lastSlot: LAST_SLOT } = businessHours(config, duration)
  const { start: dayStart, end: dayEnd } = businessDayBounds(date)

  // Unlimited-capacity rooms: skip all room-based busy queries, return all slots
  const busy: Array<[number, number]> = []

  if (!isUnlimitedCapacity) {
    const [sessionsRes, reservationsRes, privateRes, eventsRes] = await Promise.all([
      supabase
        .from('sessions')
        .select('scheduled_at, duration_minutes')
        .eq('room_id', roomId)
        .gte('scheduled_at', dayStart.toISOString())
        .lt('scheduled_at', dayEnd.toISOString())
        .not('status', 'in', '("cancelled","cancelled_free","cancelled_billed","no_show")'),
      supabase
        .from('room_reservations')
        .select('starts_at, ends_at')
        .eq('room_id', roomId)
        .lt('starts_at', dayEnd.toISOString())
        .eq('status', 'approved'),
      supabase
        .from('private_sessions')
        .select('scheduled_at, duration_minutes')
        .eq('room_id', roomId)
        .gte('scheduled_at', dayStart.toISOString())
        .lt('scheduled_at', dayEnd.toISOString()),
      // Calendar events are institution-wide — they block all rooms
      supabase
        .from('calendar_events')
        .select('starts_at, ends_at')
        .lt('starts_at', dayEnd.toISOString())
        .or(`ends_at.is.null,ends_at.gt.${dayStart.toISOString()}`),
    ])

    for (const s of sessionsRes.data || []) {
      const startMin = minutesSince(dayStart, s.scheduled_at)
      busy.push([startMin, startMin + (s.duration_minutes || 50)])
    }
    for (const r of reservationsRes.data || []) {
      if (new Date(r.ends_at) > dayStart) {
        busy.push([minutesSince(dayStart, r.starts_at), minutesSince(dayStart, r.ends_at)])
      }
    }
    for (const p of privateRes.data || []) {
      const startMin = minutesSince(dayStart, p.scheduled_at)
      busy.push([startMin, startMin + (p.duration_minutes || 50)])
    }
    for (const e of eventsRes.data || []) {
      // Evento sin hora de fin: bloquea el resto del día
      busy.push([minutesSince(dayStart, e.starts_at), e.ends_at ? minutesSince(dayStart, e.ends_at) : 24 * 60])
    }
  } else {
    // Unlimited capacity: only calendar events (institution closures) block the room
    const { data: events } = await supabase
      .from('calendar_events')
      .select('starts_at, ends_at')
      .lt('starts_at', dayEnd.toISOString())
      .or(`ends_at.is.null,ends_at.gt.${dayStart.toISOString()}`)
    for (const e of events || []) {
      // Evento sin hora de fin: bloquea el resto del día
      busy.push([minutesSince(dayStart, e.starts_at), e.ends_at ? minutesSince(dayStart, e.ends_at) : 24 * 60])
    }
  }

  // Generate slots within working hours, filter out busy ones
  const available: number[] = []
  for (let slot = SLOT_START; slot <= LAST_SLOT; slot += SLOT_STEP) {
    const slotEnd = slot + duration
    const isBusy = busy.some(([bs, be]) => slot < be && slotEnd > bs)
    if (!isBusy) available.push(slot)
  }

  return NextResponse.json({
    date,
    room_id: roomId,
    duration,
    // "HH:MM" en hora local de CDMX + los mismos bloques con desplazamiento explícito
    available: available.map(slotLabel),
    available_iso: available.map((m) => slotIso(date, m)),
    timezone: BUSINESS_TIMEZONE,
    utc_offset: BUSINESS_UTC_OFFSET,
    is_weekend: isWeekend,
    is_unlimited_capacity: isUnlimitedCapacity,
  })
}
