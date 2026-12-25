import { ERROR } from '@/lib/labels'
import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { MiAgendaClient } from './mi-agenda-client'
import { businessDayBounds, lunesDeHoyCDMX, lunesDeLaFecha, sumarDiasAFecha } from '@/lib/domain/tiempo'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Mi Agenda') }
}
export const dynamic = 'force-dynamic'

export default async function MiAgendaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const { t } = await getT()
  const profile = await requireRole(['admin'])
  if (!profile.therapist_id) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-brand-muted">
          {t(ERROR.profileNotLinked)}
        </CardContent>
      </Card>
    )
  }

  const sp = await searchParams
  const weekParam = sp.week
  // Semana operativa (lunes a sábado) en hora de CDMX
  const mondayStr = weekParam && /^\d{4}-\d{2}-\d{2}$/.test(weekParam)
    ? lunesDeLaFecha(weekParam)
    : lunesDeHoyCDMX()
  const monday = businessDayBounds(mondayStr).start
  // Fin exclusivo: medianoche CDMX al terminar el sábado
  const saturdayEnd = businessDayBounds(sumarDiasAFecha(mondayStr, 5)).end

  const supabase = await createServerClient()
  const [myRes, otherRes, roomsRes, patientsRes] = await Promise.all([
    supabase
      .from('sessions')
      .select(
        'id, scheduled_at, duration_minutes, status, patient:patients(id, preferred_name, is_free_tier, session_fee), room:rooms(id, name, type), payment:payments(id, receipt_verified, amount)',
      )
      .eq('therapist_id', profile.therapist_id)
      .gte('scheduled_at', monday.toISOString())
      .lt('scheduled_at', saturdayEnd.toISOString())
      .in('status', ['scheduled', 'confirmed', 'attended', 'no_show'])
      .order('scheduled_at', { ascending: true }),
    supabase
      .from('sessions')
      .select('id, scheduled_at, duration_minutes, therapist_id')
      .neq('therapist_id', profile.therapist_id)
      .gte('scheduled_at', monday.toISOString())
      .lt('scheduled_at', saturdayEnd.toISOString())
      .order('scheduled_at', { ascending: true }),
    supabase.from('rooms').select('id, name, type').eq('is_active', true).order('name'),
    supabase
      .from('patients')
      .select('id, full_name, preferred_name, status')
      .eq('therapist_id', profile.therapist_id)
      .in('status', ['active', 'on_hold'])
      .order('preferred_name'),
  ])

  // Orphan payments (no session_id) for this week's patients — needed to warn before double-registration
  const weekPatientIds = [...new Set((myRes.data || []).map((s: Record<string, unknown>) => (s.patient as Record<string, unknown> | null)?.id as string | undefined).filter(Boolean))] as string[]
  const orphanRes = weekPatientIds.length > 0
    ? await supabase.from('payments').select('id, patient_id, created_at').in('patient_id', weekPatientIds).is('session_id', null)
    : { data: [] }

  return (
    <div>
      <PageHeader title={t('Mi Agenda')} description={t('Agenda semanal por franjas horarias.')} />
      <MiAgendaClient
        weekMonday={mondayStr}
        mySessions={(myRes.data || []) as unknown as Parameters<typeof MiAgendaClient>[0]['mySessions']}
        otherBlocks={(otherRes.data || []) as unknown as Parameters<typeof MiAgendaClient>[0]['otherBlocks']}
        rooms={(roomsRes.data || []) as Array<{ id: string; name: string; type: string }>}
        therapistId={profile.therapist_id}
        myPatients={(patientsRes.data || []) as Array<{ id: string; full_name: string; preferred_name: string; status: string }>}
        orphanPayments={(orphanRes.data || []) as Array<{ id: string; patient_id: string; created_at: string }>}
      />
    </div>
  )
}
