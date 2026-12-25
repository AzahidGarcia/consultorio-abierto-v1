'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Calendar, Users, CheckCircle2, Inbox } from 'lucide-react'
import { cn } from '@/lib/utils'
import { T } from '@/config/nichos'
import { useT } from '@/lib/idiomas/cliente'
import { marca } from '@/lib/idiomas/nucleo'

const ITEMS = [
  { href: '/terapeuta/mi-agenda', label: marca('Agenda'), icon: Calendar },
  { href: '/terapeuta/mis-pacientes', label: t('{Personas}'), icon: Users },
  { href: '/terapeuta/confirmar', label: marca('Confirmar'), icon: CheckCircle2 },
  { href: '/terapeuta/mis-solicitudes', label: marca('Solicitudes'), icon: Inbox },
]

export function MobileNav() {
  const { t } = useT()
  const pathname = usePathname()
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-30"
      style={{
        borderTop: '1px solid var(--brand-border)',
        background: 'color-mix(in srgb, var(--brand-surface) 90%, transparent)',
        backdropFilter: 'blur(20px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
        boxShadow: '0 -4px 24px color-mix(in srgb, var(--brand-text) 10%, transparent)',
      }}
      aria-label={t('Navegación inferior')}
    >
      <ul className="grid grid-cols-4">
        {ITEMS.map((it) => {
          const Icon = it.icon
          const active = pathname === it.href || pathname.startsWith(it.href + '/')
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-1 py-3 text-xs transition-all duration-200',
                  active
                    ? 'text-brand-teal'
                    : 'text-brand-muted hover:text-brand-text',
                )}
              >
                {/* Active top indicator */}
                {active && (
                  <span
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-brand-teal"
                    style={{ animation: 'border-grow 300ms cubic-bezier(0.16,1,0.3,1) both' }}
                  />
                )}
                <span
                  className={cn(
                    'transition-transform duration-200',
                    active ? 'scale-110' : 'scale-100',
                  )}
                >
                  <Icon size={19} />
                </span>
                <span className={cn('transition-all duration-200', active && 'font-medium')}>
                  {it.label}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
