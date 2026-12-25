import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getClientIp, rateLimit } from '@/lib/rate-limit'
import { getT } from '@/lib/idiomas/servidor'

const schema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().max(160),
  phone: z.string().max(20).optional().or(z.literal('')),
  message: z.string().min(10).max(2000),
})

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const ip = getClientIp(request)
  const rl = rateLimit({
    key: `contact:${ip}`,
    max: 3,
    windowMs: 10 * 60_000,
  })
  if (!rl.ok) {
    return NextResponse.json(
      { error: t('Has alcanzado el límite. Intenta más tarde.') },
      { status: 429 },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const supabase = await createServerClient()
  const { error } = await supabase.from('contact_messages').insert({
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone || null,
    message: parsed.data.message,
    ip_address: ip,
  })

  if (error) {
    return NextResponse.json(
      { error: t('No pudimos guardar tu mensaje.') },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true })
}
