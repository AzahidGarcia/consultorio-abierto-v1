import { ERROR } from '@/lib/labels'
import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { MisPagosClient } from './mis-pagos-client'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Mis Pagos') }
}
export const dynamic = 'force-dynamic'

export default async function MisPagosPage() {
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

  const [paymentRequestsRes, patientsRes, therapistRes] = await Promise.all([
    supabase
      .from('pending_approvals')
      .select('id, status, created_at, reviewed_at, requester_notes, reviewer_notes, payload_requested, patient:patients(preferred_name, full_name)')
      .eq('requested_by_user_id', profile.user_id)
      .eq('type', 'payment_request')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('patients')
      .select('id, full_name, preferred_name, status, session_fee, is_free_tier')
      .eq('therapist_id', profile.therapist_id)
      .in('status', ['active', 'on_hold'])
      .order('preferred_name'),
    supabase
      .from('therapists')
      .select('id, balance_policy')
      .eq('id', profile.therapist_id)
      .single(),
  ])

  return (
    <div>
      <PageHeader
        title={t('Mis Pagos')}
        description={t('Registra y da seguimiento a los pagos de tus {personas}. Cada solicitud pasa por aprobación de coordinación.')}
      />
      <MisPagosClient
        userId={profile.user_id}
        therapistId={profile.therapist_id}
        paymentRequests={(paymentRequestsRes.data || []) as Parameters<typeof MisPagosClient>[0]['paymentRequests']}
        myPatients={(patientsRes.data || []) as Parameters<typeof MisPagosClient>[0]['myPatients']}
        balancePolicy={(therapistRes.data?.balance_policy ?? 'arrastrar') as 'arrastrar' | 'liquidar'}
      />
    </div>
  )
}
