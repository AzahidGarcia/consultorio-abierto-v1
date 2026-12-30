import { ERROR } from '@/lib/labels'
import type { Metadata } from 'next'
import Link from 'next/link'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { BUCKETS, createSignedUrl } from '@/lib/storage'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FileText, PenLine, CheckCircle2, Clock, Download } from 'lucide-react'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Documentos') }
}
export const dynamic = 'force-dynamic'

interface DocWithUrls {
  id: string; title: string; description: string | null
  status: string; sent_at: string; signed_at: string | null
  file_url: string | null; signed_url: string | null
}

export default async function TerapeutaDocumentosPage() {
  const { t } = await getT()
  const profile = await requireRole(['admin'])
  const supabase = await createServerClient()

  if (!profile.therapist_id) {
    return (
      <div>
        <PageHeader title={t('Documentos')} description={t('Documentos enviados por coordinación para firmar.')} />
        <p className="text-sm text-brand-muted mt-4">{t(ERROR.profileNotLinked)}</p>
      </div>
    )
  }

  const { data: docs } = await supabase
    .from('therapist_documents')
    .select('id, title, description, status, sent_at, signed_at, file_path, signed_file_path')
    .eq('therapist_id', profile.therapist_id)
    .order('created_at', { ascending: false })

  // URLs firmadas de 10 minutos. La consulta de arriba ya filtró por el
  // therapist_id de quien inició sesión, así que se firma con service role.
  const admin = createAdminClient()
  const enriched: DocWithUrls[] = await Promise.all(
    (docs || []).map(async (doc) => ({
      id: doc.id,
      title: doc.title,
      description: doc.description,
      status: doc.status,
      sent_at: doc.sent_at,
      signed_at: doc.signed_at,
      file_url: await createSignedUrl(admin, BUCKETS.therapistDocs, doc.file_path, { download: doc.title }),
      signed_url: await createSignedUrl(admin, BUCKETS.therapistDocs, doc.signed_file_path, { download: `${doc.title}_firmado` }),
    })),
  )

  const pending = enriched.filter((d) => d.status === 'pending')
  const signed = enriched.filter((d) => d.status === 'signed')

  return (
    <div>
      <PageHeader
        title={t('Documentos')}
        description={t('Documentos enviados por coordinación para tu firma.')}
      />

      {enriched.length === 0 ? (
        <Card className="mt-4">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-brand-muted">
            <FileText size={40} className="opacity-30" />
            <p className="text-sm">{t('No tienes documentos pendientes.')}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-6 mt-4">
          {pending.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-brand-muted uppercase tracking-wide mb-3 flex items-center gap-2">
                <Clock size={14} />{' '}{t('Pendientes de firma ({n})', { n: pending.length })}
              </h2>
              <div className="flex flex-col gap-3 stagger-list">
                {pending.map((doc) => (
                  <DocCard key={doc.id} doc={doc} />
                ))}
              </div>
            </section>
          )}

          {signed.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-brand-muted uppercase tracking-wide mb-3 flex items-center gap-2">
                <CheckCircle2 size={14} />{' '}{t('Firmados ({n})', { n: signed.length })}
              </h2>
              <div className="flex flex-col gap-3 stagger-list">
                {signed.map((doc) => (
                  <DocCard key={doc.id} doc={doc} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

async function DocCard({ doc }: { doc: DocWithUrls }) {
  const { t, formatDateTime } = await getT()
  return (
    <Card className="card-lift border border-brand-border hover:border-brand-teal/30">
      <CardContent className="flex flex-wrap items-center gap-4 py-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="shrink-0 w-10 h-10 rounded-lg bg-brand-surface-2 flex items-center justify-center">
            <FileText size={20} className={doc.status === 'signed' ? 'text-brand-teal' : 'text-brand-orange'} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-brand-text truncate">{doc.title}</p>
            {doc.description && <p className="text-xs text-brand-muted truncate">{doc.description}</p>}
            <p className="text-xs text-brand-muted mt-0.5">
              {t('Recibido {fecha}', { fecha: formatDateTime(doc.sent_at) })}{doc.signed_at && <>{t('· Firmado {fecha}', { fecha: formatDateTime(doc.signed_at) })}</>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {doc.status === 'signed' ? (
            <>
              <Badge variant="success">{t('Firmado')}</Badge>
              {doc.file_url && (
                <a href={doc.file_url} target="_blank" rel="noopener noreferrer"
                  className="text-xs text-brand-muted hover:text-brand-text hover:underline">
                  {t('Original')}
                </a>
              )}
              {doc.signed_url && (
                <a href={doc.signed_url} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" leftIcon={<Download size={14} />}>
                    {t('Descargar firmado')}
                  </Button>
                </a>
              )}
            </>
          ) : (
            <>
              <Badge variant="warning">{t('Pendiente')}</Badge>
              {doc.file_url && (
                <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" leftIcon={<Download size={14} />}>
                    {t('Ver / Descargar')}
                  </Button>
                </a>
              )}
              <Link href={`/terapeuta/documentos/${doc.id}/firmar`}>
                <Button size="sm" leftIcon={<PenLine size={14} />}>
                  {t('Firmar')}
                </Button>
              </Link>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
