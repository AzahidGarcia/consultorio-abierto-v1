import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { CalendarioClient } from './calendario-client'
import { ExportButton } from '@/components/shared/export-button'
import { getSystemConfig } from '@/lib/system-config'
import { lunesDeLaSemanaCDMX } from '@/lib/domain/tiempo'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Calendario') }
}
export const dynamic = 'force-dynamic'

export default async function CalendarioPage() {
  const { t } = await getT()
  const profile = await requireRole(['superadmin', 'readonly'])
  const supabase = await createServerClient()

  // Desde el lunes de la semana pasada (CDMX) y 4 semanas en total: así la
  // semana actual se ve completa (también los días que ya pasaron) y se puede
  // revisar la semana anterior y las dos siguientes.
  const DIA_MS = 24 * 60 * 60 * 1000
  const start = new Date(lunesDeLaSemanaCDMX().getTime() - 7 * DIA_MS)
  const end = new Date(start.getTime() + 28 * DIA_MS)

  const [config, sessionsRes, eventsRes, roomsRes] = await Promise.all([
    getSystemConfig(),
    supabase
      .from('sessions')
      .select('id, scheduled_at, status, duration_minutes, recurrence_group_id, room:rooms(name), patient:patients(preferred_name), therapist:therapists(preferred_name, full_name, color_hex)')
      .gte('scheduled_at', start.toISOString())
      .lt('scheduled_at', end.toISOString())
      .order('scheduled_at', { ascending: true }),
    supabase
      .from('calendar_events')
      .select('*')
      .gte('starts_at', start.toISOString())
      .order('starts_at', { ascending: true }),
    supabase.from('rooms').select('id, name, type').eq('is_active', true).order('name'),
  ])

  return (
    <div>
      <PageHeader
        title={t('Calendario')}
        description={t('{Sesiones} y eventos de la semana pasada, esta semana y las dos siguientes.')}
        actions={profile.role === 'superadmin' ? <ExportButton entity={t('sessions')} label={t('Exportar {sesiones}')} /> : undefined}
      />
      <CalendarioClient
        sessions={(sessionsRes.data || []) as never[]}
        events={(eventsRes.data || [])}
        rooms={(roomsRes.data || []) as Array<{ id: string; name: string; type: string }>}
        isSuperadmin={profile.role === 'superadmin'}
        startHour={config.calendar_start_hour}
        endHour={config.calendar_end_hour}
      />
    </div>
  )
}
