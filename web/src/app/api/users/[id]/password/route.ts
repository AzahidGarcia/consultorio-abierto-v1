import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const patchSchema = z.object({
  password: z.string().min(8).max(100),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })
  }
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: t('La contraseña debe tener al menos 8 caracteres.') }, { status: 400 })

  // Superadmin validado arriba → service role para Auth y para must_change_password
  const supabase = createAdminClient()
  const { error } = await supabase.auth.admin.updateUserById(id, {
    password: parsed.data.password,
  })
  if (error) {
    console.error('[users/password] auth:', error.message)
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }

  // Mark must_change_password so user is prompted on next login
  await supabase.from('profiles').update({ must_change_password: true }).eq('user_id', id)

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'auth.users', recordId: id, action: 'update',
    userId: profile.user_id, role: profile.role,
    after: { password_changed: true }, ip, userAgent,
  })

  return NextResponse.json({ ok: true })
}
