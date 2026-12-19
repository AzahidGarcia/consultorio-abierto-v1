import type { SupabaseClient, User } from '@supabase/supabase-js'

// Verificación en dos pasos (TOTP). Regla única de la app:
// si la cuenta tiene un factor verificado, la sesión debe haber escrito el
// código (nivel aal2) antes de usar el sistema. La base de datos exige lo
// mismo (migración 047); estas funciones solo deciden a qué pantalla mandar.

// Pantalla donde se escribe el código después de la contraseña.
export const RUTA_SEGUNDO_PASO = '/verificar-2fa'

// ¿La cuenta activó la verificación en dos pasos (tiene un factor verificado)?
// `user` debe venir de auth.getUser() o del inicio de sesión (validado por
// Supabase), no de la cookie, para que nadie "borre" sus factores editando
// su navegador.
export function tieneSegundoPaso(user: Pick<User, 'factors'>): boolean {
  return (user.factors ?? []).some((f) => f.status === 'verified')
}

// ¿Esta sesión todavía debe escribir el código?
export async function faltaSegundoPaso(
  supabase: Pick<SupabaseClient, 'auth'>,
  user: Pick<User, 'factors'>,
): Promise<boolean> {
  if (!tieneSegundoPaso(user)) return false
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  return data?.currentLevel !== 'aal2'
}
