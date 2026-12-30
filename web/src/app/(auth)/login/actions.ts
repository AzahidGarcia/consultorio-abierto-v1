'use server'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { z } from 'zod'
import { createAnonServerClient, createServerClient } from '@/lib/supabase/server'
import { defaultRouteForRole } from '@/lib/auth'
import { logAction } from '@/lib/audit'
import { rateLimit } from '@/lib/rate-limit'
import { tieneSegundoPaso, RUTA_SEGUNDO_PASO } from '@/lib/mfa'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

export interface LoginState {
  error: string | null
}

const GENERIC_ERROR = marca('Usuario o contraseña incorrectos.')

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const { t } = await getT()
  const hdrs = await headers()
  const ip =
    hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    hdrs.get('x-real-ip') ??
    '0.0.0.0'
  const rl = rateLimit({ key: `login:${ip}`, max: 10, windowMs: 15 * 60 * 1000 })
  if (!rl.ok) {
    return { error: t('Demasiados intentos. Intenta de nuevo en 15 minutos.') }
  }

  const remember = formData.get('remember') === '1'
  const parsed = loginSchema.safeParse({
    username: formData.get('username'),
    password: formData.get('password'),
  })
  if (!parsed.success) {
    return { error: t(GENERIC_ERROR) }
  }

  // Resolve username → email using service-role client (bypasses RLS)
  const admin = await createServerClient()
  const { data: profileRow } = await admin
    .from('profiles')
    .select('email, user_id')
    .eq('username', parsed.data.username.toLowerCase())
    .single()

  if (!profileRow?.email) {
    return { error: t(GENERIC_ERROR) }
  }

  const supabase = await createAnonServerClient(remember ? undefined : { forceSession: true })
  const { data, error } = await supabase.auth.signInWithPassword({
    email: profileRow.email,
    password: parsed.data.password,
  })

  if (error || !data.user) {
    try {
      await logAction({
        tableName: 'auth.users',
        recordId: parsed.data.username,
        action: 'login_failed',
        userId: null,
        role: null,
      })
    } catch {}
    return { error: t(GENERIC_ERROR) }
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('role, is_active, must_change_password')
    .eq('user_id', data.user.id)
    .single()

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut()
    return { error: t('Tu cuenta está inactiva. Contacta a la coordinación.') }
  }

  try {
    await logAction({
      tableName: 'auth.users',
      recordId: data.user.id,
      action: 'login',
      userId: data.user.id,
      role: profile.role,
    })
  } catch {}

  // Verificación en dos pasos activa: con la contraseña la sesión queda en
  // nivel aal1 y falta el código de la app autenticadora. Después de
  // escribirlo, el proxy lleva a cada rol a su portal (y a /cambiar-contrasena
  // si tiene contraseña temporal).
  if (tieneSegundoPaso(data.user)) {
    redirect(RUTA_SEGUNDO_PASO)
  }

  if (profile.must_change_password) {
    redirect('/cambiar-contrasena')
  }

  redirect(defaultRouteForRole(profile.role))
}
