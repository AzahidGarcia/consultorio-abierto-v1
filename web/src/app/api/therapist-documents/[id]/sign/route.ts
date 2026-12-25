import { ERROR } from '@/lib/labels'
import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { BUCKETS, createSignedUrl, validateUpload } from '@/lib/storage'
import { getT } from '@/lib/idiomas/servidor'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'admin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  if (!profile.therapist_id) {
    return NextResponse.json({ error: t(ERROR.profileNotLinked) }, { status: 403 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  // Validación en servidor: el documento firmado debe ser PDF de máximo 4 MB
  const check = validateUpload(t, file, ['application/pdf'])
  if (!check.ok || !file) {
    return NextResponse.json({ error: check.ok ? t('Archivo requerido.') : check.error }, { status: check.ok ? 400 : check.status })
  }

  const supabase = await createServerClient()

  const { data: doc } = await supabase
    .from('therapist_documents')
    .select('id, therapist_id, file_name, status')
    .eq('id', id)
    .single()

  if (!doc) return NextResponse.json({ error: t('Documento no encontrado.') }, { status: 404 })
  if (doc.therapist_id !== profile.therapist_id) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  if (doc.status === 'signed') {
    return NextResponse.json({ error: t('El documento ya fue firmado.') }, { status: 409 })
  }

  // Carpeta del/la terapeuta dueñx del documento (ya validado arriba)
  const filePath = `${profile.therapist_id}/${id}_firmado.pdf`

  const admin = createAdminClient()
  const arrayBuffer = await file.arrayBuffer()
  const { error: uploadError } = await admin.storage
    .from(BUCKETS.therapistDocs)
    .upload(filePath, new Uint8Array(arrayBuffer), {
      contentType: 'application/pdf',
      upsert: true,
    })

  if (uploadError) {
    console.error('[therapist-documents/sign] upload:', uploadError.message)
    return NextResponse.json({ error: t('No se pudo subir el archivo.') }, { status: 500 })
  }

  const { data: updated, error } = await supabase
    .from('therapist_documents')
    .update({
      signed_file_path: filePath,
      status: 'signed',
      signed_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single()

  if (error || !updated) {
    return NextResponse.json({ error: t('No se pudo actualizar el documento.') }, { status: 500 })
  }

  const signedUrl = await createSignedUrl(admin, BUCKETS.therapistDocs, filePath)
  return NextResponse.json({ ...updated, signed_url: signedUrl })
}
