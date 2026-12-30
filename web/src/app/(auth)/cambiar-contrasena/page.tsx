import type { Metadata } from 'next'
import { Logo } from '@/components/layout/logo'
import { getProfile } from '@/lib/auth'
import { CambiarContrasenaForm } from './cambiar-form'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Cambiar contraseña') }
}
export const dynamic = 'force-dynamic'

/**
 * Página para definir contraseña. Se llega aquí en tres casos:
 *   1. Primer ingreso / contraseña temporal (must_change_password = true): no pide la actual.
 *   2. Cambio voluntario con sesión iniciada: pide la contraseña actual.
 *   3. Enlace de recuperación por correo (?code=...): el formulario canjea el
 *      código en el navegador y permite definir una nueva sin la actual.
 */
export default async function CambiarContrasenaPage() {
  const { t } = await getT()
  const profile = await getProfile()
  const requireCurrent = profile ? !profile.must_change_password : false

  return (
    <div className="glass-surface-strong rounded-2xl overflow-hidden shadow-[0_32px_80px_color-mix(in_srgb,var(--brand-text)_15%,transparent),0_0_0_1px_color-mix(in_srgb,var(--brand-teal)_10%,transparent)]">
      <div className="h-1 barra-acento w-full" aria-hidden />
      <div className="p-7 md:p-9">
      <div className="flex flex-col items-center gap-3 mb-7">
        <Logo size="lg" />
        <h1 className="text-lg font-semibold text-brand-text">{t('Establece tu contraseña')}</h1>
        <p className="text-sm text-brand-muted text-center max-w-xs">
          {t('Por seguridad, define una contraseña personal antes de continuar.')}
        </p>
      </div>
      <CambiarContrasenaForm requireCurrent={requireCurrent} />
      </div>
    </div>
  )
}
