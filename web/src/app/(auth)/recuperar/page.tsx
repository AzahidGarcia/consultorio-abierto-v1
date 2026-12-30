import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/layout/logo'
import { RecuperarForm } from './recuperar-form'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Recuperar contraseña') }
}

export default async function RecuperarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { t } = await getT()
  const { error } = await searchParams
  return (
    <div className="glass-surface-strong rounded-2xl overflow-hidden shadow-[0_32px_80px_color-mix(in_srgb,var(--brand-text)_15%,transparent),0_0_0_1px_color-mix(in_srgb,var(--brand-teal)_10%,transparent)]">
      <div className="h-1 barra-acento w-full" aria-hidden />
      <div className="p-7 md:p-9">
      <div className="flex flex-col items-center gap-3 mb-7">
        <Logo size="lg" />
        <h1 className="text-lg font-semibold text-brand-text">{t('¿Olvidaste tu contraseña?')}</h1>
        <p className="text-sm text-brand-muted text-center max-w-xs">
          {t('Escribe el correo de tu cuenta y te enviaremos un enlace para definir una nueva contraseña. También puedes pedir a coordinación una contraseña temporal.')}
        </p>
      </div>
      {error === 'enlace' && (
        <div role="alert" className="mb-4 rounded-lg border border-brand-red/30 bg-brand-red/10 px-3 py-2 text-sm text-brand-red">
          {t('El enlace no es válido o ya expiró. Pide uno nuevo.')}
        </div>
      )}
      <RecuperarForm />
      <div className="flex flex-col gap-2 mt-2">
        <Link
          href="/"
          className="w-full text-center rounded-lg text-brand-muted hover:text-brand-text hover:bg-brand-surface-2 px-4 py-2.5 text-sm transition-colors"
        >
          {t('Ir al inicio')}
        </Link>
      </div>
      </div>
    </div>
  )
}
