import type { Metadata } from 'next'
import { Logo } from '@/components/layout/logo'
import { VerificarForm } from './verificar-form'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Verificación en dos pasos') }
}
export const dynamic = 'force-dynamic'

export default async function VerificarSegundoPasoPage() {
  const { t } = await getT()
  return (
    <div className="glass-surface-strong rounded-2xl overflow-hidden shadow-[0_32px_80px_color-mix(in_srgb,var(--brand-text)_15%,transparent),0_0_0_1px_color-mix(in_srgb,var(--brand-teal)_10%,transparent)]">
      <div className="h-1 barra-acento w-full" aria-hidden />
      <div className="p-7 md:p-9">
        <div className="flex flex-col items-center gap-3 mb-7">
          <Logo size="lg" />
          <h1 className="text-lg font-semibold text-brand-text">{t('Verificación en dos pasos')}</h1>
          <p className="text-sm text-brand-muted text-center max-w-xs">
            {t('Abre tu app autenticadora (Google Authenticator, Microsoft Authenticator, 1Password, etc.) y escribe el código de este sistema.')}
          </p>
        </div>
        <VerificarForm />
        <p className="mt-6 text-xs text-brand-muted text-center">
          {t('¿Perdiste el celular? Pide a coordinación que quite la verificación de tu cuenta.')}
        </p>
      </div>
    </div>
  )
}
