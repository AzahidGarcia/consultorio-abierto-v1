import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { BUCKETS, createSignedUrl, toStoragePath } from '@/lib/storage'
import { getT } from '@/lib/idiomas/servidor'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('therapist_documents')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })

  // Therapist can only access their own
  if (profile.role === 'admin') {
    if (data.therapist_id !== profile.therapist_id) {
      return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
    }
  } else if (profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  // El bucket es privado: se entregan URLs firmadas de 10 minutos.
  // Permisos ya validados arriba → cliente service role para firmar.
  const admin = createAdminClient()
  const fileUrl = await createSignedUrl(admin, BUCKETS.therapistDocs, data.file_path)
  const signedUrl = await createSignedUrl(admin, BUCKETS.therapistDocs, data.signed_file_path)

  return NextResponse.json({ ...data, file_url: fileUrl, signed_url: signedUrl })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const supabase = await createServerClient()
  const { data } = await supabase
    .from('therapist_documents')
    .select('file_path, signed_file_path')
    .eq('id', id)
    .single()

  if (!data) return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })

  const paths = [data.file_path, data.signed_file_path]
    .map((v) => toStoragePath(v, BUCKETS.therapistDocs))
    .filter(Boolean) as string[]
  if (paths.length > 0) await createAdminClient().storage.from(BUCKETS.therapistDocs).remove(paths)
  await supabase.from('therapist_documents').delete().eq('id', id)

  return NextResponse.json({ ok: true })
}
