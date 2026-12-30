import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { BUCKETS, createSignedUrl, validateUpload } from '@/lib/storage'
import { getT } from '@/lib/idiomas/servidor'

/**
 * GET /api/payments/[id]/receipt
 * Redirige a una URL firmada (10 min) del comprobante. El bucket es privado,
 * así que esta es la única forma de verlo. Permisos: superadmin, o el/la
 * terapeuta dueñx del pago.
 */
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
  if (profile.role !== 'superadmin' && profile.role !== 'admin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const admin = createAdminClient()
  const { data: payment } = await admin
    .from('payments')
    .select('id, therapist_id, receipt_url')
    .eq('id', id)
    .single()
  if (!payment || !payment.receipt_url) {
    return NextResponse.json({ error: t('Comprobante no encontrado.') }, { status: 404 })
  }
  if (profile.role === 'admin' && payment.therapist_id !== profile.therapist_id) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  // receipt_url guarda la ruta del objeto (o una URL pública antigua: toStoragePath la convierte)
  const url = await createSignedUrl(admin, BUCKETS.paymentReceipts, payment.receipt_url)
  if (!url) return NextResponse.json({ error: t('No se pudo generar el enlace.') }, { status: 500 })
  return NextResponse.redirect(url)
}

/** POST /api/payments/[id]/receipt — sube o reemplaza el comprobante (solo superadmin). */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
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
  // Validación en servidor: PDF/JPG/PNG/WEBP de máximo 4 MB
  const check = validateUpload(t, file)
  if (!check.ok || !file) {
    return NextResponse.json({ error: check.ok ? t('Archivo requerido.') : check.error }, { status: check.ok ? 400 : check.status })
  }

  const supabase = await createServerClient()

  const { data: payment } = await supabase
    .from('payments')
    .select('id, therapist_id')
    .eq('id', id)
    .single()
  if (!payment) return NextResponse.json({ error: t('Pago no encontrado.') }, { status: 404 })

  // Carpeta = therapist_id del pago (convención de las políticas de Storage)
  const filePath = `${payment.therapist_id}/${id}/recibo_${Date.now()}.${check.ext}`

  const arrayBuffer = await file.arrayBuffer()
  const { error: uploadError } = await createAdminClient().storage
    .from(BUCKETS.paymentReceipts)
    .upload(filePath, new Uint8Array(arrayBuffer), {
      contentType: check.contentType,
      upsert: true,
    })

  if (uploadError) {
    console.error('[payments/receipt] upload:', uploadError.message)
    return NextResponse.json({ error: t('No se pudo subir el archivo.') }, { status: 500 })
  }

  // Se guarda la RUTA del objeto, no una URL pública
  const { data: updated, error } = await supabase
    .from('payments')
    .update({ receipt_url: filePath })
    .eq('id', id)
    .select()
    .single()

  if (error || !updated) {
    console.error('[payments/receipt] update:', error?.message)
    return NextResponse.json({ error: t('No se pudo actualizar el pago.') }, { status: 500 })
  }

  return NextResponse.json({ receipt_url: filePath })
}
