import { NextResponse, type NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { createServerClient, createAdminClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { logAction, extractRequestMeta } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'
import { marca, esIdiomaGuardable, COOKIE_IDIOMA_SYNC } from '@/lib/idiomas/nucleo'

const GENERIC = marca('No se pudo procesar la solicitud.')

const patchSchema = z.object({
  full_name: z.string().min(1).max(160).optional(),
  email: z.string().email().max(160).optional(),
  phone: z.string().max(30).nullable().optional(),
  role: z.enum(['superadmin', 'admin', 'readonly', 'calendar']).optional(),
  is_active: z.boolean().optional(),
  // Idioma de la cuenta (null = sin elegir, usa el idioma general). Si la
  // persona tiene una sesión abierta, el cambio le llega en máximo 10 minutos
  // (cookie idioma_sync, ver proxy.ts).
  idioma: z.string().refine(esIdiomaGuardable).nullable().optional(),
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
  if (!parsed.success) return NextResponse.json({ error: t('Datos inválidos.') }, { status: 400 })

  const supabase = await createServerClient()
  const { data: before } = await supabase.from('profiles').select('*').eq('user_id', id).single()
  if (!before) return NextResponse.json({ error: t('No encontrado.') }, { status: 404 })

  const isSelf = id === profile.user_id
  const roleChanges = parsed.data.role !== undefined && parsed.data.role !== before.role
  const deactivates = parsed.data.is_active === false && before.is_active === true

  // Nadie puede quitarse a sí mismx el rol ni desactivar su propia cuenta
  if (isSelf && (roleChanges || deactivates)) {
    return NextResponse.json(
      { error: t('No puedes cambiar tu propio rol ni desactivar tu propia cuenta.') },
      { status: 400 },
    )
  }

  // No se puede desactivar al último superadmin activo
  if (deactivates && before.role === 'superadmin') {
    const { count } = await supabase
      .from('profiles')
      .select('user_id', { count: 'exact', head: true })
      .eq('role', 'superadmin')
      .eq('is_active', true)
      .neq('user_id', id)
    if (!count) {
      return NextResponse.json(
        { error: t('No se puede desactivar al único superadmin activo.') },
        { status: 409 },
      )
    }
  }

  // El cambio de rol pasa SIEMPRE por safe_change_role (protección del último superadmin)
  if (roleChanges) {
    const { error: rpcError } = await supabase.rpc('safe_change_role', {
      target_user_id: id,
      new_role: parsed.data.role,
    })
    if (rpcError) {
      console.error('[users/patch] safe_change_role:', rpcError.message)
      return NextResponse.json(
        { error: t('No se pudo cambiar el rol: debe quedar al menos un superadmin activo.') },
        { status: 409 },
      )
    }
  }

  const profileUpdate: Record<string, unknown> = {}
  if (parsed.data.full_name !== undefined) profileUpdate.full_name = parsed.data.full_name.trim()
  if (parsed.data.email !== undefined) profileUpdate.email = parsed.data.email.toLowerCase()
  if (parsed.data.phone !== undefined) profileUpdate.phone = parsed.data.phone
  if (parsed.data.is_active !== undefined) profileUpdate.is_active = parsed.data.is_active
  if (parsed.data.idioma !== undefined) profileUpdate.idioma = parsed.data.idioma

  // Desde la migración 045, el rol authenticated solo puede editar columnas
  // inofensivas de profiles; los cambios administrativos se hacen con el
  // service role DESPUÉS de validar arriba que quien llama es superadmin.
  const admin = createAdminClient()
  if (Object.keys(profileUpdate).length > 0) {
    const { error } = await admin.from('profiles').update(profileUpdate).eq('user_id', id)
    if (error) {
      console.error('[users/patch] update:', error.message)
      return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
    }
  }

  // Sync email to auth.users if changed
  if (parsed.data.email) {
    const { error: authErr } = await admin.auth.admin.updateUserById(id, {
      email: parsed.data.email,
      email_confirm: true,
    })
    if (authErr) console.error('[users/patch] auth email sync:', authErr.message)
  }

  // Al desactivar una cuenta también se bloquea en Supabase Auth, para que
  // sus sesiones abiertas no puedan renovar el token. Al reactivarla se
  // quita el bloqueo. (La migración 046 además le quita los permisos en la
  // base de datos mientras is_active sea false.)
  if (parsed.data.is_active !== undefined && parsed.data.is_active !== before.is_active) {
    const { error: banErr } = await admin.auth.admin.updateUserById(id, {
      ban_duration: parsed.data.is_active ? 'none' : '876000h', // ~100 años
    })
    if (banErr) console.error('[users/patch] auth ban sync:', banErr.message)
  }

  // Si coordinación cambió su propio idioma aquí, se borra su marca de
  // sincronizado para que el proxy lo copie a su cookie en la siguiente página
  // (a las demás personas les llega en máximo 10 minutos).
  if (isSelf && parsed.data.idioma !== undefined) (await cookies()).delete(COOKIE_IDIOMA_SYNC)

  if (roleChanges) profileUpdate.role = parsed.data.role

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'profiles', recordId: id, action: 'update',
    userId: profile.user_id, role: profile.role,
    before, after: profileUpdate, ip, userAgent,
  })

  return NextResponse.json({ ok: true })
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { t } = await getT()
  const { id } = await params
  const profile = await getProfile()
  if (!profile || !profile.is_active || profile.role !== 'superadmin') {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 403 })
  }
  if (id === profile.user_id) {
    return NextResponse.json({ error: t('No puedes eliminar tu propia cuenta.') }, { status: 400 })
  }

  const supabase = await createServerClient()

  // Fetch profile first so we can log it and handle orphaned profiles
  const { data: profileData } = await supabase.from('profiles').select('*').eq('user_id', id).single()

  // No se puede eliminar al último superadmin activo
  if (profileData?.role === 'superadmin' && profileData.is_active) {
    const { count } = await supabase
      .from('profiles')
      .select('user_id', { count: 'exact', head: true })
      .eq('role', 'superadmin')
      .eq('is_active', true)
      .neq('user_id', id)
    if (!count) {
      return NextResponse.json({ error: t('No se puede eliminar al único superadmin activo.') }, { status: 409 })
    }
  }

  // Try to delete from auth.users; if user doesn't exist there (orphaned profile), proceed anyway
  const admin = createAdminClient()
  const { error: authError } = await admin.auth.admin.deleteUser(id)
  if (authError && !authError.message?.toLowerCase().includes('not found')) {
    console.error('[users/delete] auth:', authError.message)
    return NextResponse.json({ error: t(GENERIC) }, { status: 500 })
  }

  // Delete the profile row directly in case the cascade didn't fire (orphaned profile)
  if (profileData) {
    await admin.from('profiles').delete().eq('user_id', id)
  }

  const { ip, userAgent } = extractRequestMeta(request)
  await logAction({
    tableName: 'profiles', recordId: id, action: 'delete',
    userId: profile.user_id, role: profile.role, before: profileData, ip, userAgent,
  })

  return NextResponse.json({ ok: true })
}
