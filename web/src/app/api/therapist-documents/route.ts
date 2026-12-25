import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { BUCKETS, validateUpload } from '@/lib/storage'
import { getT } from '@/lib/idiomas/servidor'

export async function GET(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }

  const supabase = await createServerClient()
  const therapistId = request.nextUrl.searchParams.get('therapist_id')

  if (profile.role === 'superadmin') {
    let query = supabase
      .from('therapist_documents')
      .select('*, therapist:therapists(preferred_name, full_name)')
      .order('created_at', { ascending: false })
    if (therapistId) query = query.eq('therapist_id', therapistId)
    const { data, error } = await query
    if (error) return NextResponse.json({ error: t('Error al cargar.') }, { status: 500 })
    return NextResponse.json(data || [])
  }

  if (profile.role === 'admin' && profile.therapist_id) {
    const { data, error } = await supabase
      .from('therapist_documents')
      .select('*')
      .eq('therapist_id', profile.therapist_id)
      .order('created_at', { ascending: false })
    if (error) return NextResponse.json({ error: t('Error al cargar.') }, { status: 500 })
    return NextResponse.json(data || [])
  }

  return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
}

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  const therapist_id = formData.get('therapist_id') as string | null
  const title = formData.get('title') as string | null
  const description = formData.get('description') as string | null

  if (!file || !therapist_id || !title) {
    return NextResponse.json({ error: t('Faltan campos requeridos.') }, { status: 400 })
  }
  // Validación en servidor: solo PDF y máximo 4 MB
  const check = validateUpload(t, file, ['application/pdf'])
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status })

  const supabase = await createServerClient()

  const { data: therapist } = await supabase
    .from('therapists')
    .select('id')
    .eq('id', therapist_id)
    .single()
  if (!therapist) return NextResponse.json({ error: t('{Profesional}: registro no encontrado.') }, { status: 404 })

  // Carpeta = therapist_id (las políticas de Storage limitan a cada terapeuta a su carpeta)
  const docId = crypto.randomUUID()
  const filePath = `${therapist_id}/${docId}_original.${check.ext}`

  // Superadmin ya validado arriba → cliente service role para Storage
  const storage = createAdminClient().storage
  const arrayBuffer = await file.arrayBuffer()
  const { error: uploadError } = await storage
    .from(BUCKETS.therapistDocs)
    .upload(filePath, new Uint8Array(arrayBuffer), {
      contentType: check.contentType,
      upsert: false,
    })

  if (uploadError) {
    console.error('[therapist-documents] upload:', uploadError.message)
    return NextResponse.json({ error: t('No se pudo subir el archivo.') }, { status: 500 })
  }

  const { data: record, error: dbError } = await supabase
    .from('therapist_documents')
    .insert({
      id: docId,
      therapist_id,
      title,
      description: description || null,
      file_path: filePath,
      file_name: file.name,
      file_size: file.size,
      sent_by: profile.user_id,
    })
    .select()
    .single()

  if (dbError || !record) {
    await storage.from(BUCKETS.therapistDocs).remove([filePath])
    return NextResponse.json({ error: t('No se pudo registrar el documento.') }, { status: 500 })
  }

  return NextResponse.json(record, { status: 201 })
}
