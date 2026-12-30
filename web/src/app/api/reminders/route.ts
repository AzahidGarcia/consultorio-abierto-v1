import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getUser } from '@/lib/auth'
import { getT } from '@/lib/idiomas/servidor'

const createSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().max(1000).optional().nullable(),
  due_at: z.string().datetime().optional().nullable(),
})

export async function GET() {
  const { t } = await getT()
  const user = await getUser()
  if (!user) return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('user_reminders')
    .select('*')
    .eq('user_id', user.id)
    .order('completed', { ascending: true })
    .order('due_at', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) return NextResponse.json({ error: t('Error al obtener recordatorios.') }, { status: 500 })
  return NextResponse.json(data || [])
}

export async function POST(request: NextRequest) {
  const { t } = await getT()
  const user = await getUser()
  if (!user) return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })

  const body = await request.json().catch(() => null)
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: t(parsed.error.issues[0]?.message ?? 'Datos inválidos.') }, { status: 400 })

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('user_reminders')
    .insert({ user_id: user.id, ...parsed.data })
    .select()
    .single()

  if (error) return NextResponse.json({ error: t('Error al crear recordatorio.') }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
