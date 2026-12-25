import { PATIENT_STATUS_LABEL } from '@/lib/labels'
import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { PatientsClient } from './patients-client'
import { ExportButton } from '@/components/shared/export-button'
import type { Patient, Therapist } from '@/types/database'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('{Personas}') }
}
export const dynamic = 'force-dynamic'

export default async function PacientesPage() {
  const { t } = await getT()
  await requireRole(['superadmin'])
  const supabase = await createServerClient()

  const [patientsRes, therapistsRes] = await Promise.all([
    supabase
      .from('patients')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500),
    supabase
      .from('therapists')
      .select('id, full_name, preferred_name')
      .eq('status', 'active')
      .order('preferred_name'),
  ])

  return (
    <div>
      <PageHeader
        title={t('{Personas}')}
        description={t('Listado de {personas} en todos sus estados: {valor}.', { valor: Object.values(PATIENT_STATUS_LABEL).join(', ').toLowerCase() })}
        actions={<ExportButton entity={t('patients')} />}
      />
      <PatientsClient
        initialPatients={(patientsRes.data || []) as Patient[]}
        therapists={(therapistsRes.data || []) as Pick<
          Therapist,
          'id' | 'full_name' | 'preferred_name'
        >[]}
      />
    </div>
  )
}
