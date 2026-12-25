import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getUser } from '@/lib/auth'
import { getT } from '@/lib/idiomas/servidor'

const patchSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  body: z.string().max(1000).optional().nullable(),
  due_at: z.string().datetime().optional().nullable(),
  completed: z.boolean().optional(),
})

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { t } = await getT()
  const user = await getUser()
  if (!user) return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })

  const { id } = await params
  const body = await request.json().catch(() => null)
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: t(parsed.error.issues[0]?.message ?? 'Datos inválidos.') }, { status: 400 })

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('user_reminders')
    .update(parsed.data)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: t('Error al actualizar.') }, { status: 500 })
  if (!data) return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })
  return NextResponse.json(data)
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { t } = await getT()
  const user = await getUser()
  if (!user) return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })

  const { id } = await params
  const supabase = await createServerClient()
  const { error } = await supabase
    .from('user_reminders')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ error: t('Error al eliminar.') }, { status: 500 })
  return new NextResponse(null, { status: 204 })
}
