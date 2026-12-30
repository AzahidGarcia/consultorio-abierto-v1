'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { Logo } from './logo'
import { cn } from '@/lib/utils'
import { siteConfig } from '@/config/site'
import { T } from '@/config/nichos'
import { useT } from '@/lib/idiomas/cliente'
import { marca } from '@/lib/idiomas/nucleo'

// La entrada "Donantes" solo aparece si los donativos están encendidos
// (NEXT_PUBLIC_DONATIVOS_ACTIVOS o el preset del nicho).
const LINKS = [
  { href: '/terapeutas', label: marca(T.tituloProfesionales) },
  { href: '/eventos', label: marca('Eventos') },
  { href: '/como-agendar', label: marca('Cómo Agendar') },
  ...(siteConfig.donations.enabled ? [{ href: '/donantes', label: marca('Donantes') }] : []),
  { href: '/contacto', label: marca('Contacto') },
]

export function PublicNav() {
  const { t } = useT()
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  React.useEffect(() => { setOpen(false) }, [pathname])

  return (
    <header
      className={cn(
        'sticky top-0 z-30 transition-all duration-300',
        scrolled
          ? 'bg-brand-bg/95 backdrop-blur-xl shadow-[0_1px_0_color-mix(in_srgb,var(--brand-teal)_10%,transparent),0_8px_32px_color-mix(in_srgb,var(--brand-text)_12%,transparent)]'
          : 'bg-brand-bg/80 backdrop-blur-md shadow-[0_1px_0_var(--brand-border),0_4px_24px_color-mix(in_srgb,var(--brand-text)_9%,transparent)]',
      )}
    >
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
        <Logo size="md" />

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label={t('Navegación principal')}>
          {LINKS.map((l) => {
            const active = pathname === l.href
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  'relative px-3 py-2 text-sm rounded-lg transition-colors duration-200 nav-link-indicator',
                  active
                    ? 'text-brand-teal bg-brand-teal/8 font-medium active'
                    : 'text-brand-muted hover:text-brand-text hover:bg-brand-surface-2',
                )}
              >
                {t(l.label)}
              </Link>
            )
          })}

          {/* Instagram (solo si está configurado en siteConfig) */}
          {siteConfig.social.instagramUrl && (
          <a
            href={siteConfig.social.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('Instagram de {nombre}', { nombre: siteConfig.name })}
            className="p-2 rounded-lg text-brand-muted hover:text-brand-text hover:bg-brand-surface-2 transition-colors duration-200"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
          </a>
          )}

          <Link
            href="/login"
            className="ml-1 inline-flex items-center justify-center h-9 px-4 rounded-lg border border-brand-teal/40 bg-brand-teal/10 text-sm font-medium text-brand-teal hover:bg-brand-teal/20 hover:border-brand-teal/60 transition-all duration-200 active:scale-[0.97]"
          >
            {t('Iniciar sesión')}
          </Link>
        </nav>

        {/* Mobile hamburger */}
        <button
          aria-label={open ? t('Cerrar menú') : t('Abrir menú')}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="md:hidden p-2 rounded-lg hover:bg-brand-surface-2 text-brand-text transition-colors duration-150"
        >
          <span
            className="block transition-all duration-200"
            style={{
              transform: open ? 'rotate(90deg)' : 'rotate(0deg)',
              opacity: 1,
            }}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </span>
        </button>
      </div>

      {/* Mobile menu — animated */}
      <div
        className={cn(
          'md:hidden border-t border-brand-border bg-brand-bg/95 backdrop-blur-xl overflow-hidden',
          'transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
          open ? 'max-h-[400px] opacity-100' : 'max-h-0 opacity-0',
        )}
      >
        <nav className="px-4 py-3 flex flex-col gap-1" aria-label={t('Menú móvil')}>
          {LINKS.map((l, i) => {
            const active = pathname === l.href
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'px-3 py-2.5 text-sm rounded-lg transition-all duration-150',
                  'translate-y-0',
                  active
                    ? 'text-brand-teal bg-brand-teal/10 font-medium'
                    : 'text-brand-muted hover:text-brand-text hover:bg-brand-surface-2',
                )}
                style={{
                  transitionDelay: open ? `${i * 30}ms` : '0ms',
                  transform: open ? 'translateX(0)' : 'translateX(-8px)',
                }}
              >
                {t(l.label)}
              </Link>
            )
          })}
          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className="mt-1 px-3 py-2.5 text-sm font-medium text-brand-teal rounded-lg border border-brand-teal/30 bg-brand-teal/8 hover:bg-brand-teal/15 transition-colors duration-150"
          >
            {t('Iniciar sesión')}
          </Link>
        </nav>
      </div>
    </header>
  )
}
