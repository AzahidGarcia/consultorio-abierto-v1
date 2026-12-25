import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { EventosClient } from '@/app/(calendario)/calendario/eventos-client'
import { siteConfig } from '@/config/site'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Eventos') }
}
export const dynamic = 'force-dynamic'

export default async function EventosTerapeutaPage() {
  const { t } = await getT()
  await requireRole(['admin'])
  const supabase = await createServerClient()

  const [eventsRes, roomsRes] = await Promise.all([
    supabase
      .from('calendar_events')
      .select('id, title, description, starts_at, ends_at, is_public')
      .order('starts_at', { ascending: true }),
    supabase
      .from('rooms')
      .select('id, name, type')
      .eq('is_active', true)
      .neq('type', 'consultorio')
      .order('name'),
  ])

  return (
    <div>
      <PageHeader
        title={t('Eventos')}
        description={t('Actividades y eventos de {nombre}. Usa \'Solicitar evento\' para pedir un nuevo evento a coordinación.', { nombre: siteConfig.name })}
      />
      <EventosClient
        events={(eventsRes.data ?? []) as never[]}
        rooms={roomsRes.data ?? []}
      />
    </div>
  )
}
