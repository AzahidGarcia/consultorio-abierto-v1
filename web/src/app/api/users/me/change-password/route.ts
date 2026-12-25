import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createAnonServerClient, createServerClient, verifyPassword } from '@/lib/supabase/server'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'

const schema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8).max(100),
})

export async function PATCH(request: NextRequest) {
  const { t } = await getT()
  const supabase = await createAnonServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: t('La nueva contraseña debe tener al menos 8 caracteres.') }, { status: 400 })
  }

  // Verifica la contraseña actual con un cliente desechable (no altera la sesión)
  const valid = await verifyPassword(user.email, parsed.data.current_password)
  if (!valid) {
    return NextResponse.json({ error: t('La contraseña actual es incorrecta.') }, { status: 400 })
  }

  const { error: updateError } = await supabase.auth.updateUser({ password: parsed.data.new_password })
  if (updateError) {
    console.error('[users/me/change-password] updateUser:', updateError.message)
    return NextResponse.json({ error: t('No se pudo actualizar la contraseña.') }, { status: 500 })
  }

  const admin = await createServerClient()
  const { data: profile } = await admin.from('profiles').select('role').eq('user_id', user.id).single()

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'auth.users', recordId: user.id, action: 'update',
    userId: user.id, role: profile?.role ?? null,
    after: { own_password_changed: true, method: 'voluntary_change' }, ip, userAgent,
  })

  return NextResponse.json({ ok: true })
}
