import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getSystemConfig } from '@/lib/system-config'
import { registrarPago } from '@/lib/domain/pagos'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const patchSchema = z.object({
  status: z.enum(['attended', 'no_show', 'confirmed', 'cancelled_free', 'cancelled_billed']).optional(),
  cash_payment: z.number().min(0).max(50000).nullable().optional(),
  session_notes: z.string().max(8000).nullable().optional(),
  payment_due: z.boolean().optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const supabase = await createServerClient()
  const { data: before } = await supabase
    .from('sessions')
    .select('*, patient:patients(id, session_fee, is_free_tier), therapist:therapists(id)')
    .eq('id', id)
    .single()

  if (!before) {
    return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })
  }
  if (profile.role === 'admin' && before.therapist_id !== profile.therapist_id) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const update: Record<string, unknown> = {}
  if (parsed.data.status !== undefined) {
    update.status = parsed.data.status
    if (parsed.data.status === 'cancelled_billed' || parsed.data.status === 'cancelled_free') {
      update.cancelled_at = new Date().toISOString()
      update.late_cancel_charged = parsed.data.status === 'cancelled_billed'
    }
  }
  if (parsed.data.session_notes !== undefined) {
    update.session_notes = parsed.data.session_notes
    if (parsed.data.session_notes) {
      update.session_notes_author_id = profile.user_id
      update.session_notes_updated_at = new Date().toISOString()
    }
  }
  // §F: explicit toggle of payment_due (superadmin "mark as paid" button).
  if (parsed.data.payment_due !== undefined) {
    update.payment_due = parsed.data.payment_due
  }

  // §F gate: when marking attended, also compute the payment_due flag.
  // payment_due=true when the session is attended but EITHER:
  //   - session_notes is shorter than note_min_chars (gate), OR
  //   - no cash_payment was provided and no transfer receipt was uploaded
  //     in the same PATCH (we can't tell here, so we treat cash<=>no auto cash
  //     and any other path as potentially due).
  if (parsed.data.status === 'attended') {
    const config = await getSystemConfig()
    const notesLen = (parsed.data.session_notes ?? '').trim().length
    const hasCash = !!(parsed.data.cash_payment && parsed.data.cash_payment > 0)
    update.payment_due = notesLen < config.note_min_chars && !hasCash
  }
  // Manual notes patch (no status change) also re-evaluates the gate so the
  // superadmin can clear payment_due once the therapist writes the notes.
  if (parsed.data.session_notes !== undefined && parsed.data.status === undefined && before.status === 'attended') {
    const config = await getSystemConfig()
    const notesLen = (parsed.data.session_notes ?? '').trim().length
    update.payment_due = notesLen < config.note_min_chars
  }

  const { data: after, error } = await supabase
    .from('sessions')
    .update(update)
    .eq('id', id)
    .select()
    .single()
  if (error || !after) {
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }

  // Record cash payment when therapist marks attended with cash amount.
  if (
    parsed.data.status === 'attended' &&
    parsed.data.cash_payment &&
    parsed.data.cash_payment > 0
  ) {
    // Reparto y semana se calculan en el comando central (lib/domain/pagos.ts).
    // El efectivo se declara en persona, por eso entra ya verificado.
    await registrarPago(supabase, {
      session_id: id,
      patient_id: before.patient_id,
      therapist_id: before.therapist_id,
      amount: parsed.data.cash_payment,
      payment_method: 'cash',
      sessionFee: before.patient?.session_fee,
      sessionDate: before.scheduled_at,
      verified: true,
    })
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'sessions',
    recordId: id,
    action: 'update',
    userId: profile.user_id,
    role: profile.role,
    before,
    after,
    ip,
    userAgent,
  })

  return NextResponse.json(after)
}
