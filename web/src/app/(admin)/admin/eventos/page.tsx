import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { EventosClient } from './eventos-client'
import { ExportButton } from '@/components/shared/export-button'
import { siteConfig } from '@/config/site'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Eventos') }
}
export const dynamic = 'force-dynamic'

export default async function EventosAdminPage() {
  const { t } = await getT()
  const profile = await requireRole(['superadmin', 'readonly'])
  const supabase = await createServerClient()

  const [eventsRes, roomsRes] = await Promise.all([
    supabase.from('calendar_events').select('*').order('starts_at', { ascending: true }),
    supabase.from('rooms').select('id, name, type').eq('is_active', true).order('name'),
  ])

  return (
    <div>
      <PageHeader
        title={t('Eventos')}
        description={t('Actividades y eventos generales de {nombre}.', { nombre: siteConfig.name })}
        actions={profile.role === 'superadmin' ? <ExportButton entity={t('calendar')} label={t('Exportar eventos')} /> : undefined}
      />
      <EventosClient
        events={eventsRes.data || []}
        rooms={(roomsRes.data || []) as Array<{ id: string; name: string; type: string }>}
        isSuperadmin={profile.role === 'superadmin'}
      />
    </div>
  )
}
