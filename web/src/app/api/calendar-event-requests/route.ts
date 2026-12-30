import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { safeDbError } from '@/lib/log'
import { getT } from '@/lib/idiomas/servidor'

const createSchema = z.object({
  title:            z.string().min(1).max(200),
  description:      z.string().max(1000).nullable().optional(),
  starts_at:        z.string().datetime(),
  ends_at:          z.string().datetime(),
  room_id:          z.string().uuid().nullable().optional(),
  is_public:        z.boolean().default(true),
  requester_notes:  z.string().max(500).optional(),
})

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (!['calendar', 'superadmin', 'admin'].includes(profile.role)) {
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

  // calendar role: only non-consultorio rooms allowed
  if (parsed.data.room_id && profile.role === 'calendar') {
    const { data: room } = await supabase
      .from('rooms')
      .select('type')
      .eq('id', parsed.data.room_id)
      .single()
    if (!room || room.type === 'consultorio') {
      return NextResponse.json({ error: t('Solo puedes solicitar lugares que no sean de tipo {sala}.') }, { status: 403 })
    }
  }

  const { data: approval, error } = await supabase
    .from('pending_approvals')
    .insert({
      type: 'calendar_event_request',
      requested_by_user_id: profile.user_id,
      requested_by_role: profile.role,
      payload_requested: {
        title:       parsed.data.title,
        description: parsed.data.description ?? null,
        starts_at:   parsed.data.starts_at,
        ends_at:     parsed.data.ends_at,
        room_id:     parsed.data.room_id ?? null,
        is_public:   parsed.data.is_public,
      },
      requester_notes: parsed.data.requester_notes ?? null,
    })
    .select()
    .single()

  if (error || !approval) {
    console.error('[calendar_event_requests] insert error:', JSON.stringify(safeDbError(error)))
    return NextResponse.json(
      { error: t('No se pudo enviar la solicitud. Intenta de nuevo o contacta a coordinación.') },
      { status: 500 },
    )
  }

  return NextResponse.json(approval, { status: 201 })
}
