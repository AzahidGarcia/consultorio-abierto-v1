import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { getT } from '@/lib/idiomas/servidor'

export async function GET() {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  const supabase = await createServerClient()

  const now = new Date()
  const windowEnd = new Date(now)
  windowEnd.setDate(windowEnd.getDate() + 14)

  const [roomsRes, sessionsRes, reservationsRes] = await Promise.all([
    supabase.from('rooms').select('*').eq('is_active', true).order('name'),
    supabase
      .from('sessions')
      .select('id, scheduled_at, duration_minutes, status, room_id, patient:patients(preferred_name), therapist:therapists(preferred_name, full_name)')
      .not('room_id', 'is', null)
      .gte('scheduled_at', now.toISOString())
      .lt('scheduled_at', windowEnd.toISOString())
      .in('status', ['scheduled', 'confirmed']),
    supabase
      .from('room_reservations')
      .select('*')
      .gte('starts_at', now.toISOString())
      .lt('starts_at', windowEnd.toISOString())
      .eq('status', 'approved'),
  ])

  return NextResponse.json({
    rooms: roomsRes.data || [],
    sessions: sessionsRes.data || [],
    reservations: reservationsRes.data || [],
  })
}
