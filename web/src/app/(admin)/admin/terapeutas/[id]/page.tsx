import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { BUCKETS, createSignedUrl } from '@/lib/storage'
import { requireRole } from '@/lib/auth'
import { TherapistDetailClient } from './therapist-detail-client'
import { getT } from '@/lib/idiomas/servidor'

export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Detalle de {profesional}') }
}

export default async function TherapistDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  await requireRole(['superadmin'])
  const supabase = await createServerClient()

  const [therapistRes, patientsRes, sessionsRes, paymentsRes, docsRes] = await Promise.all([
    supabase.from('therapists').select('*').eq('id', id).single(),
    supabase
      .from('patients')
      .select('id, full_name, preferred_name, status, session_fee, is_free_tier, session_frequency, created_at')
      .eq('therapist_id', id)
      .order('status').order('preferred_name'),
    supabase
      .from('sessions')
      .select('id, scheduled_at, status, duration_minutes, session_notes, session_notes_author_id, session_notes_updated_at, patient:patients(preferred_name, full_name)')
      .eq('therapist_id', id)
      .order('scheduled_at', { ascending: false })
      .limit(20),
    supabase
      .from('payments')
      .select('id, amount, payment_method, receipt_verified, therapist_share, association_share, week_label, created_at, patient:patients(preferred_name, full_name)')
      .eq('therapist_id', id)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('therapist_documents')
      .select('id, title, description, file_path, file_name, file_size, signed_file_path, status, sent_at, signed_at')
      .eq('therapist_id', id)
      .order('created_at', { ascending: false }),
  ])

  if (!therapistRes.data) notFound()

  // Resolve note authors
  const authorIds = [...new Set(
    (sessionsRes.data || [])
      .map((s) => (s as never as Record<string, unknown>).session_notes_author_id as string | null)
      .filter(Boolean) as string[]
  )]
  const authorsMap: Record<string, string> = {}
  if (authorIds.length > 0) {
    const { data: authorProfiles } = await supabase
      .from('profiles').select('user_id, full_name').in('user_id', authorIds)
    ;(authorProfiles || []).forEach((p) => { authorsMap[p.user_id] = p.full_name })
  }

  // Bucket privado: URLs firmadas de 10 min (la página ya exige superadmin)
  const admin = createAdminClient()
  const documents = await Promise.all(
    (docsRes.data || []).map(async (doc) => ({
      ...doc,
      file_url: (await createSignedUrl(admin, BUCKETS.therapistDocs, doc.file_path)) ?? '',
      signed_url: await createSignedUrl(admin, BUCKETS.therapistDocs, doc.signed_file_path),
    })),
  )

  return (
    <TherapistDetailClient
      therapist={therapistRes.data as never}
      patients={(patientsRes.data || []) as never[]}
      sessions={(sessionsRes.data || []) as never[]}
      payments={(paymentsRes.data || []) as never[]}
      authorsMap={authorsMap}
      documents={documents as never[]}
      therapistId={id}
    />
  )
}
