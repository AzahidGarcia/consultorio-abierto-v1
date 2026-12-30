import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { getProfile } from '@/lib/auth'
import { getT } from '@/lib/idiomas/servidor'

const schema = z.object({
  phone: z.string().min(8).max(20),
  message: z.string().min(1).max(2000),
})

export async function POST(request: NextRequest) {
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
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const botUrl = process.env.NEXT_PUBLIC_BOT_URL
  const token = process.env.BOT_DEMO_TOKEN
  if (!botUrl) {
    return NextResponse.json(
      { error: t('NEXT_PUBLIC_BOT_URL no configurado.') },
      { status: 500 },
    )
  }

  try {
    const upstream = await fetch(`${botUrl.replace(/\/$/, '')}/demo/simulate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'X-Demo-Token': token } : {}),
      },
      body: JSON.stringify(parsed.data),
    })
    if (!upstream.ok) {
      return NextResponse.json(
        { error: t('El bot respondió con {status}.', { status: upstream.status }) },
        { status: 502 },
      )
    }
    const json = await upstream.json().catch(() => ({}))
    return NextResponse.json(json)
  } catch {
    return NextResponse.json(
      { error: t('No se pudo contactar al bot.') },
      { status: 502 },
    )
  }
}
