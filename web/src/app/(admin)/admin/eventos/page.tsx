import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { EventosClient } from './eventos-client'
import { ExportButton } from '@/components/shared/export-button'
import { siteConfig } from '@/config/site'

export const metadata: Metadata = { title: 'Eventos' }
export const dynamic = 'force-dynamic'

export default async function EventosAdminPage() {
  const profile = await requireRole(['superadmin', 'readonly'])
  const supabase = await createServerClient()

  const [eventsRes, roomsRes] = await Promise.all([
    supabase.from('calendar_events').select('*').order('starts_at', { ascending: true }),
    supabase.from('rooms').select('id, name, type').eq('is_active', true).order('name'),
  ])

  return (
    <div>
      <PageHeader
        title="Eventos"
        description={`Actividades y eventos generales de ${siteConfig.name}.`}
        actions={profile.role === 'superadmin' ? <ExportButton entity="calendar" label="Exportar eventos" /> : undefined}
      />
      <EventosClient
        events={eventsRes.data || []}
        rooms={(roomsRes.data || []) as Array<{ id: string; name: string; type: string }>}
        isSuperadmin={profile.role === 'superadmin'}
      />
    </div>
  )
}
