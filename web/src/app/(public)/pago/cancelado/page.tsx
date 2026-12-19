import type { Metadata } from 'next'
import { XCircle } from 'lucide-react'
import { siteConfig } from '@/config/site'

// Página a la que regresa la persona si cancela o falla el pago en línea.
export const metadata: Metadata = { title: 'Pago no completado', robots: { index: false } }

export default function PagoCanceladoPage() {
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md text-center">
        <XCircle size={48} className="mx-auto mb-4 text-brand-muted" />
        <h1 className="font-titulos text-3xl font-bold text-brand-text mb-3">El pago no se completó</h1>
        <p className="text-brand-muted leading-relaxed">
          No se hizo ningún cargo. Puedes volver a abrir la liga que te enviaron para intentarlo otra vez,
          o escribir a {siteConfig.contactEmail} si necesitas ayuda.
        </p>
      </div>
    </main>
  )
}
