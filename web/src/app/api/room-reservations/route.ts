import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const createSchema = z.object({
  room_id: z.string().uuid(),
  starts_at: z.string().datetime(),
  ends_at: z.string().datetime(),
  purpose: z.string().min(3).max(200),
  requester_notes: z.string().max(500).optional(),
})

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (!['superadmin', 'admin', 'calendar'].includes(profile.role)) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  if (new Date(parsed.data.ends_at) <= new Date(parsed.data.starts_at)) {
    return NextResponse.json({ error: t('La hora de fin debe ser posterior al inicio.') }, { status: 400 })
  }

  const supabase = await createServerClient()

  // Calendar users may only reserve non-consultorio rooms
  if (profile.role === 'calendar') {
    const { data: room } = await supabase
      .from('rooms')
      .select('type')
      .eq('id', parsed.data.room_id)
      .single()
    if (!room || room.type === 'consultorio') {
      return NextResponse.json({ error: t('Solo puedes reservar lugares que no sean de tipo {sala}.') }, { status: 403 })
    }
  }

  if (profile.role === 'superadmin') {
    // Superadmin can directly approve — no approval needed
    const { data, error } = await supabase
      .from('room_reservations')
      .insert({
        room_id: parsed.data.room_id,
        reserved_by: profile.user_id,
        starts_at: parsed.data.starts_at,
        ends_at: parsed.data.ends_at,
        purpose: parsed.data.purpose,
        status: 'approved',
      })
      .select()
      .single()
    if (error || !data) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
    return NextResponse.json(data, { status: 201 })
  }

  // Therapist role → create pending_approval
  const { data: approval, error: approvalError } = await supabase
    .from('pending_approvals')
    .insert({
      type: 'room_reservation',
      requested_by_user_id: profile.user_id,
      requested_by_role: profile.role,
      payload_requested: {
        room_id: parsed.data.room_id,
        starts_at: parsed.data.starts_at,
        ends_at: parsed.data.ends_at,
        purpose: parsed.data.purpose,
      },
      requester_notes: parsed.data.requester_notes || null,
    })
    .select()
    .single()

  if (approvalError || !approval) {
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }
  return NextResponse.json(approval, { status: 201 })
}
