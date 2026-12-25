import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from '@/components/ui/toast'
import { siteConfig } from '@/config/site'
import { clasesFuentes } from '@/lib/fuentes'
import { leerApariencia } from '@/lib/apariencia'
import { cssApariencia } from '@/config/apariencia'

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: t(siteConfig.description),
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  ),
  openGraph: {
    title: siteConfig.name,
    description: t(siteConfig.tagline),
    locale: 'es_MX',
    type: 'website',
  },
  robots: { index: true, follow: true },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Colores, fuentes y esquinas elegidos en Panel → Apariencia.
  // cssApariencia solo produce valores ya validados (#RRGGBB y opciones fijas).
  const apariencia = await leerApariencia()
  return (
    <html lang="es-MX" className={`h-full ${clasesFuentes}`}>
      <head>
        <style id="apariencia" dangerouslySetInnerHTML={{ __html: cssApariencia(apariencia) }} />
      </head>
      <body className="min-h-screen bg-brand-bg text-brand-text antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  )
}
