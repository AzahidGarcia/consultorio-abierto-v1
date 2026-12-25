import { ERROR, NAV_LABEL } from '@/lib/labels'
import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { MisPacientesClient } from './mis-pacientes-client'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t(NAV_LABEL.myPatients) }
}
export const dynamic = 'force-dynamic'

export default async function MisPacientesPage() {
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
  const supabase = await createServerClient()
  const { data } = await supabase
    .from('patients')
    .select('id, full_name, preferred_name, status, session_fee, is_free_tier, onboarding_completed, display_id')
    .eq('therapist_id', profile.therapist_id)
    .order('preferred_name')

  return (
    <div>
      <PageHeader
        title={t(NAV_LABEL.myPatients)}
        description={t('{Personas} a tu cargo. Haz clic para ver {expediente}. Usa \'Solicitar registro\' para pedir que se agregue a alguien.')}
      />
      <MisPacientesClient patients={data || []} therapistId={profile.therapist_id} />
    </div>
  )
}
