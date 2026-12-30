import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Logo } from '@/components/layout/logo'
import { getProfile, defaultRouteForRole } from '@/lib/auth'
import { SeguridadClient } from './seguridad-client'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Seguridad de la cuenta') }
}
export const dynamic = 'force-dynamic'

// Activar o quitar la verificación en dos pasos. Disponible para todos los
// roles (el proxy exige sesión y, si ya está activa, el código).
export default async function SeguridadPage() {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) redirect('/login')

  return (
    <div className="glass-surface-strong rounded-2xl overflow-hidden shadow-[0_32px_80px_color-mix(in_srgb,var(--brand-text)_15%,transparent),0_0_0_1px_color-mix(in_srgb,var(--brand-teal)_10%,transparent)]">
      <div className="h-1 barra-acento w-full" aria-hidden />
      <div className="p-7 md:p-9">
        <div className="flex flex-col items-center gap-3 mb-7">
          <Logo size="lg" />
          <h1 className="text-lg font-semibold text-brand-text">{t('Verificación en dos pasos')}</h1>
          <p className="text-sm text-brand-muted text-center max-w-xs">
            {t('Además de tu contraseña, el sistema te pedirá un código que cambia cada 30 segundos en una app de tu celular. Así nadie entra solo con tu contraseña.')}
          </p>
        </div>
        <SeguridadClient volverA={defaultRouteForRole(profile.role)} />
      </div>
    </div>
  )
}
