import type { SupabaseClient } from '@supabase/supabase-js'

const TERMINAL = '("cancelled","cancelled_free","cancelled_billed","no_show")'
const LOOKBACK_MS = 8 * 3600_000 // 8h — covers any realistic session/reservation duration

function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && aEnd > bStart
}

export type ConflictResult = {
  roomConflict: boolean
  therapistConflict: boolean
}

export type PreloadedConflicts = {
  roomIntervals: Array<{ start: Date; end: Date }>
  therapistIntervals: Array<{ start: Date; end: Date }>
}

type SessionRow = { scheduled_at: string; duration_minutes?: number | null }
type CalendarRow = { starts_at: string; ends_at?: string | null; room_id?: string | null }
type ReservationRow = { starts_at: string; ends_at: string }

/**
 * Preloads all conflict data for a date range.
 * Use this before recurrence loops to avoid N×queries per instance.
 * Covers all four sources: sessions, room_reservations, private_sessions, calendar_events.
 *
 * When isUnlimitedCapacity=true (e.g. Virtual room), room queries are skipped entirely:
 * roomIntervals will be empty, so no instance is ever blocked by room conflict.
 * Therapist conflicts still apply.
 */
export async function preloadConflicts(
  supabase: SupabaseClient,
  {
    roomId,
    therapistId,
    rangeStart,
    rangeEnd,
    excludeSessionId,
    defaultDuration = 50,
    isUnlimitedCapacity = false,
  }: {
    roomId?: string | null
    therapistId: string
    rangeStart: Date
    rangeEnd: Date
    excludeSessionId?: string
    defaultDuration?: number
    isUnlimitedCapacity?: boolean
  },
): Promise<PreloadedConflicts> {
  const lookbackISO = new Date(rangeStart.getTime() - LOOKBACK_MS).toISOString()
  const endISO = rangeEnd.toISOString()
  const startISO = rangeStart.toISOString()

  // Build therapist sessions query
  let therapistQ = supabase
    .from('sessions')
    .select('scheduled_at, duration_minutes')
    .eq('therapist_id', therapistId)
    .not('status', 'in', TERMINAL)
    .lt('scheduled_at', endISO)
    .gte('scheduled_at', lookbackISO)
  if (excludeSessionId) therapistQ = therapistQ.neq('id', excludeSessionId)

  const baseQueries = [
    therapistQ,
    supabase
      .from('calendar_events')
      .select('starts_at, ends_at, room_id')
      .lt('starts_at', endISO)
      .or(`ends_at.is.null,ends_at.gt.${startISO}`),
  ] as const

  // Unlimited-capacity rooms never generate room conflicts — skip room queries entirely
  const effectiveRoomId = isUnlimitedCapacity ? null : roomId

  let roomQ = effectiveRoomId
    ? supabase
        .from('sessions')
        .select('scheduled_at, duration_minutes')
        .eq('room_id', effectiveRoomId)
        .not('status', 'in', TERMINAL)
        .lt('scheduled_at', endISO)
        .gte('scheduled_at', lookbackISO)
    : null
  if (roomQ && excludeSessionId) roomQ = roomQ.neq('id', excludeSessionId)

  const roomQueries = effectiveRoomId
    ? [
        roomQ!,
        supabase
          .from('room_reservations')
          .select('starts_at, ends_at')
          .eq('room_id', effectiveRoomId)
          .eq('status', 'approved')
          .lt('starts_at', endISO),
        supabase
          .from('private_sessions')
          .select('scheduled_at, duration_minutes')
          .eq('room_id', effectiveRoomId)
          .lt('scheduled_at', endISO)
          .gte('scheduled_at', lookbackISO),
      ]
    : []

  const results = await Promise.all([...baseQueries, ...roomQueries])
  const [therapistRes, eventsRes, ...roomResults] = results as Array<{
    data: unknown[] | null
  }>

  const therapistIntervals: Array<{ start: Date; end: Date }> = []
  const roomIntervals: Array<{ start: Date; end: Date }> = []

  for (const s of (therapistRes.data as SessionRow[] | null) ?? []) {
    const st = new Date(s.scheduled_at)
    therapistIntervals.push({ start: st, end: new Date(st.getTime() + (s.duration_minutes ?? defaultDuration) * 60_000) })
  }

  // Calendar events only block the specific room they're assigned to (not therapist time).
  // If ends_at is null, treat as a 2-hour event.
  if (effectiveRoomId) {
    for (const e of (eventsRes.data as CalendarRow[] | null) ?? []) {
      if (e.room_id !== effectiveRoomId) continue
      const st = new Date(e.starts_at)
      const en = e.ends_at ? new Date(e.ends_at) : new Date(st.getTime() + 120 * 60_000)
      roomIntervals.push({ start: st, end: en })
    }
  }

  if (effectiveRoomId && roomResults.length === 3) {
    const [roomSessionsRes, reservationsRes, privateRes] = roomResults

    for (const s of (roomSessionsRes.data as SessionRow[] | null) ?? []) {
      const st = new Date(s.scheduled_at)
      roomIntervals.push({ start: st, end: new Date(st.getTime() + (s.duration_minutes ?? defaultDuration) * 60_000) })
    }

    for (const r of (reservationsRes.data as ReservationRow[] | null) ?? []) {
      const st = new Date(r.starts_at)
      const en = new Date(r.ends_at)
      // Only include reservations that actually overlap the range
      if (en > rangeStart) roomIntervals.push({ start: st, end: en })
    }

    for (const p of (privateRes.data as SessionRow[] | null) ?? []) {
      const st = new Date(p.scheduled_at)
      roomIntervals.push({ start: st, end: new Date(st.getTime() + (p.duration_minutes ?? defaultDuration) * 60_000) })
    }
  }

  return { roomIntervals, therapistIntervals }
}

/**
 * Point-in-time conflict check against preloaded intervals.
 * Use inside recurrence loops instead of per-instance DB queries.
 */
export function conflictAt(
  preloaded: PreloadedConflicts,
  start: Date,
  end: Date,
  { checkRoom }: { checkRoom: boolean },
): boolean {
  if (checkRoom && preloaded.roomIntervals.some((i) => overlaps(start, end, i.start, i.end))) return true
  return preloaded.therapistIntervals.some((i) => overlaps(start, end, i.start, i.end))
}

/**
 * Single conflict check. Use for one-off validations (create session, approve reschedule, etc.).
 * Covers all four sources: sessions, room_reservations, private_sessions, calendar_events.
 *
 * Pass isUnlimitedCapacity=true for rooms with no physical capacity limit (e.g. Virtual):
 * roomConflict will always be false; therapistConflict still applies.
 */
export async function checkConflicts(
  supabase: SupabaseClient,
  {
    roomId,
    therapistId,
    start,
    end,
    excludeSessionId,
    defaultDuration = 50,
    isUnlimitedCapacity = false,
  }: {
    roomId?: string | null
    therapistId: string
    start: Date
    end: Date
    excludeSessionId?: string
    defaultDuration?: number
    isUnlimitedCapacity?: boolean
  },
): Promise<ConflictResult> {
  const preloaded = await preloadConflicts(supabase, {
    roomId,
    therapistId,
    rangeStart: start,
    rangeEnd: end,
    excludeSessionId,
    defaultDuration,
    isUnlimitedCapacity,
  })
  return {
    roomConflict: !!roomId && !isUnlimitedCapacity && preloaded.roomIntervals.some((i) => overlaps(start, end, i.start, i.end)),
    therapistConflict: preloaded.therapistIntervals.some((i) => overlaps(start, end, i.start, i.end)),
  }
}
