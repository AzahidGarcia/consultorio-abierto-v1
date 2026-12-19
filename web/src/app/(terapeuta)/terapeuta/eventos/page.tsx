import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { EventosClient } from '@/app/(calendario)/calendario/eventos-client'
import { siteConfig } from '@/config/site'

export const metadata: Metadata = { title: 'Eventos' }
export const dynamic = 'force-dynamic'

export default async function EventosTerapeutaPage() {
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
        title="Eventos"
        description={`Actividades y eventos de ${siteConfig.name}. Usa 'Solicitar evento' para pedir un nuevo evento a coordinación.`}
      />
      <EventosClient
        events={(eventsRes.data ?? []) as never[]}
        rooms={roomsRes.data ?? []}
      />
    </div>
  )
}
