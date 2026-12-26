'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Calendar,
  CalendarDays,
  Users,
  UserCog,
  Building2,
  CreditCard,
  Bell,
  CheckSquare,
  ShieldCheck,
  BarChart3,
  Bot,
  Settings,
  HelpCircle,
  Menu,
  LogOut,
  X,
  LockKeyhole,
  Palette,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { Logo } from './logo'
import { cn } from '@/lib/utils'
import { createBrowserClient } from '@/lib/supabase/browser'
import { toast } from '@/components/ui/toast'
import { NAV_SECTION, NAV_LABEL, SUCCESS } from '@/lib/labels'
import { useT } from '@/lib/idiomas/cliente'
import { SelectorIdioma } from '@/components/shared/selector-idioma'
import type { Texto } from '@/lib/idiomas/nucleo'

type NavItem = {
  href: string
  label: Texto
  icon: React.ElementType
  roleAllowed: Array<'superadmin' | 'readonly'>
  badgeKey?: 'approvals' | 'payments' | 'intakes'
}

const NAV_GROUPS: Array<{ label: Texto; items: NavItem[] }> = [
  {
    label: NAV_SECTION.clinical,
    items: [
      { href: '/admin/dashboard', label: NAV_LABEL.dashboard, icon: LayoutDashboard, roleAllowed: ['superadmin'] },
      { href: '/admin/calendario', label: NAV_LABEL.calendar, icon: Calendar, roleAllowed: ['superadmin'] },
      { href: '/admin/pacientes', label: NAV_LABEL.patients, icon: Users, roleAllowed: ['superadmin'] },
      { href: '/admin/terapeutas', label: NAV_LABEL.therapists, icon: UserCog, roleAllowed: ['superadmin'] },
    ],
  },
  {
    label: NAV_SECTION.operation,
    items: [
      { href: '/admin/consultorios', label: NAV_LABEL.roomsEvents, icon: Building2, roleAllowed: ['superadmin', 'readonly'] },
      { href: '/admin/pagos', label: NAV_LABEL.payments, icon: CreditCard, roleAllowed: ['superadmin'], badgeKey: 'payments' },
      { href: '/admin/recordatorios', label: NAV_LABEL.reminders, icon: Bell, roleAllowed: ['superadmin'] },
      { href: '/admin/aprobaciones', label: NAV_LABEL.approvals, icon: CheckSquare, roleAllowed: ['superadmin'], badgeKey: 'approvals' },
    ],
  },
  {
    label: NAV_SECTION.system,
    items: [
      { href: '/admin/usuarios', label: NAV_LABEL.users, icon: ShieldCheck, roleAllowed: ['superadmin'] },
      { href: '/admin/reportes', label: NAV_LABEL.reports, icon: BarChart3, roleAllowed: ['superadmin', 'readonly'] },
      { href: '/admin/simulador', label: NAV_LABEL.bot, icon: Bot, roleAllowed: ['superadmin'] },
    ],
  },
  {
    label: NAV_SECTION.config,
    items: [
      { href: '/admin/configuracion', label: NAV_LABEL.configSystem, icon: Settings, roleAllowed: ['superadmin'] as Array<'superadmin' | 'readonly'> },
      { href: '/admin/apariencia', label: NAV_LABEL.appearance, icon: Palette, roleAllowed: ['superadmin'] },
      { href: '/admin/ayuda', label: NAV_LABEL.help, icon: HelpCircle, roleAllowed: ['superadmin', 'readonly'] },
    ],
  },
]

interface AdminSidebarProps {
  fullName: string
  role: 'superadmin' | 'readonly'
  pendingApprovals?: number
  pendingPayments?: number
  pendingIntakes?: number
}

export function AdminSidebar({
  fullName,
  role,
  pendingApprovals = 0,
  pendingPayments = 0,
  pendingIntakes = 0,
}: AdminSidebarProps) {
  const { t } = useT()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [approvals, setApprovals] = React.useState(pendingApprovals)
  const [payments, setPayments] = React.useState(pendingPayments)
  const [intakes, setIntakes] = React.useState(pendingIntakes)

  React.useEffect(() => { setApprovals(pendingApprovals) }, [pendingApprovals])
  React.useEffect(() => { setPayments(pendingPayments) }, [pendingPayments])
  React.useEffect(() => { setIntakes(pendingIntakes) }, [pendingIntakes])

  React.useEffect(() => {
    if (role !== 'superadmin') return
    const supabase = createBrowserClient()
    const channel = supabase
      .channel('approvals-count')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pending_approvals' }, async () => {
        const { count } = await supabase.from('pending_approvals').select('id', { count: 'exact', head: true }).eq('status', 'pending')
        if (typeof count === 'number') setApprovals(count)
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [role])

  React.useEffect(() => {
    if (role !== 'superadmin') return
    const supabase = createBrowserClient()
    let initialized = false
    const channel = supabase
      .channel('payments-count')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, async () => {
        const { count: newCount } = await supabase
          .from('payments').select('id', { count: 'exact', head: true })
          .eq('receipt_verified', false).eq('payment_method', 'transfer')
        if (typeof newCount === 'number') {
          if (initialized) {
            setPayments((prev) => {
              if (newCount > prev) toast.success(t(SUCCESS.newTransfer))
              return newCount
            })
          } else {
            setPayments(newCount)
            initialized = true
          }
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [role])

  React.useEffect(() => {
    if (role !== 'superadmin') return
    const supabase = createBrowserClient()
    let initialized = false
    const channel = supabase
      .channel('intakes-count')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'intake_submissions' }, async () => {
        const { count: newCount } = await supabase
          .from('intake_submissions').select('id', { count: 'exact', head: true }).eq('status', 'pending')
        if (typeof newCount === 'number') {
          if (initialized) {
            setIntakes((prev) => {
              if (newCount > prev) toast.success(t(SUCCESS.newIntake))
              return newCount
            })
          } else {
            setIntakes(newCount)
            initialized = true
          }
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [role])

  const handleLogout = async () => {
    const supabase = createBrowserClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const getBadge = (item: NavItem): number | null => {
    if (item.badgeKey === 'approvals') return approvals > 0 ? approvals : null
    if (item.badgeKey === 'payments') return payments > 0 ? payments : null
    if (item.badgeKey === 'intakes') return intakes > 0 ? intakes : null
    return null
  }

  return (
    <>
      {/* Mobile top bar */}
      <div
        className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-brand-bg/95 backdrop-blur-md"
        style={{
          borderBottom: '1px solid var(--brand-border)',
          boxShadow: '0 1px 0 color-mix(in srgb, var(--brand-teal) 8%, transparent), 0 4px 16px color-mix(in srgb, var(--brand-text) 10%, transparent)',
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
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((it) => it.roleAllowed.includes(role))
            if (visibleItems.length === 0) return null
            return (
              <div key={t(group.label)}>
                <span className="sidebar-section-label">{t(group.label)}</span>
                <ul className="flex flex-col gap-0.5 mb-1">
                  {visibleItems.map((item) => {
                    const Icon = item.icon
                    const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
                    const badge = getBadge(item)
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
                            <Badge
                              variant={item.badgeKey === 'payments' ? 'warning' : item.badgeKey === 'intakes' ? 'info' : 'orange'}
                              className="ml-auto"
                            >
                              {badge}
                            </Badge>
                          )}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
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
              <Badge variant={role === 'superadmin' ? 'purple' : 'info'} className="mt-0.5">
                {role === 'superadmin' ? t('Super Admin') : t('Sólo lectura')}
              </Badge>
            </div>
            <Link
              href="/seguridad"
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
