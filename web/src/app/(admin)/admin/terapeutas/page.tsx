import { ENTITY } from '@/lib/labels'
import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { TerapeutasClient } from './terapeutas-client'
import { ExportButton } from '@/components/shared/export-button'

export const metadata: Metadata = { title: ENTITY.Therapists }
export const dynamic = 'force-dynamic'

export default async function TerapeutasAdminPage() {
  const profile = await requireRole(['superadmin', 'readonly'])
  const supabase = await createServerClient()

  const { data: therapists } = await supabase
    .from('therapists')
    .select('id, full_name, preferred_name, photo_url, specialties, status, is_public, email, schedule_days, display_id')
    .order('preferred_name', { ascending: true })

  // Patient count per therapist
  const { data: patientCounts } = await supabase
    .from('patients')
    .select('therapist_id')
    .in('status', ['active', 'paused'])

  const countMap = new Map<string, number>()
  ;(patientCounts || []).forEach((p) => {
    countMap.set(p.therapist_id, (countMap.get(p.therapist_id) || 0) + 1)
  })

  const enriched = (therapists || []).map((t) => ({
    ...t,
    _patient_count: countMap.get(t.id) || 0,
  }))

  return (
    <div>
      <PageHeader
        title={ENTITY.Therapists}
        description={`Directorio interno con datos de contacto, disponibilidad y ${ENTITY.patients} a cargo.`}
        actions={<ExportButton entity="therapists" />}
      />
      <TerapeutasClient therapists={enriched} role={profile.role === 'superadmin' ? 'superadmin' : 'readonly'} />
    </div>
  )
}
