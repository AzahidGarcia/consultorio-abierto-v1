'use server'

/**
 * Acción del selector de idioma (components/shared/selector-idioma.tsx).
 *
 * 1. Pone la cookie "idioma" desde el servidor (vale para este navegador,
 *    con o sin sesión).
 * 2. Si hay sesión, guarda el idioma en la cuenta (profiles.idioma) para que
 *    la siga en cualquier equipo. Se escribe con la sesión de la persona y la
 *    llave pública (anon), nunca con service role: RLS (políticas de 045 y
 *    columna de 052) solo la deja cambiar su propia fila y esa columna.
 * 3. Pone "idioma_sync" con su id, para que el proxy no vuelva a leer la base
 *    y tape la elección (ver proxy.ts).
 *
 * Si la sesión todavía no escribió el código de la verificación en dos pasos
 * (migración 047), la base no le deja tocar su perfil: queda solo la cookie y
 * no es un error.
 */
import { cookies } from 'next/headers'
import { createAnonServerClient } from '@/lib/supabase/server'
import {
  COOKIE_IDIOMA, COOKIE_IDIOMA_SYNC, DURACION_IDIOMA_SYNC, esIdioma, esIdiomaGuardable,
} from './nucleo'

const UN_ANIO = 60 * 60 * 24 * 365

export async function guardarIdioma(idioma: string): Promise<void> {
  // Viene del navegador: puede traer cualquier cosa
  if (!esIdioma(idioma)) return

  const galletas = await cookies()
  galletas.set(COOKIE_IDIOMA, idioma, {
    path: '/',
    maxAge: UN_ANIO,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })

  // "pseudo" es solo para probar en desarrollo: no se guarda en la cuenta
  if (!esIdiomaGuardable(idioma)) return

  try {
    // Respeta "Mantener sesión iniciada" si el cliente renueva el token
    // (igual que verificar-2fa/actions.ts).
    const persist = galletas.get('sb-persist')?.value === '1'
    const supabase = await createAnonServerClient(persist ? undefined : { forceSession: true })
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase
      .from('profiles')
      .update({ idioma })
      .eq('user_id', user.id)
      .select('user_id')
    // Sin filas: falta el segundo paso (047) o no hay perfil. Solo queda la cookie.
    if (error || !data?.length) return

    galletas.set(COOKIE_IDIOMA_SYNC, user.id, {
      path: '/',
      maxAge: DURACION_IDIOMA_SYNC,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
  } catch {
    // Supabase sin configurar (por ejemplo en /instalar) o sin red: basta la cookie
  }
}
