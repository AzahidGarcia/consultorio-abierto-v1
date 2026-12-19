import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getUser } from '@/lib/auth'

const createSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().max(1000).optional().nullable(),
  due_at: z.string().datetime().optional().nullable(),
})

export async function GET() {
  const user = await getUser()
  if (!user) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('user_reminders')
    .select('*')
    .eq('user_id', user.id)
    .order('completed', { ascending: true })
    .order('due_at', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) return NextResponse.json({ error: 'Error al obtener recordatorios.' }, { status: 500 })
  return NextResponse.json(data || [])
}

export async function POST(request: NextRequest) {
  const user = await getUser()
  if (!user) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 })

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('user_reminders')
    .insert({ user_id: user.id, ...parsed.data })
    .select()
    .single()

  if (error) return NextResponse.json({ error: 'Error al crear recordatorio.' }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
