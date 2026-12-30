import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { getSystemConfig } from '@/lib/system-config'
import { PatientDetailClient } from './patient-detail-client'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('{Expediente} de {persona}') }
}
export const dynamic = 'force-dynamic'

export default async function TerapeutaPatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const profile = await requireRole(['admin'])

  if (!profile.therapist_id) {
    redirect('/terapeuta/mis-pacientes')
  }

  const supabase = await createServerClient()
  const adminSupabase = createAdminClient()

  const { data: patient, error } = await supabase
    .from('patients')
    .select('*')
    .eq('id', id)
    .eq('therapist_id', profile.therapist_id)
    .single()

  if (error || !patient) notFound()

  const oneYearAgo = new Date(Date.now() - 365 * 86400_000).toISOString()

  const [config, sessionsRes, paymentsRes, documentsRes, roomsRes, seriesRes, therapistsRes] = await Promise.all([
    // Porcentaje y umbral de reparto, para el "adeudo estimado" del formulario de pago
    getSystemConfig(),
    // Status-filtered server-side: avoids ghost sessions (cancelled_free) without a limit.
    // 1-year lookback captures all attended sessions the payment selector might need.
    supabase
      .from('sessions')
      .select('id, scheduled_at, status, duration_minutes')
      .eq('patient_id', id)
      .in('status', ['attended', 'scheduled', 'confirmed'])
      .gte('scheduled_at', oneYearAgo)
      .order('scheduled_at', { ascending: false }),
    supabase
      .from('payments')
      .select('id, amount, created_at, payment_method, receipt_verified')
      .eq('patient_id', id)
      .order('created_at', { ascending: false })
      .limit(10),
    // Admin client bypasses RLS — ownership already validated above (§1)
    adminSupabase
      .from('patient_documents')
      .select('id, document_type, description, file_name, file_size, created_at')
      .eq('patient_id', id)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase.from('rooms').select('id, name').eq('is_active', true).order('name'),
    supabase
      .from('recurrence_schedules')
      .select('id, series_status, day_of_week, time_of_day, started_at, interval_weeks, is_active')
      .eq('patient_id', id)
      .eq('is_active', true)
      .eq('series_status', 'active')
      .maybeSingle(),
    supabase.from('therapists').select('id, full_name, preferred_name').eq('status', 'active').order('full_name'),
  ])

  return (
    <PatientDetailClient
      patient={patient as never}
      sessions={(sessionsRes.data || []) as never[]}
      payments={(paymentsRes.data || []) as never[]}
      documents={(documentsRes.data || []) as never[]}
      rooms={(roomsRes.data || []) as Array<{ id: string; name: string }>}
      therapistId={profile.therapist_id}
      activeSeries={seriesRes.data as never}
      allTherapists={(therapistsRes.data || []) as Array<{ id: string; full_name: string; preferred_name: string | null }>}
      requestorUserId={profile.user_id}
      configReparto={{
        transfer_therapist_pct: config.transfer_therapist_pct,
        fee_threshold: config.fee_threshold,
      }}
    />
  )
}
