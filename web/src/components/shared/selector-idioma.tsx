'use client'

// Selector de idioma. La acción guardarIdioma (lib/idiomas/acciones.ts) pone
// la cookie de un año y, si hay sesión, lo guarda también en la cuenta para
// que la siga en cualquier equipo. Luego vuelve a pedir la página para que el
// servidor la pinte en ese idioma. Quien no elige ve el idioma general de la
// plataforma (Configuración) o, si no hay, el de la instalación.

import { useRouter } from 'next/navigation'
import { Languages } from 'lucide-react'
import { useT } from '@/lib/idiomas/cliente'
import { IDIOMAS } from '@/lib/idiomas/nucleo'
import { guardarIdioma } from '@/lib/idiomas/acciones'
import { cn } from '@/lib/utils'

export function SelectorIdioma({ className }: { className?: string }) {
  const { t, idioma } = useT()
  const router = useRouter()

  const elegir = async (nuevo: string) => {
    // Aunque la acción falle (sin red), se refresca: no deja la página a medias
    await guardarIdioma(nuevo).catch(() => {})
    router.refresh()
  }

  return (
    <label data-selector-idioma className={cn('inline-flex items-center gap-1.5 text-xs text-brand-muted', className)}>
      <Languages size={14} aria-hidden className="shrink-0" />
      <select
        value={idioma}
        onChange={(e) => elegir(e.target.value)}
        aria-label={t('Idioma')}
        className="min-w-0 max-w-full rounded-lg border border-brand-border bg-brand-surface px-2 py-1 text-xs text-brand-text focus:outline-none focus:border-brand-teal"
      >
        {/* Cada idioma con su nombre en su propio idioma: no pasa por t() */}
        {Object.entries(IDIOMAS).map(([id, nombre]) => (
          <option key={id} value={id} lang={id}>{nombre}</option>
        ))}
        {process.env.NODE_ENV !== 'production' && <option value="pseudo">pseudo</option>}
      </select>
    </label>
  )
}
