// Quién puede descargar datos en CSV.
// Una sola regla para el servidor (/api/export) y para las pantallas que
// muestran el botón: así nadie ve un botón que el servidor le va a negar.
// Sin dependencias (ni Next ni Supabase) para poder probarla con node --test.

type PerfilParaExportar = { role: string; is_active: boolean }

/**
 * Solo coordinación (superadmin) con la cuenta activa puede exportar.
 * Una cuenta desactivada no descarga datos aunque conserve una sesión abierta.
 */
export function puedeExportar(perfil: PerfilParaExportar | null | undefined): boolean {
  return !!perfil && perfil.is_active === true && perfil.role === 'superadmin'
}
