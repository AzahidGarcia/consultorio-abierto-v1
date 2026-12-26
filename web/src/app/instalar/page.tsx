import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckCircle2, XCircle, AlertTriangle } from 'lucide-react'
import { siteConfig } from '@/config/site'
import { getProfile } from '@/lib/auth'
import { existeCoordinacion, revisarInstalacion, supabaseConfigurado, type EstadoPaso } from '@/lib/instalacion'
import { SelectorIdioma } from '@/components/shared/selector-idioma'
import { PrimeraCuentaForm } from './primera-cuenta-form'
import { getT } from '@/lib/idiomas/servidor'
import type { Idiomas } from '@/lib/idiomas/catalogos'

// ============================================================
// /instalar — asistente de primera ejecución.
//
// Antes de que exista una cuenta de coordinación: muestra la lista de
// verificación completa y el formulario de la primera cuenta.
// Después: solo la ve una cuenta de coordinación con sesión; a cualquier
// otra persona solo le dice que el sistema ya está instalado.
// Nunca muestra valores de variables, solo sus nombres.
// ============================================================

export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Instalación'), robots: { index: false } }
}

function Icono({ estado, t }: { estado: EstadoPaso; t: Idiomas['t'] }) {
  if (estado === 'ok') return <CheckCircle2 size={18} className="text-brand-teal shrink-0" aria-label={t('Listo')} />
  if (estado === 'falta') return <XCircle size={18} className="text-brand-red shrink-0" aria-label={t('Falta')} />
  return <AlertTriangle size={18} className="text-brand-orange shrink-0" aria-label={t('Revisar')} />
}

export default async function InstalarPage() {
  const { t } = await getT()
  const hayCoordinacion = await existeCoordinacion()

  // Ya instalado: la lista solo la ve coordinación con sesión iniciada
  if (hayCoordinacion) {
    const profile = supabaseConfigurado() ? await getProfile().catch(() => null) : null
    if (!profile || !profile.is_active || profile.role !== 'superadmin') {
      return (
        <Contenedor>
          <p className="text-brand-muted">{t('{nombre} ya está instalado.', { nombre: siteConfig.name })}</p>
          <Link href="/login" className="inline-block mt-4 underline text-brand-teal">{t('Iniciar sesión')}</Link>
        </Contenedor>
      )
    }
  }

  const pasos = await revisarInstalacion(hayCoordinacion, t)

  return (
    <Contenedor>
      <p className="text-sm text-brand-muted mb-6">
        {t('Revisa cada punto. Lo marcado en rojo es obligatorio; lo amarillo conviene revisarlo. La guía paso a paso está en el README del proyecto («Instalar sin programar»).')}
      </p>
      <ul className="flex flex-col gap-3 mb-8">
        {pasos.map((p) => (
          <li key={p.titulo} className="flex gap-3 rounded-xl border border-brand-border p-3">
            <Icono estado={p.estado} t={t} />
            <div>
              <p className="text-sm font-semibold text-brand-text">{p.titulo}</p>
              <p className="text-sm text-brand-muted">{p.detalle}</p>
            </div>
          </li>
        ))}
      </ul>
      {hayCoordinacion === false && (
        <section>
          <h2 className="font-titulos text-lg font-semibold text-brand-text mb-3">{t('Primera cuenta de coordinación')}</h2>
          <PrimeraCuentaForm />
        </section>
      )}
    </Contenedor>
  )
}

async function Contenedor({ children }: { children: React.ReactNode }) {
  const { t } = await getT()
  return (
    <main className="min-h-screen bg-brand-bg px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-titulos text-2xl font-bold text-brand-text mb-2">{t('Instalación de {nombre}', { nombre: siteConfig.name })}</h1>
        {children}
        <SelectorIdioma className="mt-8" />
      </div>
    </main>
  )
}
