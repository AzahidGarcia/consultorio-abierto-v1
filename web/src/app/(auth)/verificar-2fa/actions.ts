'use server'

import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createAnonServerClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/rate-limit'
import { logAction } from '@/lib/audit'
import { getT } from '@/lib/idiomas/servidor'

export interface VerificarState {
  error: string | null
}

// Segundo paso del inicio de sesión: valida el código de 6 dígitos de la app
// autenticadora y sube la sesión a nivel aal2.
export async function verificarCodigoAction(
  _prev: VerificarState,
  formData: FormData,
): Promise<VerificarState> {
  const { t } = await getT()
  const code = String(formData.get('code') ?? '').replace(/\s/g, '')
  if (!/^\d{6}$/.test(code)) return { error: t('Escribe los 6 dígitos de tu app.') }

  // Respeta "Mantener sesión iniciada" del primer paso (cookie sb-persist).
  const persist = (await cookies()).get('sb-persist')?.value === '1'
  const supabase = await createAnonServerClient(persist ? undefined : { forceSession: true })

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // 5 intentos cada 5 minutos por cuenta: un código de 6 dígitos no se
  // puede adivinar a fuerza bruta con tan pocos intentos.
  const rl = rateLimit({ key: `mfa:${user.id}`, max: 5, windowMs: 5 * 60 * 1000 })
  if (!rl.ok) return { error: t('Demasiados intentos. Espera 5 minutos.') }

  const { data: factors } = await supabase.auth.mfa.listFactors()
  const factor = factors?.totp?.find((f) => f.status === 'verified')
  if (!factor) redirect('/login')

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code })
  if (error) {
    try {
      await logAction({ tableName: 'auth.mfa_factors', recordId: user.id, action: 'login_failed', userId: user.id, role: null })
    } catch {}
    return { error: t('El código no es correcto o ya cambió. Intenta con el que muestra tu app ahora.') }
  }

  // El proxy manda a cada rol a su portal (y a /cambiar-contrasena si aplica).
  redirect('/admin/dashboard')
}

export async function cancelarSegundoPasoAction() {
  const supabase = await createAnonServerClient()
  await supabase.auth.signOut()
  redirect('/login')
}
