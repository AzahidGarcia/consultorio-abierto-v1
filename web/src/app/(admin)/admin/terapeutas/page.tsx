import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { TerapeutasClient } from './terapeutas-client'
import { ExportButton } from '@/components/shared/export-button'
import { puedeExportar } from '@/lib/permisos-exportar'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('{tituloProfesionales}') }
}
export const dynamic = 'force-dynamic'

export default async function TerapeutasAdminPage() {
  const { t } = await getT()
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

  const enriched = (therapists || []).map((item) => ({
    ...item,
    _patient_count: countMap.get(item.id) || 0,
  }))

  return (
    <div>
      <PageHeader
        title={t('{tituloProfesionales}')}
        description={t('Directorio interno con datos de contacto, disponibilidad y {personas} a cargo.')}
        // La página admite al rol Lectura (requireRole), pero el servidor solo deja
        // exportar a coordinación: el botón sigue la misma regla (lib/permisos-exportar.ts).
        actions={puedeExportar(profile) ? <ExportButton entity="therapists" /> : undefined}
      />
      <TerapeutasClient therapists={enriched} role={profile.role === 'superadmin' ? 'superadmin' : 'readonly'} />
    </div>
  )
}
