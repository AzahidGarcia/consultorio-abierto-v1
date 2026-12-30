import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from '@/components/ui/toast'
import { siteConfig } from '@/config/site'
import { clasesFuentes } from '@/lib/fuentes'
import { leerApariencia } from '@/lib/apariencia'
import { cssApariencia } from '@/config/apariencia'
import { getT, idiomaGeneral } from '@/lib/idiomas/servidor'
import { ProveedorIdioma } from '@/lib/idiomas/cliente'

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT()
  // Si la organización escribió su propio eslogan no está en el catálogo y sale tal cual
  const eslogan = t(siteConfig.tagline)
  return {
    title: {
      default: `${siteConfig.name} — ${eslogan}`,
      template: `%s · ${siteConfig.name}`,
    },
    description: t(siteConfig.description),
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
    ),
    openGraph: {
      title: siteConfig.name,
      description: eslogan,
      locale: locale.replace('-', '_'),
      type: 'website',
    },
    robots: { index: true, follow: true },
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Colores, fuentes y esquinas elegidos en Panel → Apariencia.
  // cssApariencia solo produce valores ya validados (#RRGGBB y opciones fijas).
  // El idioma general (Configuración) va aparte: es el de los mensajes que
  // se preparan para otra persona (useTInstalacion).
  const [apariencia, { idioma, locale }, general] = await Promise.all([leerApariencia(), getT(), idiomaGeneral()])
  return (
    <html lang={locale} className={`h-full ${clasesFuentes}`}>
      <head>
        <style id="apariencia" dangerouslySetInnerHTML={{ __html: cssApariencia(apariencia) }} />
      </head>
      <body className="min-h-screen bg-brand-bg text-brand-text antialiased">
        <ProveedorIdioma idioma={idioma} instalacion={general}>
          {children}
          <Toaster />
        </ProveedorIdioma>
      </body>
    </html>
  )
}
