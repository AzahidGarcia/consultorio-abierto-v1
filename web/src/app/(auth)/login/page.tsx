import type { Metadata } from 'next'
import { Logo } from '@/components/layout/logo'
import { LoginForm } from './login-form'
import { siteConfig } from '@/config/site'
import { T } from '@/config/nichos'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return {
  title: t('Iniciar sesión'),
}
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>
}) {
  const { t } = await getT()
  const sp = await searchParams
  return (
    <div className="glass-surface-strong rounded-2xl overflow-hidden shadow-[0_32px_80px_color-mix(in_srgb,var(--brand-text)_15%,transparent),0_0_0_1px_color-mix(in_srgb,var(--brand-teal)_10%,transparent)]">
      <div className="h-1 barra-acento w-full" aria-hidden />
      <div className="p-7 md:p-9">
        <div className="flex flex-col items-center gap-3 mb-7">
          <Logo size="lg" />
          <p className="text-sm text-brand-muted text-center max-w-xs leading-relaxed">
            {t('{bienvenida}. Inicia sesión con tu cuenta del personal de {nombre}.', { bienvenida: t(T.bienvenida), nombre: siteConfig.name })}
          </p>
        </div>
        <LoginForm initialReason={sp?.reason} />
      </div>
    </div>
  )
}
