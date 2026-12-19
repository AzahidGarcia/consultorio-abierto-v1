import { ENTITY, PATIENT_STATUS_LABEL } from '@/lib/labels'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatMxn } from '@/lib/utils'
import { siteConfig } from '@/config/site'

export const metadata: Metadata = { title: 'Mi Estadística' }
export const dynamic = 'force-dynamic'

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1).toISOString()
}
function startOfYear(date: Date) {
  return new Date(date.getFullYear(), 0, 1).toISOString()
}

const ACCENT: Record<string, string> = {
  teal: 'bg-brand-teal',
  green: 'bg-brand-green',
  blue: 'bg-brand-blue',
  purple: 'bg-brand-purple',
}

function StatCard({
  label,
  value,
  sub,
  accent = 'teal',
}: {
  label: string
  value: string
  sub?: string
  accent?: 'teal' | 'green' | 'blue' | 'purple'
}) {
  return (
    <Card className="card-lift border border-brand-border overflow-hidden">
      <div className={`h-0.5 w-full ${ACCENT[accent]}`} aria-hidden />
      <CardContent className="pt-4 pb-5">
        <p className="text-xs text-brand-muted uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold font-titulos text-brand-text mt-1">{value}</p>
        {sub && <p className="text-xs text-brand-muted mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  )
}

export default async function MiEstadisticaPage() {
  const profile = await requireRole(['admin'])

  if (!profile.therapist_id) {
    redirect('/terapeuta/mi-agenda')
  }

  const tid = profile.therapist_id
  const supabase = await createServerClient()
  const now = new Date()
  const monthStart = startOfMonth(now)
  const yearStart = startOfYear(now)

  const [
    patientsRes,
    sessionsMonthRes,
    sessionsYearRes,
    paymentsMonthRes,
    paymentsYearRes,
    recentSessionsRes,
    recentPaymentsRes,
  ] = await Promise.all([
    supabase
      .from('patients')
      .select('id, status', { count: 'exact' })
      .eq('therapist_id', tid)
      .in('status', ['active', 'paused']),
    supabase
      .from('sessions')
      .select('id, status', { count: 'exact' })
      .eq('therapist_id', tid)
      .eq('status', 'attended')
      .gte('scheduled_at', monthStart),
    supabase
      .from('sessions')
      .select('id, status', { count: 'exact' })
      .eq('therapist_id', tid)
      .eq('status', 'attended')
      .gte('scheduled_at', yearStart),
    supabase
      .from('payments')
      .select('amount, therapist_share, association_share')
      .eq('therapist_id', tid)
      .gte('created_at', monthStart),
    supabase
      .from('payments')
      .select('amount, therapist_share, association_share')
      .eq('therapist_id', tid)
      .gte('created_at', yearStart),
    supabase
      .from('sessions')
      .select('id, scheduled_at, status, duration_minutes, patient:patients(preferred_name, full_name)')
      .eq('therapist_id', tid)
      .order('scheduled_at', { ascending: false })
      .limit(8),
    supabase
      .from('payments')
      .select('id, amount, created_at, payment_method, therapist_share, association_share, patient:patients(preferred_name, full_name)')
      .eq('therapist_id', tid)
      .order('created_at', { ascending: false })
      .limit(8),
  ])

  type PaymentRow = { amount: number; therapist_share: number; association_share: number }

  const sumMonth = (paymentsMonthRes.data as PaymentRow[] || []).reduce(
    (acc, p) => ({ total: acc.total + p.amount, therapist: acc.therapist + p.therapist_share, assoc: acc.assoc + p.association_share }),
    { total: 0, therapist: 0, assoc: 0 },
  )
  const sumYear = (paymentsYearRes.data as PaymentRow[] || []).reduce(
    (acc, p) => ({ total: acc.total + p.amount, therapist: acc.therapist + p.therapist_share, assoc: acc.assoc + p.association_share }),
    { total: 0, therapist: 0, assoc: 0 },
  )

  const monthName = now.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
  const yearLabel = now.getFullYear().toString()

  type SessionRow = { id: string; scheduled_at: string; status: string; duration_minutes: number; patient: { preferred_name?: string; full_name?: string } | null }
  type PaymentDetailRow = { id: string; amount: number; created_at: string; payment_method: string; therapist_share: number; association_share: number; patient: { preferred_name?: string; full_name?: string } | null }

  const recentSessions = (recentSessionsRes.data as SessionRow[] || [])
  const recentPayments = (recentPaymentsRes.data as PaymentDetailRow[] || [])

  const STATUS_LABEL: Record<string, string> = {
    scheduled: 'Agendada', confirmed: 'Confirmada', attended: 'Realizada',
    cancelled: 'Cancelada', cancelled_free: 'Cancelada', cancelled_billed: 'Cancelada · cobro', no_show: 'No asistió',
  }

  return (
    <div>
      <PageHeader
        title="Mi Estadística"
        description={`Resumen de tu actividad, ingresos y contribución a ${siteConfig.name}.`}
      />

      <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-3">Este mes — {monthName}</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6 stagger-list">
        <StatCard label={`${ENTITY.Sessions} realizadas`} value={String(sessionsMonthRes.count ?? 0)} sub="con estatus 'Realizada'" accent="blue" />
        <StatCard label="Ingresos totales" value={formatMxn(sumMonth.total)} sub="suma de cobros del mes" accent="green" />
        <StatCard label="Tu parte" value={formatMxn(sumMonth.therapist)} sub="ingresos que te corresponden" accent="teal" />
        <StatCard label="Aporte a la organización" value={formatMxn(sumMonth.assoc)} sub="contribución del mes" accent="purple" />
      </div>

      <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-3">Acumulado {yearLabel}</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8 stagger-list">
        <StatCard label={`${ENTITY.Sessions} realizadas`} value={String(sessionsYearRes.count ?? 0)} accent="blue" />
        <StatCard label="Ingresos totales" value={formatMxn(sumYear.total)} accent="green" />
        <StatCard label="Tu parte" value={formatMxn(sumYear.therapist)} accent="teal" />
        <StatCard label="Aporte a la organización" value={formatMxn(sumYear.assoc)} accent="purple" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
        <StatCard label={`${ENTITY.Patients} en atención`} value={String(patientsRes.count ?? 0)} sub={`${PATIENT_STATUS_LABEL.active} o ${PATIENT_STATUS_LABEL.paused.toLowerCase()}`} accent="teal" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Últimas {ENTITY.sessions}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentSessions.length === 0 ? (
              <p className="px-5 pb-4 text-xs text-brand-muted">Sin {ENTITY.sessions} registradas.</p>
            ) : (
              <ul className="divide-y divide-brand-border">
                {recentSessions.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div>
                      <p className="text-sm text-brand-text">
                        {s.patient?.preferred_name || s.patient?.full_name || '—'}
                      </p>
                      <p className="text-xs text-brand-muted">
                        {new Date(s.scheduled_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                        {' · '}{s.duration_minutes} min
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      s.status === 'attended' ? 'bg-brand-teal/10 text-brand-teal' :
                      ['cancelled', 'cancelled_free', 'cancelled_billed', 'no_show'].includes(s.status) ? 'bg-brand-red/10 text-brand-red' :
                      'bg-brand-yellow/10 text-brand-yellow'
                    }`}>
                      {STATUS_LABEL[s.status] ?? s.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Últimos pagos</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentPayments.length === 0 ? (
              <p className="px-5 pb-4 text-xs text-brand-muted">Sin pagos registrados.</p>
            ) : (
              <ul className="divide-y divide-brand-border">
                {recentPayments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div>
                      <p className="text-sm font-medium text-brand-text">{formatMxn(p.amount)}</p>
                      <p className="text-xs text-brand-muted">
                        {p.patient?.preferred_name || p.patient?.full_name || '—'}
                        {' · '}{new Date(p.created_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-brand-teal font-medium">+{formatMxn(p.therapist_share)}</p>
                      <p className="text-xs text-brand-muted">{formatMxn(p.association_share)} organización</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
