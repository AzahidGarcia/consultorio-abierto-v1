import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const patchSchema = z.object({
  action: z.literal('cancel'),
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
  if (profile.role !== 'superadmin' && profile.role !== 'admin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })

  const supabase = await createServerClient()

  const { data: series } = await supabase
    .from('recurrence_schedules')
    .select('id, series_status, therapist_id')
    .eq('id', id)
    .single()

  if (!series) return NextResponse.json({ error: t('Serie no encontrada.') }, { status: 404 })

  // P1: therapist may only cancel their own series
  if (profile.role === 'admin' && series.therapist_id !== profile.therapist_id) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  if (series.series_status === 'cancelled') {
    return NextResponse.json({ error: t('La serie ya está cancelada.') }, { status: 409 })
  }

  const now = new Date().toISOString()

  // Cancel all future scheduled instances belonging to this series
  const { data: cancelled, error: cancelError } = await supabase
    .from('sessions')
    .update({ status: 'cancelled_free', cancelled_at: now })
    .eq('recurrence_group_id', id)
    .eq('status', 'scheduled')
    .gt('scheduled_at', now)
    .select('id')

  if (cancelError) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })

  // Mark the series itself as cancelled and inactive
  const { error: seriesError } = await supabase
    .from('recurrence_schedules')
    .update({ series_status: 'cancelled', is_active: false, ended_at: now.slice(0, 10) })
    .eq('id', id)

  if (seriesError) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'recurrence_schedules',
    recordId:  id,
    action:    'update',
    userId:    profile.user_id,
    role:      profile.role,
    before:    { series_status: 'active' },
    after:     { series_status: 'cancelled', instances_cancelled: cancelled?.length ?? 0 },
    ip, userAgent,
  })

  return NextResponse.json({ ok: true, cancelled: cancelled?.length ?? 0 })
}
