import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const schema = z.object({
  role: z.enum(['superadmin', 'admin', 'readonly', 'calendar']),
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
  if (profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  if (id === profile.user_id) {
    return NextResponse.json(
      { error: t('No puedes cambiar tu propio rol.') },
      { status: 400 },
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
  const { data: before } = await supabase
    .from('profiles')
    .select('user_id, role')
    .eq('user_id', id)
    .single()
  if (!before) {
    return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })
  }

  // safe_change_role (migración 045) valida en la BD que quien llama sea
  // superadmin activo, que no cambie su propio rol y que no se quite el rol
  // al último superadmin activo. NO hay "fallback" con UPDATE directo: ese
  // camino se saltaba la protección del último superadmin.
  const { error: rpcError } = await supabase.rpc('safe_change_role', {
    target_user_id: id,
    new_role: parsed.data.role,
  })

  if (rpcError) {
    console.error('[users/role] safe_change_role:', rpcError.message)
    // P0001 = RAISE EXCEPTION de la función (mensajes en español pensados para el usuario)
    const isBusinessRule = rpcError.code === 'P0001' || rpcError.code === '42501'
    return NextResponse.json(
      { error: isBusinessRule ? t('No se puede cambiar el rol: debe quedar al menos un superadmin activo y no puedes cambiar tu propio rol.') : t(GENERIC) },
      { status: isBusinessRule ? 409 : 500 },
    )
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'profiles',
    recordId: id,
    action: 'role_change',
    userId: profile.user_id,
    role: profile.role,
    before,
    after: { role: parsed.data.role },
    ip,
    userAgent,
  })

  return NextResponse.json({ ok: true })
}
