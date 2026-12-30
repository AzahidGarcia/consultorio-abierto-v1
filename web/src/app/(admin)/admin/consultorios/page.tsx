import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { ConsultoriosClient } from './consultorios-client'
import { EventosClient } from '../eventos/eventos-client'
import { getSystemConfig } from '@/lib/system-config'
import { businessDayBounds, fechaCDMX } from '@/lib/domain/tiempo'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('{Salas}') }
}
export const dynamic = 'force-dynamic'

export default async function ConsultoriosAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const { t } = await getT()
  const profile = await requireRole(['superadmin', 'readonly'])
  const supabase = await createServerClient()

  const sp = await searchParams
  const dateParam = sp.date
  // Día pedido (o hoy) en hora de CDMX, y sus límites como instantes UTC
  const dateKey = dateParam || fechaCDMX()
  const { start: dayStart, end: dayEnd } = businessDayBounds(dateKey)

  const [config, roomsRes, sessionsRes, reservationsRes, therapistsRes, eventsRes] = await Promise.all([
    getSystemConfig(),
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
    supabase.from('calendar_events').select('*').order('starts_at', { ascending: true }),
  ])

  return (
    <div className="flex flex-col gap-8">
      <div>
        <PageHeader
          title={t('{Salas}')}
          description={t('Disponibilidad de {salas} por día.')}
        />
        <ConsultoriosClient
          viewDate={dateKey}
          rooms={roomsRes.data || []}
          sessions={(sessionsRes.data || []) as never[]}
          reservations={reservationsRes.data || []}
          therapists={therapistsRes.data || []}
          isSuperadmin={profile.role === 'superadmin'}
          startHour={config.calendar_start_hour}
          endHour={config.calendar_end_hour}
        />
      </div>
      <div>
        <h2 className="text-base font-titulos font-semibold text-brand-text mb-4">{t('Eventos')}</h2>
        <EventosClient
          events={eventsRes.data || []}
          rooms={(roomsRes.data || []) as Array<{ id: string; name: string; type: string }>}
          isSuperadmin={profile.role === 'superadmin'}
        />
      </div>
    </div>
  )
}
