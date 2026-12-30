'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Calendar,
  CalendarDays,
  Users,
  CheckCircle2,
  Inbox,
  Building2,
  BarChart2,
  FileText,
  HelpCircle,
  Menu,
  X,
  LogOut,
  CreditCard,
  KeyRound,
  LockKeyhole,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { Logo } from './logo'
import { cn } from '@/lib/utils'
import { createBrowserClient } from '@/lib/supabase/browser'
import { NAV_SECTION, NAV_LABEL, ROLE_LABEL } from '@/lib/labels'
import { useT } from '@/lib/idiomas/cliente'
import { SelectorIdioma } from '@/components/shared/selector-idioma'
import type { Texto } from '@/lib/idiomas/nucleo'

interface NavItem {
  href: string
  label: Texto
  icon: React.ElementType
  badgeKey?: 'requests' | 'payments'
}

const NAV_GROUPS: Array<{ label: Texto; items: NavItem[] }> = [
  {
    label: NAV_SECTION.clinical,
    items: [
      { href: '/terapeuta/dashboard', label: NAV_LABEL.dashboard, icon: LayoutDashboard },
      { href: '/terapeuta/mi-agenda', label: NAV_LABEL.myAgenda, icon: Calendar },
      { href: '/terapeuta/mis-pacientes', label: NAV_LABEL.myPatients, icon: Users },
      { href: '/terapeuta/confirmar', label: NAV_LABEL.confirmToday, icon: CheckCircle2 },
    ],
  },
  {
    label: NAV_SECTION.operation,
    items: [
      { href: '/terapeuta/pagos', label: NAV_LABEL.myPayments, icon: CreditCard },
      { href: '/terapeuta/consultorios', label: NAV_LABEL.rooms, icon: Building2 },
      { href: '/terapeuta/eventos', label: NAV_LABEL.events, icon: CalendarDays },
      { href: '/terapeuta/mis-solicitudes', label: NAV_LABEL.myRequests, icon: Inbox, badgeKey: 'requests' },
      { href: '/terapeuta/documentos', label: NAV_LABEL.documents, icon: FileText },
      { href: '/terapeuta/mi-estadistica', label: NAV_LABEL.myStats, icon: BarChart2 },
      { href: '/terapeuta/ayuda', label: NAV_LABEL.help, icon: HelpCircle },
    ],
  },
]

interface Props {
  fullName: string
  therapistId: string | null
  pendingRequests?: number
}

export function TerapeutaSidebar({ fullName, therapistId, pendingRequests = 0 }: Props) {
  const { t } = useT()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [requests, setRequests] = React.useState(pendingRequests)

  React.useEffect(() => setRequests(pendingRequests), [pendingRequests])

  React.useEffect(() => {
    if (!therapistId) return
    const supabase = createBrowserClient()
    const channel = supabase
      .channel(`requests-count-${therapistId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pending_approvals' }, async () => {
        const { count } = await supabase
          .from('pending_approvals').select('id', { count: 'exact', head: true }).eq('status', 'pending')
        if (typeof count === 'number') setRequests(count)
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [therapistId])

  const handleLogout = async () => {
    const supabase = createBrowserClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <>
      {/* Mobile top bar */}
      <div
        className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-brand-bg"
        style={{
          borderBottom: '1px solid var(--brand-border)',
          boxShadow: '0 1px 0 color-mix(in srgb, var(--brand-teal) 6%, transparent), 0 4px 16px color-mix(in srgb, var(--brand-text) 10%, transparent)',
        }}
      >
        <Logo size="sm" />
        <button
          aria-label={t('Abrir menú')}
          onClick={() => setOpen(true)}
          className="p-2 rounded-lg hover:bg-brand-surface-2 text-brand-text"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed md:sticky top-0 z-50 md:z-10 h-screen w-64 shrink-0 border-r border-brand-border bg-brand-surface flex flex-col',
          'transition-transform duration-200 ease-out',
          open ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        )}
        style={{
          background: 'linear-gradient(180deg, color-mix(in srgb, var(--brand-teal) 4%, var(--brand-surface)) 0%, var(--brand-surface) 18%)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid var(--brand-border)' }}
        >
          <Logo size="sm" />
          <button
            aria-label={t('Cerrar menú')}
            onClick={() => setOpen(false)}
            className="md:hidden p-1.5 rounded-lg hover:bg-brand-surface-2 text-brand-muted"
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-1 px-2">
          {NAV_GROUPS.map((group) => (
            <div key={t(group.label)}>
              <span className="sidebar-section-label">{t(group.label)}</span>
              <ul className="flex flex-col gap-0.5 mb-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
                  const badge = item.badgeKey === 'requests' && requests > 0 ? requests : null
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          'sidebar-nav-item flex items-center gap-3 px-3 py-2 rounded-lg text-sm',
                          isActive
                            ? 'sidebar-active-item font-medium'
                            : 'text-brand-muted hover:bg-brand-surface-2 hover:text-brand-text',
                        )}
                      >
                        <span className="nav-icon shrink-0"><Icon size={17} /></span>
                        <span className="flex-1">{t(item.label)}</span>
                        {badge !== null && (
                          <Badge variant="orange" className="ml-auto">{badge}</Badge>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* User footer */}
        <div
          className="p-3"
          style={{ borderTop: '1px solid var(--brand-border)' }}
        >
          <SelectorIdioma className="flex px-2 pb-1" />
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-brand-surface-2 transition-colors duration-150">
            <Avatar name={fullName} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-brand-text truncate">{fullName}</p>
              <Badge variant="teal" className="mt-0.5">{t(ROLE_LABEL.admin)}</Badge>
            </div>
            <Link
              href="/terapeuta/cuenta"
              onClick={() => setOpen(false)}
              aria-label={t('Mi cuenta')}
              className="p-2 rounded-lg text-brand-muted hover:bg-brand-surface hover:text-brand-teal transition-colors"
            >
              <KeyRound size={16} />
            </Link>
            <Link
              href="/seguridad"
              onClick={() => setOpen(false)}
              aria-label={t('Verificación en dos pasos')}
              className="p-2 rounded-lg text-brand-muted hover:bg-brand-surface hover:text-brand-teal transition-colors"
            >
              <LockKeyhole size={16} />
            </Link>
            <button
              onClick={handleLogout}
              aria-label={t('Cerrar sesión')}
              className="p-2 rounded-lg text-brand-muted hover:bg-brand-surface hover:text-brand-red transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
