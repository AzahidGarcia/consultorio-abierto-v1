import { ENTITY } from '@/lib/labels'
import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { ApprovalsBoard } from './approvals-board'

export const metadata: Metadata = { title: 'Aprobaciones' }
export const dynamic = 'force-dynamic'

export default async function AprobacionesPage() {
  await requireRole(['superadmin'])
  const supabase = await createServerClient()

  const [pendingRes, historyRes, intakeRes, therapistsRes] = await Promise.all([
    supabase
      .from('pending_approvals')
      .select(
        '*, patient:patients(id, preferred_name, full_name), requester:profiles!pending_approvals_requested_by_user_id_fkey(full_name, role)',
      )
      .eq('status', 'pending')
      .order('created_at', { ascending: false }),
    supabase
      .from('pending_approvals')
      .select(
        '*, patient:patients(id, preferred_name, full_name), requester:profiles!pending_approvals_requested_by_user_id_fkey(full_name, role)',
      )
      .neq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('intake_submissions')
      .select('*, preferred_therapist:therapists!intake_submissions_preferred_therapist_id_fkey(id, preferred_name, full_name)')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('therapists')
      .select('id, preferred_name, full_name')
      .eq('status', 'active')
      .order('preferred_name'),
  ])

  return (
    <div>
      <PageHeader
        title="Aprobaciones"
        description={`Solicitudes de ${ENTITY.therapists} y nuevos ingresos que requieren revisión.`}
      />
      <ApprovalsBoard
        initialPending={pendingRes.data || []}
        initialHistory={historyRes.data || []}
        intakeSubmissions={intakeRes.data || []}
        therapists={therapistsRes.data || []}
      />
    </div>
  )
}
