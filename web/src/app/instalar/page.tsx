import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckCircle2, XCircle, AlertTriangle } from 'lucide-react'
import { siteConfig } from '@/config/site'
import { getProfile } from '@/lib/auth'
import { existeCoordinacion, revisarInstalacion, supabaseConfigurado, type EstadoPaso } from '@/lib/instalacion'
import { PrimeraCuentaForm } from './primera-cuenta-form'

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
export const metadata: Metadata = { title: 'Instalación', robots: { index: false } }

const ICONO: Record<EstadoPaso, React.ReactNode> = {
  ok: <CheckCircle2 size={18} className="text-brand-teal shrink-0" aria-label="Listo" />,
  falta: <XCircle size={18} className="text-brand-red shrink-0" aria-label="Falta" />,
  aviso: <AlertTriangle size={18} className="text-brand-orange shrink-0" aria-label="Revisar" />,
}

export default async function InstalarPage() {
  const hayCoordinacion = await existeCoordinacion()

  // Ya instalado: la lista solo la ve coordinación con sesión iniciada
  if (hayCoordinacion) {
    const profile = supabaseConfigurado() ? await getProfile().catch(() => null) : null
    if (!profile || !profile.is_active || profile.role !== 'superadmin') {
      return (
        <Contenedor>
          <p className="text-brand-muted">{siteConfig.name} ya está instalado.</p>
          <Link href="/login" className="inline-block mt-4 underline text-brand-teal">Iniciar sesión</Link>
        </Contenedor>
      )
    }
  }

  const pasos = await revisarInstalacion(hayCoordinacion)

  return (
    <Contenedor>
      <p className="text-sm text-brand-muted mb-6">
        Revisa cada punto. Lo marcado en rojo es obligatorio; lo amarillo conviene revisarlo.
        La guía paso a paso está en el README del proyecto («Instalar sin programar»).
      </p>
      <ul className="flex flex-col gap-3 mb-8">
        {pasos.map((p) => (
          <li key={p.titulo} className="flex gap-3 rounded-xl border border-brand-border p-3">
            {ICONO[p.estado]}
            <div>
              <p className="text-sm font-semibold text-brand-text">{p.titulo}</p>
              <p className="text-sm text-brand-muted">{p.detalle}</p>
            </div>
          </li>
        ))}
      </ul>
      {hayCoordinacion === false && (
        <section>
          <h2 className="font-titulos text-lg font-semibold text-brand-text mb-3">Primera cuenta de coordinación</h2>
          <PrimeraCuentaForm />
        </section>
      )}
    </Contenedor>
  )
}

function Contenedor({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-brand-bg px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-titulos text-2xl font-bold text-brand-text mb-2">Instalación de {siteConfig.name}</h1>
        {children}
      </div>
    </main>
  )
}
