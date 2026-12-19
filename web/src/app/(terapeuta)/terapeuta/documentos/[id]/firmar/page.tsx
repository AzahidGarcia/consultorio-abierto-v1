import { notFound } from 'next/navigation'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { BUCKETS, createSignedUrl } from '@/lib/storage'
import { requireRole } from '@/lib/auth'
import { PdfSigner } from '@/components/pdf/pdf-signer'

export const dynamic = 'force-dynamic'

export default async function FirmarDocumentoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const profile = await requireRole(['admin'])
  const supabase = await createServerClient()

  const { data: doc } = await supabase
    .from('therapist_documents')
    .select('*')
    .eq('id', id)
    .single()

  if (!doc || doc.therapist_id !== profile.therapist_id) notFound()
  if (doc.status === 'signed') {
    // Redirect to list if already signed
    notFound()
  }

  // Bucket privado: URL firmada de 10 min (dueñx del documento validado arriba)
  const documentUrl = await createSignedUrl(createAdminClient(), BUCKETS.therapistDocs, doc.file_path as string)
  if (!documentUrl) notFound()

  return (
    <div className="max-w-4xl mx-auto">
      <PdfSigner
        documentId={id}
        documentUrl={documentUrl}
        documentTitle={doc.title as string}
      />
    </div>
  )
}
