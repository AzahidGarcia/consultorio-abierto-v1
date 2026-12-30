import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { BUCKETS, validateUpload } from '@/lib/storage'
import { getProfile } from '@/lib/auth'
import { registrarPago } from '@/lib/domain/pagos'
import { getT } from '@/lib/idiomas/servidor'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (profile.role !== 'admin' && profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  const notes = (formData.get('notes') as string | null)?.trim() || null

  if (!file) return NextResponse.json({ error: t('Comprobante requerido.') }, { status: 400 })
  // Validación en servidor: PDF/JPG/PNG/WEBP de máximo 4 MB
  const check = validateUpload(t, file)
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status })

  const supabase = await createServerClient()

  const { data: session } = await supabase
    .from('sessions')
    .select('*, patient:patients(id, session_fee, is_free_tier, therapist_id)')
    .eq('id', id)
    .single()

  if (!session) return NextResponse.json({ error: t('{Sesion} no encontrada.') }, { status: 404 })

  if (profile.role === 'admin' && session.therapist_id !== profile.therapist_id) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  // Carpeta = therapist_id de la sesión (convención de las políticas de Storage).
  // Permisos validados arriba → cliente service role para Storage.
  const filePath = `${session.therapist_id}/session_${id}/recibo_${Date.now()}.${check.ext}`
  const storage = createAdminClient().storage

  const arrayBuffer = await file.arrayBuffer()
  const { error: uploadError } = await storage
    .from(BUCKETS.paymentReceipts)
    .upload(filePath, new Uint8Array(arrayBuffer), {
      contentType: check.contentType,
      upsert: true,
    })

  if (uploadError) {
    console.error('[sessions/receipt] upload:', uploadError.message)
    return NextResponse.json({ error: t('No se pudo subir el archivo.') }, { status: 500 })
  }

  // Se guarda la RUTA del objeto; para verlo se usa GET /api/payments/[id]/receipt
  const receiptUrl = filePath

  const amount = Number(session.patient?.session_fee || 0)

  // Reparto y semana se calculan en el comando central (lib/domain/pagos.ts).
  // Se pasa la tarifa del/la paciente para que el umbral se evalúe contra ella,
  // y la fecha de la sesión para que el pago caiga en la semana de la sesión.
  const { data: payment, error: payError } = await registrarPago(supabase, {
    session_id: id,
    patient_id: session.patient_id,
    therapist_id: session.therapist_id,
    amount,
    payment_method: 'transfer',
    sessionFee: session.patient?.session_fee,
    sessionDate: session.scheduled_at,
    receipt_url: receiptUrl,
    verified: false,
  })

  if (payError || !payment) {
    await storage.from(BUCKETS.paymentReceipts).remove([filePath])
    return NextResponse.json({ error: t('No se pudo registrar el pago.') }, { status: 500 })
  }

  const sessionUpdate: Record<string, unknown> = { status: 'attended' }
  if (notes) {
    sessionUpdate.session_notes = notes
    sessionUpdate.session_notes_author_id = profile.user_id
    sessionUpdate.session_notes_updated_at = new Date().toISOString()
  }

  await supabase.from('sessions').update(sessionUpdate).eq('id', id)

  return NextResponse.json({ payment, receipt_url: receiptUrl }, { status: 201 })
}
