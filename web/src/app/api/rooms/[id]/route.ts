import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { getT } from '@/lib/idiomas/servidor'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  if (profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  const { id } = await params
  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }

  const allowed = ['unlimited_capacity', 'is_active', 'name'] as const
  type AllowedKey = typeof allowed[number]
  const patch: Partial<Record<AllowedKey, unknown>> = {}
  for (const key of allowed) {
    if (body !== null && typeof body === 'object' && key in (body as object)) {
      patch[key] = (body as Record<string, unknown>)[key]
    }
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: t('Sin campos para actualizar.') }, { status: 400 })
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('rooms')
    .update(patch)
    .eq('id', id)
    .select()
    .single()

  if (error || !data) {
    return NextResponse.json({ error: t('No se pudo actualizar: {sala}.') }, { status: 500 })
  }

  return NextResponse.json(data)
}
