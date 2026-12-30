import type { Metadata } from 'next'
import { requireRole } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/layout/header'
import { CalendarioClient } from '@/app/(admin)/admin/calendario/calendario-client'
import { EventosClient } from './eventos-client'
import { getSystemConfig } from '@/lib/system-config'
import { inicioDelDiaCDMX } from '@/lib/domain/tiempo'
import { AsistenteDelPanel } from '@/components/asistente/asistente-del-panel'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Calendario de Eventos') }
}
export const dynamic = 'force-dynamic'

export default async function CalendarioPage() {
  const { t } = await getT()
  const profile = await requireRole(['calendar'])
  const supabase = await createServerClient()

  // Desde hoy a las 00:00 CDMX y 14 días hacia adelante
  const start = inicioDelDiaCDMX()
  const end = new Date(start.getTime() + 14 * 24 * 60 * 60 * 1000)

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
      .select('id, title, description, starts_at, ends_at, is_public')
      .order('starts_at', { ascending: false })
      .limit(40),
    supabase
      .from('rooms')
      .select('id, name, type')
      .eq('is_active', true)
      .neq('type', 'consultorio')
      .order('name'),
  ])

  return (
    <div className="flex flex-col gap-8">
      <div>
        <PageHeader
          title={t('Calendario')}
          description={t('Vista semanal de {sesiones} y eventos. Usa \'Solicitar evento\' para pedir aprobación de coordinación.')}
        />
        <CalendarioClient
          sessions={(sessionsRes.data || []) as never[]}
          events={[]}
          rooms={[]}
          isSuperadmin={false}
          startHour={config.calendar_start_hour}
          endHour={config.calendar_end_hour}
        />
      </div>
      <div>
        <h2 className="text-base font-titulos font-semibold text-brand-text mb-4">{t('Eventos')}</h2>
        <EventosClient
          rooms={roomsRes.data ?? []}
          events={(eventsRes.data ?? []) as never[]}
        />
      </div>
      {/* Se monta aquí y no en el layout porque el layout de calendario es un
          componente de cliente (botón Salir) y no puede leer la configuración del servidor. */}
      <AsistenteDelPanel rol={profile.role} />
    </div>
  )
}
