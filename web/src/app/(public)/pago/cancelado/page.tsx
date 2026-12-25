import type { Metadata } from 'next'
import { XCircle } from 'lucide-react'
import { siteConfig } from '@/config/site'
import { getT } from '@/lib/idiomas/servidor'

// Página a la que regresa la persona si cancela o falla el pago en línea.
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Pago no completado'), robots: { index: false } }
}

export default async function PagoCanceladoPage() {
  const { t } = await getT()
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md text-center">
        <XCircle size={48} className="mx-auto mb-4 text-brand-muted" />
        <h1 className="font-titulos text-3xl font-bold text-brand-text mb-3">{t('El pago no se completó')}</h1>
        <p className="text-brand-muted leading-relaxed">
          {t('No se hizo ningún cargo. Puedes volver a abrir la liga que te enviaron para intentarlo otra vez, o escribir a {contactEmail} si necesitas ayuda.', { contactEmail: siteConfig.contactEmail })}
        </p>
      </div>
    </main>
  )
}
