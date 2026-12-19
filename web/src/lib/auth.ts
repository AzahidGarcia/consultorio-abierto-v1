import { redirect } from 'next/navigation'
import { createServerClient } from './supabase/server'
import { faltaSegundoPaso } from './mfa'
import type { Profile, UserRole } from '@/types/database'

export async function getUser() {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

export async function getProfile(): Promise<Profile | null> {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  // Con verificación en dos pasos activa y sin código, la sesión todavía no
  // cuenta como iniciada (la base de datos tampoco le muestra datos).
  if (await faltaSegundoPaso(supabase, user)) return null
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()
  return data as Profile | null
}

export async function requireRole(allowedRoles: UserRole[]): Promise<Profile> {
  const profile = await getProfile()
  if (!profile || !profile.is_active || !allowedRoles.includes(profile.role)) {
    redirect('/login')
  }
  return profile
}

export function defaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'superadmin':
      return '/admin/dashboard'
    case 'admin':
      return '/terapeuta/dashboard'
    case 'readonly':
      return '/admin/reportes'
    case 'calendar':
      return '/calendario'
  }
}
