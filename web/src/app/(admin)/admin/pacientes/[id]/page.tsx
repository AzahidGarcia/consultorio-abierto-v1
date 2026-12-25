import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { AdminPatientDetailClient } from './admin-patient-detail-client'
import { getT } from '@/lib/idiomas/servidor'

export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Detalle de {persona}') }
}

export default async function PatientPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  await requireRole(['superadmin'])
  const supabase = await createServerClient()

  const [patientRes, sessionsRes, paymentsRes, documentsRes, therapistsRes, seriesRes] = await Promise.all([
    supabase
      .from('patients')
      .select('*, therapist:therapists(id, full_name, preferred_name)')
      .eq('id', id)
      .single(),
    supabase
      .from('sessions')
      .select('id, scheduled_at, status, duration_minutes, session_notes, session_notes_author_id, session_notes_updated_at')
      .eq('patient_id', id)
      .order('scheduled_at', { ascending: false })
      .limit(20),
    supabase
      .from('payments')
      .select('id, amount, created_at, payment_method, receipt_verified')
      .eq('patient_id', id)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('patient_documents')
      .select('id, document_type, description, file_name, file_size, file_path, created_at')
      .eq('patient_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('therapists')
      .select('id, full_name, preferred_name')
      .eq('status', 'active')
      .order('preferred_name'),
    supabase
      .from('recurrence_schedules')
      .select('id, day_of_week, time_of_day, started_at, interval_weeks, therapist_id')
      .eq('patient_id', id)
      .eq('is_active', true)
      .eq('series_status', 'active')
      .maybeSingle(),
  ])

  if (!patientRes.data) notFound()

  // Resolve note authors
  const authorIds = [...new Set(
    (sessionsRes.data || [])
      .map((s) => (s as never as Record<string, unknown>).session_notes_author_id as string | null)
      .filter(Boolean) as string[]
  )]
  const authorsMap: Record<string, string> = {}
  if (authorIds.length > 0) {
    const { data: authorProfiles } = await supabase
      .from('profiles')
      .select('user_id, full_name')
      .in('user_id', authorIds)
    ;(authorProfiles || []).forEach((p) => { authorsMap[p.user_id] = p.full_name })
  }

  return (
    <AdminPatientDetailClient
      patient={patientRes.data as never}
      sessions={(sessionsRes.data || []) as never[]}
      payments={(paymentsRes.data || []) as never[]}
      documents={(documentsRes.data || []) as never[]}
      therapists={(therapistsRes.data || []) as never[]}
      authorsMap={authorsMap}
      activeSeries={seriesRes.data as never}
    />
  )
}
