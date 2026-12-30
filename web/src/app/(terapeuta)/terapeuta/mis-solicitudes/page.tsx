import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { MisSolicitudesClient } from './mis-solicitudes-client'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Mis Solicitudes') }
}
export const dynamic = 'force-dynamic'

export default async function MisSolicitudesPage() {
  const { t } = await getT()
  const profile = await requireRole(['admin'])
  const supabase = await createServerClient()

  const [approvalsRes, intakeRes, patientsRes, roomsRes] = await Promise.all([
    supabase
      .from('pending_approvals')
      .select('*, patient:patients(preferred_name, full_name)')
      .eq('requested_by_user_id', profile.user_id)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('intake_submissions')
      .select('id, full_name, preferred_name, status, created_at, reviewer_notes, reviewed_at')
      .eq('submitted_by', profile.user_id)
      .order('created_at', { ascending: false })
      .limit(50),
    profile.therapist_id
      ? supabase
          .from('patients')
          .select('id, full_name, preferred_name, status, session_fee, is_free_tier')
          .eq('therapist_id', profile.therapist_id)
          .in('status', ['active', 'paused'])
          .order('preferred_name')
      : Promise.resolve({ data: [] }),
    supabase
      .from('rooms')
      .select('id, name')
      .eq('is_active', true)
      .order('name'),
  ])

  return (
    <div>
      <PageHeader
        title={t('Mis Solicitudes')}
        description={t('Estado de las solicitudes que has enviado.')}
      />
      <MisSolicitudesClient
        initial={approvalsRes.data || []}
        initialIntake={intakeRes.data || []}
        myPatients={(patientsRes.data || []) as { id: string; full_name: string; preferred_name: string; status: string; session_fee: number; is_free_tier: boolean }[]}
        userId={profile.user_id}
        therapistId={profile.therapist_id ?? null}
        rooms={(roomsRes.data || []) as { id: string; name: string }[]}
      />
    </div>
  )
}
