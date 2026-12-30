'use client'

// Selector de idioma. Guarda la elección en una cookie de un año (no hay nada
// en la base) y vuelve a pedir la página para que el servidor la pinte en ese
// idioma. Quien no elige ve el de la instalación (IDIOMA_POR_DEFECTO).

import { useRouter } from 'next/navigation'
import { Languages } from 'lucide-react'
import { useT } from '@/lib/idiomas/cliente'
import { COOKIE_IDIOMA, IDIOMAS } from '@/lib/idiomas/nucleo'
import { cn } from '@/lib/utils'

const UN_ANIO = 60 * 60 * 24 * 365

export function SelectorIdioma({ className }: { className?: string }) {
  const { t, idioma } = useT()
  const router = useRouter()

  const elegir = (nuevo: string) => {
    document.cookie = `${COOKIE_IDIOMA}=${nuevo}; path=/; max-age=${UN_ANIO}; samesite=lax`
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
