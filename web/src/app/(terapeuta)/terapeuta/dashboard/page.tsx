import { APPROVAL_TYPE_LABEL, ERROR } from '@/lib/labels'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Calendar, Users, Inbox, CheckCircle2, Clock, AlertCircle, AlertTriangle, ClipboardCheck } from 'lucide-react'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { getSystemConfig } from '@/lib/system-config'
import { PageHeader } from '@/components/layout/header'
import { KPICard } from '@/components/shared/kpi-card'
import { RemindersWidget } from '@/components/shared/reminders-widget'
import { BalancePolicyCard } from '@/components/shared/balance-policy-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { startOfDayCDMX, startOfWeekCDMX } from '@/lib/utils'
import { T } from '@/config/nichos'
import { getT } from '@/lib/idiomas/servidor'
import { Trans } from '@/lib/idiomas/trans'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Mi Dashboard') }
}
export const dynamic = 'force-dynamic'

export default async function TerapeutaDashboardPage() {
  const { t, locale, formatMxn, formatDateTime, tn } = await getT()
  const profile = await requireRole(['admin'])
  const [supabase, config] = await Promise.all([createServerClient(), getSystemConfig()])
  const noteMin = config.note_min_chars
  const transferTherapistPct = config.transfer_therapist_pct

  const todayStart = startOfDayCDMX()
  const todayEnd = new Date(todayStart.getTime() + 86400_000)
  const tomorrowEnd = new Date(todayEnd.getTime() + 86400_000)
  const weekEnd = new Date(todayStart.getTime() + 7 * 86400_000)

  // Month boundaries in CDMX: first moment of the month at 06:00 UTC (= 00:00 CDMX)
  const now = new Date()
  const cdmxNow = new Date(now.getTime() - 6 * 3600_000)
  const monthStart = new Date(Date.UTC(cdmxNow.getUTCFullYear(), cdmxNow.getUTCMonth(), 1, 6, 0, 0))
  const monthEnd = new Date(Date.UTC(cdmxNow.getUTCFullYear(), cdmxNow.getUTCMonth() + 1, 1, 6, 0, 0))

  const tid = profile.therapist_id

  if (!tid) {
    return (
      <div>
        <PageHeader title={t('Mi Dashboard')} description={t('Resumen de tu actividad.')} />
        <Card>
          <CardContent className="py-12 text-center text-brand-muted">
            {t(ERROR.profileNotLinked)}
          </CardContent>
        </Card>
      </div>
    )
  }

  const cycleStart = startOfWeekCDMX()

  const therapistRes = await supabase.from('therapists')
    .select('id, balance_policy')
    .eq('id', tid)
    .single()
  const therapistBalancePolicy = (therapistRes.data?.balance_policy ?? 'arrastrar') as 'arrastrar' | 'liquidar'

  const [
    activePatientsRes,
    todaySessionsRes,
    pendingRequestsRes,
    weekSessionsRes,
    monthIncomeRes,
    todayAgendaRes,
    pendingApprovalsListRes,
    pendingConfirmRes,
    remindersRes,
    unconfirmedTodayRes,
    attendedThisCycleRes,
    tomorrowSessionsRes,
    activePatientsFilesRes,
    conflictSessionsRes,
  ] = await Promise.all([
    supabase.from('patients').select('id', { count: 'exact', head: true })
      .eq('therapist_id', tid).eq('status', 'active'),
    supabase.from('sessions').select('id', { count: 'exact', head: true })
      .eq('therapist_id', tid)
      .gte('scheduled_at', todayStart.toISOString())
      .lt('scheduled_at', todayEnd.toISOString())
      .not('status', 'in', '("cancelled","cancelled_free","cancelled_billed")'),
    supabase.from('pending_approvals').select('id', { count: 'exact', head: true })
      .eq('requested_by_user_id', profile.user_id).eq('status', 'pending'),
    supabase.from('sessions').select('id', { count: 'exact', head: true })
      .eq('therapist_id', tid)
      .gte('scheduled_at', todayStart.toISOString())
      .lt('scheduled_at', weekEnd.toISOString())
      .not('status', 'in', '("cancelled","cancelled_free","cancelled_billed")'),
    supabase.from('payments').select('amount')
      .eq('therapist_id', tid)
      .gte('created_at', monthStart.toISOString())
      .lt('created_at', monthEnd.toISOString()),
    supabase.from('sessions')
      .select('id, scheduled_at, status, duration_minutes, patient:patients(preferred_name), room:rooms(name)')
      .eq('therapist_id', tid)
      .gte('scheduled_at', todayStart.toISOString())
      .lt('scheduled_at', weekEnd.toISOString())
      .order('scheduled_at', { ascending: true })
      .limit(15),
    supabase.from('pending_approvals')
      .select('id, type, status, created_at, patient:patients(preferred_name, full_name)')
      .eq('requested_by_user_id', profile.user_id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('sessions')
      .select('id, scheduled_at, status, session_notes, patient:patients(preferred_name)')
      .eq('therapist_id', tid)
      .in('status', ['attended', 'no_show'])
      .gte('scheduled_at', cycleStart.toISOString())
      .lt('scheduled_at', todayEnd.toISOString())
      .order('scheduled_at', { ascending: true }),
    supabase.from('user_reminders')
      .select('*')
      .eq('user_id', profile.user_id)
      .order('completed', { ascending: true })
      .order('due_at', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(100),
    // P2: sessions today with status 'scheduled' (not yet confirmed)
    supabase.from('sessions')
      .select('id, scheduled_at, patient:patients(id, preferred_name)')
      .eq('therapist_id', tid)
      .gte('scheduled_at', todayStart.toISOString())
      .lt('scheduled_at', todayEnd.toISOString())
      .eq('status', 'scheduled')
      .order('scheduled_at', { ascending: true }),
    // P2: attended sessions this cycle (to cross with payments)
    supabase.from('sessions')
      .select('id, scheduled_at, patient:patients(id, preferred_name)')
      .eq('therapist_id', tid)
      .eq('status', 'attended')
      .gte('scheduled_at', cycleStart.toISOString())
      .lt('scheduled_at', todayEnd.toISOString())
      .order('scheduled_at', { ascending: false })
      .limit(60),
    // P2: tomorrow's sessions (24h reminder)
    supabase.from('sessions')
      .select('id, scheduled_at, patient:patients(preferred_name)')
      .eq('therapist_id', tid)
      .gte('scheduled_at', todayEnd.toISOString())
      .lt('scheduled_at', tomorrowEnd.toISOString())
      .not('status', 'in', '("cancelled","cancelled_free","cancelled_billed")')
      .order('scheduled_at', { ascending: true }),
    // P2: active patients — check for incomplete files
    supabase.from('patients')
      .select('id, preferred_name, full_name, emergency_contact_name, emergency_contact_phone, onboarding_completed')
      .eq('therapist_id', tid)
      .eq('status', 'active'),
    // therapist_change: sessions tagged 'conflict' after reassignment
    supabase.from('sessions')
      .select('id, scheduled_at, patient:patients(preferred_name)')
      .eq('therapist_id', tid)
      .eq('tag', 'conflict')
      .gt('scheduled_at', now.toISOString())
      .not('status', 'in', '("cancelled","cancelled_free","cancelled_billed")')
      .order('scheduled_at', { ascending: true }),
  ])

  // P2: cross-reference attended sessions with payments to find unpaid ones
  type AttendedSession = { id: string; scheduled_at: string; patient: { id?: string; preferred_name?: string } | null }
  const attendedSessions = (attendedThisCycleRes.data || []) as unknown as AttendedSession[]
  const attendedIds = attendedSessions.map((s) => s.id)
  let sessionsWithPayment = new Set<string>()
  if (attendedIds.length > 0) {
    const { data: paidRows } = await supabase
      .from('payments')
      .select('session_id')
      .in('session_id', attendedIds)
    if (paidRows) {
      for (const r of paidRows) {
        if (r.session_id) sessionsWithPayment.add(r.session_id)
      }
    }
  }
  const sessionsNoPago = attendedSessions.filter((s) => !sessionsWithPayment.has(s.id))

  type AgendaSession = {
    id: string; scheduled_at: string; status: string; duration_minutes: number
    patient: { preferred_name?: string } | null
    room: { name?: string } | null
  }
  type PendingApproval = {
    id: string; type: string; status: string; created_at: string
    patient: { preferred_name?: string; full_name?: string } | null
  }
  type PendingConfirmSession = {
    id: string; scheduled_at: string; status: string; session_notes: string | null
    patient: { preferred_name?: string } | null
  }
  type UnconfirmedSession = { id: string; scheduled_at: string; patient: { id?: string; preferred_name?: string } | null }
  type TomorrowSession = { id: string; scheduled_at: string; patient: { preferred_name?: string } | null }
  type ConflictSession = { id: string; scheduled_at: string; patient: { preferred_name?: string } | null }
  type PatientFile = { id: string; preferred_name: string; full_name: string; emergency_contact_name: string; emergency_contact_phone: string; onboarding_completed: boolean }

  const todayAgenda = (todayAgendaRes.data || []) as unknown as AgendaSession[]
  const todayOnly = todayAgenda.filter(
    (s) => new Date(s.scheduled_at) >= todayStart && new Date(s.scheduled_at) < todayEnd
  )
  const restWeek = todayAgenda.filter(
    (s) => new Date(s.scheduled_at) >= todayEnd
  )
  const pendingList = (pendingApprovalsListRes.data || []) as unknown as PendingApproval[]
  const pendingConfirmAll = (pendingConfirmRes.data || []) as unknown as PendingConfirmSession[]
  const pendingNotesSessions = pendingConfirmAll.filter(
    (s) => !s.session_notes || s.session_notes.trim().length < noteMin,
  )
  const monthIncome = (monthIncomeRes.data || []).reduce((s, p: { amount: number }) => s + Number(p.amount || 0), 0)

  const unconfirmedToday = (unconfirmedTodayRes.data || []) as unknown as UnconfirmedSession[]
  const tomorrowSessions = (tomorrowSessionsRes.data || []) as unknown as TomorrowSession[]
  const allPatients = (activePatientsFilesRes.data || []) as unknown as PatientFile[]
  const conflictSessions = (conflictSessionsRes.data || []) as unknown as ConflictSession[]
  const incompleteFiles = allPatients.filter((p) =>
    !p.emergency_contact_name?.trim() || !p.emergency_contact_phone?.trim() || !p.onboarding_completed
  )

  // All P2 pending items (including post-reassignment conflicts)
  const totalPendientes = unconfirmedToday.length + pendingNotesSessions.length + sessionsNoPago.length + incompleteFiles.length + conflictSessions.length

  const statusBadge = (status: string) => {
    switch (status) {
      case 'scheduled': return <Badge variant="info">{t('Agendada')}</Badge>
      case 'confirmed': return <Badge variant="teal">{t('Confirmada')}</Badge>
      case 'attended': return <Badge variant="success">{t('Asistió')}</Badge>
      case 'no_show': return <Badge variant="danger">{t('No asistió')}</Badge>
      case 'cancelled':
      case 'cancelled_free': return <Badge variant="muted">{t('Cancelada')}</Badge>
      case 'cancelled_billed': return <Badge variant="danger">{t('Cancelada · cobro')}</Badge>
      default: return <Badge>{status}</Badge>
    }
  }

  return (
    <div>
      <PageHeader
        title={t('Mi Dashboard')}
        description={t('{bienvenida}, {nombre}. Resumen de tu actividad.', { bienvenida: t(T.bienvenida), nombre: profile.full_name.split(' ')[0] })}
      />

      {/* Pending notes banner */}
      {pendingNotesSessions.length > 0 && (
        <Link href="/terapeuta/confirmar"
          className="flex items-center gap-3 mb-6 px-4 py-3 rounded-xl bg-brand-orange/10 border border-brand-orange/30 text-sm text-brand-orange hover:bg-brand-orange/15 transition-colors">
          <AlertTriangle size={16} />
          <span>
            <Trans texto={tn(pendingNotesSessions.length, '<1>{n}</1> {sesion} sin {nota} este ciclo: pago congelado hasta el sábado.', '<1>{n}</1> {sesiones} sin {nota} este ciclo: pago congelado hasta el sábado.')} partes={[<strong />]} />
          </span>
          <span className="ml-auto text-xs underline">{t('Completar →')}</span>
        </Link>
      )}

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-8 stagger-list">
        <KPICard
          label={t('{Personas} en atención')}
          value={activePatientsRes.count ?? 0}
          icon={<Users size={18} />}
          sublabel={<Link href="/terapeuta/mis-pacientes" className="hover:underline text-brand-teal">{t('Ver lista →')}</Link>}
        />
        <KPICard
          label={t('{Sesiones} hoy')}
          value={todaySessionsRes.count ?? 0}
          icon={<Calendar size={18} />}
          variant="info"
          sublabel={<Link href="/terapeuta/confirmar" className="hover:underline text-brand-blue">{t('Confirmar →')}</Link>}
        />
        <KPICard
          label={t('{Sesiones} esta semana')}
          value={weekSessionsRes.count ?? 0}
          icon={<Clock size={18} />}
          variant="info"
        />
        <KPICard
          label={t('Solicitudes pendientes')}
          value={pendingRequestsRes.count ?? 0}
          icon={<Inbox size={18} />}
          variant={(pendingRequestsRes.count ?? 0) > 0 ? 'warning' : 'default'}
          sublabel={
            (pendingRequestsRes.count ?? 0) > 0
              ? <Link href="/terapeuta/mis-solicitudes" className="text-brand-orange hover:underline">{t('Revisar →')}</Link>
              : t('Sin pendientes')
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="lg:col-span-2 flex flex-col gap-6">

          {/* P2: Mis pendientes de hoy */}
          <Card className="border border-brand-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ClipboardCheck size={16} className={totalPendientes > 0 ? 'text-brand-orange' : 'text-brand-teal'} />
                {t('Mis pendientes')}
                {totalPendientes > 0 && (
                  <span className="ml-auto text-xs font-normal bg-brand-orange/10 text-brand-orange px-2 py-0.5 rounded-full">
                    {totalPendientes}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {totalPendientes === 0 && tomorrowSessions.length === 0 ? (
                <p className="px-5 py-6 text-sm text-center text-brand-teal font-medium">{t('✓ Todo al día')}</p>
              ) : (
                <ul className="divide-y divide-brand-border text-sm">
                  {unconfirmedToday.map((s) => (
                    <li key={s.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-brand-text">{t('{Sesion} sin confirmar')}</p>
                        <p className="text-xs text-brand-muted">
                          {s.patient?.preferred_name || '—'} · {new Date(s.scheduled_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <Link href="/terapeuta/confirmar" className="text-xs text-brand-teal hover:underline shrink-0">
                        {t('Confirmar →')}
                      </Link>
                    </li>
                  ))}
                  {pendingNotesSessions.map((s) => (
                    <li key={s.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-brand-orange">{t('Sin {nota}')}</p>
                        <p className="text-xs text-brand-muted">
                          {s.patient?.preferred_name || '—'} · {formatDateTime(s.scheduled_at)}
                        </p>
                      </div>
                      <Link href="/terapeuta/confirmar" className="text-xs text-brand-teal hover:underline shrink-0">
                        {t('Agregar →')}
                      </Link>
                    </li>
                  ))}
                  {sessionsNoPago.map((s) => (
                    <li key={s.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-brand-text">{t('{Sesion} sin pago registrado')}</p>
                        <p className="text-xs text-brand-muted">
                          {s.patient?.preferred_name || '—'} · {formatDateTime(s.scheduled_at)}
                        </p>
                      </div>
                      <Link
                        href={`/terapeuta/mis-pacientes/${s.patient?.id ?? ''}`}
                        className="text-xs text-brand-teal hover:underline shrink-0"
                      >
                        {t('Registrar →')}
                      </Link>
                    </li>
                  ))}
                  {incompleteFiles.map((p) => (
                    <li key={p.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-brand-text">{t('Ficha incompleta')}</p>
                        <p className="text-xs text-brand-muted">
                          {p.preferred_name || p.full_name}
                          {!p.onboarding_completed && <> {t('· onboarding pendiente')}</>}
                          {(!p.emergency_contact_name?.trim() || !p.emergency_contact_phone?.trim()) && <> {t('· contacto de emergencia faltante')}</>}
                        </p>
                      </div>
                      <Link href={`/terapeuta/mis-pacientes/${p.id}`} className="text-xs text-brand-teal hover:underline shrink-0">
                        {t('Ver ficha →')}
                      </Link>
                    </li>
                  ))}
                  {conflictSessions.map((s) => (
                    <li key={s.id} className="px-5 py-3 flex items-center justify-between gap-3 bg-brand-orange/5">
                      <div className="min-w-0">
                        <p className="font-medium text-brand-orange">{t('{Sesion} en conflicto de horario')}</p>
                        <p className="text-xs text-brand-muted">
                          {s.patient?.preferred_name || '—'} ·{' '}
                          {new Date(s.scheduled_at).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })}
                          {' '}
                          {new Date(s.scheduled_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                          {' · '}{t('Reagendar con coordinación')}
                        </p>
                      </div>
                      <Link href="/terapeuta/mis-solicitudes" className="text-xs text-brand-orange hover:underline shrink-0">
                        {t('Ver →')}
                      </Link>
                    </li>
                  ))}
                  {tomorrowSessions.length > 0 && (
                    <li className="px-5 py-3">
                      <p className="text-xs font-semibold text-brand-muted uppercase tracking-wide mb-2">{t('Mañana (recordatorio 24 h)')}</p>
                      <ul className="flex flex-col gap-1">
                        {tomorrowSessions.map((s) => (
                          <li key={s.id} className="flex items-center gap-2 text-xs text-brand-text">
                            <span className="bg-brand-teal/10 text-brand-teal px-1.5 py-0.5 rounded shrink-0">
                              {new Date(s.scheduled_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {s.patient?.preferred_name || '—'}
                          </li>
                        ))}
                      </ul>
                    </li>
                  )}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Today's agenda */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
                <span className="flex items-center gap-2"><Calendar size={16} />{' '}{t('Hoy')}</span>
                <Link href="/terapeuta/mi-agenda" className="text-xs text-brand-teal hover:underline font-normal">
                  {t('Agenda completa →')}
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {todayOnly.length === 0 ? (
                <p className="px-5 py-8 text-sm text-center text-brand-muted">{t('Sin {sesiones} para hoy.')}</p>
              ) : (
                <ul className="divide-y divide-brand-border">
                  {todayOnly.map((s) => (
                    <li key={s.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-medium bg-brand-teal/10 text-brand-teal px-2 py-0.5 rounded shrink-0">
                          {new Date(s.scheduled_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm text-brand-text">{s.patient?.preferred_name || '—'}</p>
                          {s.room && <p className="text-xs text-brand-muted">{t('{nombre} · {duration_minutes} min', { nombre: s.room.name ?? '', duration_minutes: s.duration_minutes })}</p>}
                        </div>
                      </div>
                      {statusBadge(s.status)}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Rest of week */}
          {restWeek.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock size={16} />{' '}{t('Esta semana')}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ul className="divide-y divide-brand-border">
                  {restWeek.map((s) => (
                    <li key={s.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs text-brand-muted shrink-0 w-28">
                          {formatDateTime(s.scheduled_at)}
                        </span>
                        <p className="text-sm text-brand-text truncate">{s.patient?.preferred_name || '—'}</p>
                      </div>
                      {statusBadge(s.status)}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Pending requests */}
          {pendingList.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="flex items-center gap-2"><AlertCircle size={16} className="text-brand-orange" />{' '}{t('Mis solicitudes pendientes')}</span>
                  <Link href="/terapeuta/mis-solicitudes" className="text-xs text-brand-teal hover:underline font-normal">
                    {t('Ver todas →')}
                  </Link>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ul className="divide-y divide-brand-border">
                  {pendingList.map((a) => (
                    <li key={a.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm text-brand-text">{t(APPROVAL_TYPE_LABEL[a.type as keyof typeof APPROVAL_TYPE_LABEL]) ?? a.type}</p>
                        {a.patient && (
                          <p className="text-xs text-brand-muted">{a.patient.preferred_name || a.patient.full_name}</p>
                        )}
                      </div>
                      <Badge variant="warning">{t('Pendiente')}</Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader><CardTitle className="text-sm">{t('Ingresos este mes')}</CardTitle></CardHeader>
            <CardContent>
              <p className="font-titulos text-3xl font-bold text-brand-green">{formatMxn(monthIncome)}</p>
              <p className="text-xs text-brand-muted mt-1">{t('Tu parte ({transferTherapistPct}% por transferencia)', { transferTherapistPct })}</p>
            </CardContent>
          </Card>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-3">{t('Accesos rápidos')}</p>
            <div className="flex flex-col gap-2">
              {[
                { href: '/terapeuta/confirmar', label: t('Confirmar {sesiones} de hoy'), icon: CheckCircle2, color: 'text-brand-teal' },
                { href: '/terapeuta/mi-agenda', label: t('Ver mi agenda completa'), icon: Calendar, color: 'text-brand-blue' },
                { href: '/terapeuta/mis-solicitudes', label: t('Mis solicitudes'), icon: Inbox, color: 'text-brand-orange' },
                { href: '/terapeuta/mis-pacientes', label: t('Mis {personas}'), icon: Users, color: 'text-brand-green' },
              ].map(({ href, label, icon: Icon, color }) => (
                <Link key={href} href={href}
                  className="sidebar-nav-item flex items-center gap-3 px-4 py-3 rounded-xl border border-brand-border bg-brand-surface hover:bg-brand-surface-2 hover:border-brand-teal/30 text-sm text-brand-text">
                  <span className="nav-icon"><Icon size={16} className={color} /></span>
                  {label}
                </Link>
              ))}
            </div>
          </div>

          <BalancePolicyCard therapistId={tid} initialPolicy={therapistBalancePolicy} />

          <RemindersWidget initialReminders={(remindersRes.data || []) as Parameters<typeof RemindersWidget>[0]['initialReminders']} />
        </div>
      </div>
    </div>
  )
}
