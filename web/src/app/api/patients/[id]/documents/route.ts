import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { BUCKETS, LEGACY_PATIENT_DOCS_BUCKET, createSignedUrl, validateUpload } from '@/lib/storage'
import { safeDbError } from '@/lib/log'
import { getT } from '@/lib/idiomas/servidor'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id: patientId } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }

  // Solo coordinación (superadmin) y el/la terapeuta asignadx ven documentos clínicos
  if (profile.role !== 'superadmin' && profile.role !== 'admin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  // Ownership check uses the user's session client (RLS on patients table works correctly)
  const supabase = await createServerClient()

  if (profile.role === 'admin') {
    const { data: patient } = await supabase
      .from('patients')
      .select('therapist_id')
      .eq('id', patientId)
      .single()
    if (!patient || !profile.therapist_id || !patient.therapist_id || patient.therapist_id !== profile.therapist_id) {
      return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
    }
  }

  // Use admin client for patient_documents reads — ownership already validated above.
  // The SELECT policy patient_documents_therapist requires therapists.user_id which is
  // not populated for real accounts; adminClient bypasses RLS safely here.
  const adminSupabase = createAdminClient()

  // ?doc_id=<uuid> → returns a short-lived signed URL
  const docId = request.nextUrl.searchParams.get('doc_id')
  if (docId) {
    const { data: doc } = await adminSupabase
      .from('patient_documents')
      .select('id, file_path, file_name')
      .eq('id', docId)
      .eq('patient_id', patientId)
      .single()
    if (!doc) return NextResponse.json({ error: t('Documento no encontrado.') }, { status: 404 })
    // URL firmada de 10 min. Respaldo: instalaciones antiguas guardaban en 'patient-docs'.
    const url =
      (await createSignedUrl(adminSupabase, BUCKETS.patientDocuments, doc.file_path, { download: doc.file_name })) ??
      (await createSignedUrl(adminSupabase, LEGACY_PATIENT_DOCS_BUCKET, doc.file_path, { download: doc.file_name }))
    if (!url) return NextResponse.json({ error: t('No se pudo generar el enlace.') }, { status: 500 })
    return NextResponse.json({ url })
  }

  const { data, error } = await adminSupabase
    .from('patient_documents')
    .select('id, document_type, description, file_name, file_size, file_path, created_at')
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: t('No se pudo cargar.') }, { status: 500 })
  return NextResponse.json(data || [])
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id: patientId } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (profile.role !== 'superadmin' && profile.role !== 'admin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const supabase = await createServerClient()

  // admin (terapeuta): verify patient belongs to them
  if (profile.role === 'admin') {
    const { data: ownerCheck } = await supabase
      .from('patients')
      .select('therapist_id')
      .eq('id', patientId)
      .single()
    if (!ownerCheck || !profile.therapist_id || !ownerCheck.therapist_id || profile.therapist_id !== ownerCheck.therapist_id) {
      return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
    }
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  const document_type = formData.get('document_type') as string | null
  const description = formData.get('description') as string | null

  if (!file || !document_type) {
    return NextResponse.json({ error: t('Archivo y tipo de documento son requeridos.') }, { status: 400 })
  }

  // Validación en servidor: PDF/JPG/PNG/WEBP de máximo 4 MB
  const check = validateUpload(t, file)
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status })

  const validTypes = ['comprobante_pago', 'carta_aceptacion', 'acuerdo_confidencialidad', 'identificacion', 'otro']
  if (!validTypes.includes(document_type)) {
    return NextResponse.json({ error: t('Tipo de documento inválido.') }, { status: 400 })
  }

  // superadmin: verify patient exists (admin ownership already checked above)
  if (profile.role === 'superadmin') {
    const { data: patient } = await supabase
      .from('patients')
      .select('id')
      .eq('id', patientId)
      .single()
    if (!patient) {
      return NextResponse.json({ error: t('{Persona}: registro no encontrado.') }, { status: 404 })
    }
  }

  // Build a unique storage path
  // Carpeta = patient_id. La extensión sale del tipo MIME validado, no del nombre.
  const timestamp = Date.now()
  const filePath = `${patientId}/${document_type}_${timestamp}.${check.ext}`

  const arrayBuffer = await file.arrayBuffer()
  const fileBuffer = new Uint8Array(arrayBuffer)

  // Use cookieless admin client so service_role JWT reaches PostgREST/Storage without
  // session-cookie override — BYPASSRLS applies. JS ownership check above already
  // validated that the patient belongs to this therapist.
  const adminSupabase = createAdminClient()

  const { error: uploadError } = await adminSupabase.storage
    .from(BUCKETS.patientDocuments)
    .upload(filePath, fileBuffer, {
      contentType: check.contentType,
      upsert: false,
    })

  if (uploadError) {
    console.error('[patient_documents] upload:', uploadError.message)
    return NextResponse.json(
      { error: t('Ocurrió un error al guardar el archivo. Intenta de nuevo.') },
      { status: 500 },
    )
  }

  const { data: record, error: dbError } = await adminSupabase
    .from('patient_documents')
    .insert({
      patient_id: patientId,
      uploaded_by: profile.user_id,
      document_type: document_type as never,
      description: description || null,
      file_path: filePath,
      file_name: file.name,
      file_size: file.size,
    })
    .select()
    .single()

  if (dbError || !record) {
    console.error('[patient_documents] insert error:', JSON.stringify(safeDbError(dbError)))
    await adminSupabase.storage.from(BUCKETS.patientDocuments).remove([filePath])
    const isPolicy = dbError?.code === '42501' || dbError?.message?.toLowerCase().includes('policy')
    return NextResponse.json(
      { error: isPolicy
          ? t('Sin permiso para registrar documentos de este registro de {persona}. Contacta a coordinación.')
          : t('No se pudo registrar el documento. Intenta de nuevo.') },
      { status: 500 },
    )
  }

  return NextResponse.json(record, { status: 201 })
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id: patientId } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const url = new URL(request.url)
  const docId = url.searchParams.get('doc_id')
  if (!docId) return NextResponse.json({ error: t('Falta doc_id.') }, { status: 400 })

  const supabase = await createServerClient()
  const { data: doc } = await supabase
    .from('patient_documents')
    .select('id, file_path')
    .eq('id', docId)
    .eq('patient_id', patientId)
    .single()

  if (!doc) return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })

  // Se intenta borrar en el bucket actual y en el antiguo (instalaciones previas)
  const adminStorage = createAdminClient().storage
  await adminStorage.from(BUCKETS.patientDocuments).remove([doc.file_path])
  await adminStorage.from(LEGACY_PATIENT_DOCS_BUCKET).remove([doc.file_path])
  await supabase.from('patient_documents').delete().eq('id', docId)

  return NextResponse.json({ ok: true })
}
