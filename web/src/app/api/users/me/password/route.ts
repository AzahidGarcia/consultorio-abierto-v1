import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createAnonServerClient, createAdminClient, verifyPassword } from '@/lib/supabase/server'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'

const schema = z.object({
  password: z.string().min(8).max(100),
  // Obligatoria salvo que la cuenta tenga must_change_password = true
  // (primer ingreso o contraseña temporal asignada por coordinación).
  current_password: z.string().max(100).optional(),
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
  if (!parsed.success) return NextResponse.json({ error: t('La contraseña debe tener al menos 8 caracteres.') }, { status: 400 })

  // service role: lectura del perfil y limpieza de must_change_password
  // (el rol authenticated no puede escribir esa columna, ver migración 045)
  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('profiles')
    .select('role, must_change_password')
    .eq('user_id', user.id)
    .single()

  // Sin el cambio obligatorio pendiente, se exige la contraseña actual: así una
  // sesión robada (p. ej. equipo compartido) no basta para tomar la cuenta.
  if (!profile?.must_change_password) {
    if (!parsed.data.current_password) {
      return NextResponse.json({ error: t('Debes indicar tu contraseña actual.') }, { status: 400 })
    }
    const valid = await verifyPassword(user.email, parsed.data.current_password)
    if (!valid) {
      return NextResponse.json({ error: t('La contraseña actual es incorrecta.') }, { status: 400 })
    }
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) {
    console.error('[users/me/password] updateUser:', error.message)
    return NextResponse.json({ error: t('No se pudo actualizar la contraseña.') }, { status: 500 })
  }

  await admin.from('profiles').update({ must_change_password: false }).eq('user_id', user.id)

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'auth.users', recordId: user.id, action: 'update',
    userId: user.id, role: profile?.role ?? null,
    after: { own_password_changed: true }, ip, userAgent,
  })

  return NextResponse.json({ ok: true, role: profile?.role ?? null })
}
