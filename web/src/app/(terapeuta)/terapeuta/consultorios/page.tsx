import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { ConsultoriosClient } from '@/app/(admin)/admin/consultorios/consultorios-client'
import { PrivateSessionsClient } from './private-sessions-client'
import { businessDayBounds, fechaCDMX } from '@/lib/domain/tiempo'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('{Salas}') }
}
export const dynamic = 'force-dynamic'

export default async function ConsultoriosTerapeutaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const { t } = await getT()
  const profile = await requireRole(['admin'])
  const supabase = await createServerClient()

  const sp = await searchParams
  const dateParam = sp.date
  // Día pedido (o hoy) en hora de CDMX, y sus límites como instantes UTC
  const dateKey = dateParam || fechaCDMX()
  const { start: dayStart, end: dayEnd } = businessDayBounds(dateKey)

  const [roomsRes, sessionsRes, reservationsRes, therapistsRes, privateRes] = await Promise.all([
    supabase.from('rooms').select('*').eq('is_active', true).order('name'),
    supabase
      .from('sessions')
      .select('id, scheduled_at, duration_minutes, status, room_id, patient:patients(preferred_name), therapist:therapists(preferred_name, full_name)')
      .not('room_id', 'is', null)
      .gte('scheduled_at', dayStart.toISOString())
      .lt('scheduled_at', dayEnd.toISOString())
      .in('status', ['scheduled', 'confirmed', 'attended'])
      .order('scheduled_at'),
    supabase
      .from('room_reservations')
      .select('*')
      .gte('starts_at', dayStart.toISOString())
      .lt('starts_at', dayEnd.toISOString())
      .eq('status', 'approved')
      .order('starts_at'),
    supabase.from('therapists').select('id, preferred_name, full_name').eq('status', 'active').order('preferred_name'),
    supabase
      .from('private_sessions')
      .select('id, scheduled_at, duration_minutes, session_type, event_notes, room:rooms(name)')
      .eq('therapist_id', profile.therapist_id ?? '')
      .order('scheduled_at', { ascending: false })
      .limit(50),
  ])

  return (
    <div>
      <PageHeader
        title={t('{Salas}')}
        description={t('Disponibilidad de {salas}. Para reservar, envía una solicitud a coordinación.')}
      />
      <ConsultoriosClient
        viewDate={dateKey}
        rooms={roomsRes.data || []}
        sessions={(sessionsRes.data || []) as never[]}
        reservations={reservationsRes.data || []}
        therapists={therapistsRes.data || []}
        isSuperadmin={false}
      />
      <PrivateSessionsClient
        rooms={(roomsRes.data || []) as Array<{ id: string; name: string; type: string }>}
        initialSessions={(privateRes.data || []) as never[]}
        therapistId={profile.therapist_id ?? ''}
      />
    </div>
  )
}
