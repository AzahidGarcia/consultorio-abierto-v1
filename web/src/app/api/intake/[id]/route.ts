import { ERROR } from '@/lib/labels'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const patchSchema = z.object({
  action: z.enum(['approve', 'reject']),
  reviewer_notes: z.string().min(3).max(500).optional(),
  // Required when action=approve to create the patient
  therapist_id: z.string().uuid().optional(),
  session_fee: z.number().min(0).max(10000).optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    console.error('[PATCH /api/intake/:id] validation failed:', parsed.error.issues)
    const first = parsed.error.issues[0]
    const field = first?.path.join('.') || 'campo'
    return NextResponse.json({ error: t('Datos inválidos: {campo}.', { campo: field }) }, { status: 400 })
  }

  const supabase = await createServerClient()
  const { data: submission } = await supabase
    .from('intake_submissions').select('*').eq('id', id).single()
  if (!submission) return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })
  if (submission.status !== 'pending') {
    return NextResponse.json({ error: t('Esta solicitud ya fue procesada.') }, { status: 409 })
  }

  if (parsed.data.action === 'reject') {
    const { error } = await supabase.from('intake_submissions').update({
      status: 'rejected',
      reviewed_by: profile.user_id,
      reviewed_at: new Date().toISOString(),
      reviewer_notes: parsed.data.reviewer_notes || null,
    }).eq('id', id)
    if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
    return NextResponse.json({ status: 'rejected' })
  }

  // approve → create patient record
  if (!parsed.data.therapist_id || parsed.data.session_fee === undefined) {
    return NextResponse.json(
      { error: t('Se requiere {profesional} y cuota para aprobar.') },
      { status: 400 },
    )
  }

  const { data: assignedTherapist } = await supabase
    .from('therapists').select('id, status').eq('id', parsed.data.therapist_id).single()
  if (!assignedTherapist || assignedTherapist.status !== 'active') {
    return NextResponse.json(
      { error: t('El registro de {profesional} seleccionado no está activo.') },
      { status: 400 },
    )
  }

  const { data: patient, error: patientError } = await supabase
    .from('patients')
    .insert({
      full_name: submission.full_name,
      preferred_name: submission.preferred_name,
      age_range: submission.age_range || null,
      phone: submission.phone,
      email: submission.email || null,
      emergency_contact_name: submission.emergency_contact_name,
      emergency_contact_phone: submission.emergency_contact_phone,
      reason_for_consultation: submission.reason_for_consultation || null,
      therapist_id: parsed.data.therapist_id,
      session_fee: parsed.data.session_fee,
      intake_source: submission.submitted_by ? 'terapeuta' : 'formulario_web',
      coordinator_notes: null,
    })
    .select()
    .single()

  if (patientError || !patient) {
    return NextResponse.json({ error: t(ERROR.patientCreateFail) }, { status: 500 })
  }

  await supabase.from('intake_submissions').update({
    status: 'approved',
    reviewed_by: profile.user_id,
    reviewed_at: new Date().toISOString(),
    reviewer_notes: parsed.data.reviewer_notes || null,
    patient_id: patient.id,
  }).eq('id', id)

  return NextResponse.json({ status: 'approved', patient_id: patient.id })
}
