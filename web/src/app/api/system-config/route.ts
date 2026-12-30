import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

export async function GET() {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  const supabase = await createServerClient()
  const { data, error } = await supabase.from('system_config').select('key, value, label, description, updated_at')
  if (error) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  return NextResponse.json(data || [])
}

const patchSchema = z.object({
  key: z.enum([
    'transfer_therapist_pct',
    'cash_therapist_pct',
    'session_duration_minutes',
    'note_min_chars',
    'approval_expiry_hours',
    'cancellation_notice_hours',
  ]),
  value: z.number().finite(),
})

export async function PATCH(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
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

  // Percentage keys must be 0–100
  const pctKeys = ['transfer_therapist_pct', 'cash_therapist_pct']
  if (pctKeys.includes(parsed.data.key) && (parsed.data.value < 0 || parsed.data.value > 100)) {
    return NextResponse.json({ error: t('El porcentaje debe estar entre 0 y 100.') }, { status: 422 })
  }
  if (parsed.data.value < 0) {
    return NextResponse.json({ error: t('El valor no puede ser negativo.') }, { status: 422 })
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('system_config')
    .update({ value: parsed.data.value, updated_at: new Date().toISOString(), updated_by: profile.user_id })
    .eq('key', parsed.data.key)
    .select()
    .single()

  if (error || !data) return NextResponse.json({ error: t(GENERIC) }, { status: 500 })

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'system_config',
    recordId: parsed.data.key,
    action: 'update',
    userId: profile.user_id,
    role: profile.role,
    after: { key: parsed.data.key, value: parsed.data.value },
    ip,
    userAgent,
  })

  return NextResponse.json(data)
}
