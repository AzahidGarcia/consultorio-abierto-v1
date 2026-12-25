import type { Metadata } from 'next'
import { CheckCircle2 } from 'lucide-react'
import { siteConfig } from '@/config/site'
import { getT } from '@/lib/idiomas/servidor'

// Página a la que regresa la persona después de pagar en línea (Stripe o
// Mercado Pago). El pago se registra cuando el proveedor avisa al
// servidor, así que aquí solo se confirma que lo recibimos.
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Pago recibido'), robots: { index: false } }
}

export default async function PagoGraciasPage() {
  const { t } = await getT()
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md text-center">
        <CheckCircle2 size={48} className="mx-auto mb-4 text-brand-teal" />
        <h1 className="font-titulos text-3xl font-bold text-brand-text mb-3">{t('¡Gracias por tu pago!')}</h1>
        <p className="text-brand-muted leading-relaxed">
          {t('En unos segundos se confirma en el sistema de {nombre}. No necesitas enviar comprobante. Si pagaste en efectivo en tienda (por ejemplo OXXO), se confirma cuando el pago se acredita.', { nombre: siteConfig.name })}
        </p>
      </div>
    </main>
  )
}
