import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'

const schema = z.object({
  phone: z.string().min(1),
  therapist_id: z.string().uuid(),
  session_fee: z.number().min(0),
})

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: t('Datos inválidos.'), details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    )
  }

  const { phone, therapist_id, session_fee } = parsed.data
  const supabase = await createServerClient()

  const { data, error } = await supabase
    .from('bot_sessions')
    .upsert(
      {
        phone,
        assigned_therapist_id: therapist_id,
        assigned_fee: session_fee,
        last_message_at: new Date().toISOString(),
      },
      { onConflict: 'phone' },
    )
    .select('phone')
    .single()

  if (error) {
    return NextResponse.json({ error: t('No se pudo registrar la pre-autorización.') }, { status: 500 })
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'bot_sessions',
    recordId: data?.phone ?? phone,
    action: 'create',
    userId: profile.user_id,
    role: profile.role,
    after: { phone, therapist_id, session_fee },
    ip,
    userAgent,
  })

  return NextResponse.json({ ok: true })
}
