import { APPROVAL_TYPE_LABEL } from '@/lib/labels'
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Users, UserPlus, Calendar, Wallet, Receipt, AlertOctagon, CheckCircle2, ClipboardList,
} from 'lucide-react'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { KPICard } from '@/components/shared/kpi-card'
import { RemindersWidget } from '@/components/shared/reminders-widget'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { lunesDeLaSemanaCDMX } from '@/lib/domain/tiempo'
import { siteConfig } from '@/config/site'
import { getT } from '@/lib/idiomas/servidor'
import { Trans } from '@/lib/idiomas/trans'
import { marca, type Texto } from '@/lib/idiomas/nucleo'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Dashboard') }
}
export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const { t, formatMxn, formatDateTime, tn } = await getT()
  const profile = await requireRole(['superadmin'])
  const supabase = await createServerClient()

  const now = new Date()
  // Lunes 00:00 CDMX de esta semana y 7 días después
  const startOfWeek = lunesDeLaSemanaCDMX(now)
  const endOfWeek = new Date(startOfWeek.getTime() + 7 * 24 * 60 * 60 * 1000)

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)

  const [
    activePatientsRes,
    newPatientsRes,
    weekSessionsRes,
    unverifiedPaymentsRes,
    pendingApprovalsRes,
    weekPaymentsRes,
    incompleteOnboardingsRes,
    weeklyAgendaRes,
    pendingApprovalListRes,
    intakeSubmissionsRes,
    remindersRes,
  ] = await Promise.all([
    supabase.from('patients').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('patients').select('id', { count: 'exact', head: true })
      .gte('created_at', startOfMonth.toISOString()).lt('created_at', endOfMonth.toISOString()),
    supabase.from('sessions').select('id', { count: 'exact', head: true })
      .gte('scheduled_at', startOfWeek.toISOString()).lt('scheduled_at', endOfWeek.toISOString())
      .not('status', 'in', '("cancelled","cancelled_free","cancelled_billed")'),
    supabase.from('payments').select('id', { count: 'exact', head: true }).eq('receipt_verified', false),
    supabase.from('pending_approvals').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('payments').select('amount')
      .gte('created_at', startOfWeek.toISOString()).lt('created_at', endOfWeek.toISOString()),
    supabase.from('patients')
      .select('id, preferred_name, full_name, created_at')
      .eq('onboarding_completed', false)
      .order('created_at', { ascending: false }).limit(8),
    supabase.from('sessions')
      .select('id, scheduled_at, status, patient:patients(preferred_name), therapist:therapists(preferred_name, full_name)')
      .gte('scheduled_at', startOfWeek.toISOString()).lt('scheduled_at', endOfWeek.toISOString())
      .order('scheduled_at', { ascending: true }).limit(25),
    supabase.from('pending_approvals')
      .select('id, type, created_at, patient:patients(preferred_name, full_name), requester:profiles!pending_approvals_requested_by_user_id_fkey(full_name)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(6),
    supabase.from('intake_submissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('user_reminders')
      .select('*')
      .eq('user_id', profile.user_id)
      .order('completed', { ascending: true })
      .order('due_at', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(100),
  ])

  type AgendaSession = {
    id: string; scheduled_at: string; status: string
    patient: { preferred_name?: string } | null
    therapist: { preferred_name?: string; full_name?: string } | null
  }
  type PendingApproval = {
    id: string; type: string; created_at: string
    patient: { preferred_name?: string; full_name?: string } | null
    requester: { full_name?: string } | null
  }

  const weeklyAgenda = (weeklyAgendaRes.data || []) as unknown as AgendaSession[]
  const incompleteOnboardings = (incompleteOnboardingsRes.data || []) as Array<{ id: string; preferred_name: string; full_name: string; created_at: string }>
  const pendingApprovalList = (pendingApprovalListRes.data || []) as unknown as PendingApproval[]
  const weeklyIncome = (weekPaymentsRes.data || []).reduce((sum, p: { amount: number }) => sum + Number(p.amount || 0), 0)

  const pendingCount = pendingApprovalsRes.count ?? 0
  const unverifiedCount = unverifiedPaymentsRes.count ?? 0
  const intakeCount = intakeSubmissionsRes.count ?? 0

  // Nombres de cada tipo de solicitud: salen de labels.ts (cambian según el nicho)
  const APPROVAL_LABEL: Record<string, Texto> = {
    ...APPROVAL_TYPE_LABEL,
    reschedule_once: marca('Reagendar (una vez)'),
    reschedule_permanent: marca('Reagendar (permanente)'),
  }

  return (
    <div>
      <PageHeader title={t('Dashboard')} description={t('Resumen operativo de {nombre}.', { nombre: siteConfig.name })} />

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 stagger-list">
        <KPICard label={t('{Personas} en atención')} value={activePatientsRes.count ?? 0} icon={<Users size={18} />} />
        <KPICard label={t('Nuevos este mes')} value={newPatientsRes.count ?? 0} icon={<UserPlus size={18} />} variant="success" />
        <KPICard label={t('{Sesiones} esta semana')} value={weekSessionsRes.count ?? 0} icon={<Calendar size={18} />} variant="info" />
        <KPICard label={t('Ingreso semanal')} value={formatMxn(weeklyIncome)} icon={<Wallet size={18} />} variant="success" />
        <KPICard
          label={t('Recibos pendientes')}
          value={unverifiedCount}
          icon={<Receipt size={18} />}
          variant={unverifiedCount > 0 ? 'warning' : 'default'}
          sublabel={unverifiedCount > 0 ? <Link href="/admin/pagos" className="text-brand-orange hover:underline">{t('Revisar →')}</Link> : t('Al día')}
        />
        <KPICard
          label={t('Aprobaciones pendientes')}
          value={pendingCount}
          icon={<AlertOctagon size={18} />}
          variant={pendingCount > 0 ? 'warning' : 'default'}
          sublabel={pendingCount > 0 ? <Link href="/admin/aprobaciones" className="text-brand-orange hover:underline">{t('Revisar →')}</Link> : t('Al día')}
        />
      </div>

      {/* Pending action banners */}
      {(pendingCount > 0 || unverifiedCount > 0 || intakeCount > 0) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {pendingCount > 0 && (
            <Link href="/admin/aprobaciones"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-orange/10 border border-brand-orange/30 border-l-2 border-l-brand-orange text-sm text-brand-orange hover:bg-brand-orange/15 transition-colors">
              <AlertOctagon size={15} />
              <span><Trans texto={tn(pendingCount, '<1>{n}</1> aprobación esperando tu revisión', '<1>{n}</1> aprobaciones esperando tu revisión')} partes={[<strong />]} /></span>
            </Link>
          )}
          {unverifiedCount > 0 && (
            <Link href="/admin/pagos"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-yellow/10 border border-brand-yellow/30 border-l-2 border-l-brand-yellow text-sm text-brand-yellow hover:bg-brand-yellow/15 transition-colors">
              <Receipt size={15} />
              <span><Trans texto={tn(unverifiedCount, '<1>{n}</1> recibo por verificar', '<1>{n}</1> recibos por verificar')} partes={[<strong />]} /></span>
            </Link>
          )}
          {intakeCount > 0 && (
            <Link href="/admin/aprobaciones"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue/10 border border-brand-blue/30 border-l-2 border-l-brand-blue text-sm text-brand-blue hover:bg-brand-blue/15 transition-colors">
              <ClipboardList size={15} />
              <span><Trans texto={tn(intakeCount, '<1>{n}</1> solicitud de ingreso pendiente', '<1>{n}</1> solicitudes de ingreso pendientes')} partes={[<strong />]} /></span>
            </Link>
          )}
        </div>
      )}

      {/* Main grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Weekly agenda — 2 cols */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
              {t('Agenda de la semana')}
              <Link href="/admin/calendario" className="text-xs text-brand-teal hover:underline font-normal">{t('Ver calendario →')}</Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('Fecha y hora')}</TableHead>
                  <TableHead>{t('{Persona}')}</TableHead>
                  <TableHead>{t('{Profesional}')}</TableHead>
                  <TableHead>{t('Estado')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {weeklyAgenda.length > 0 ? (
                  weeklyAgenda.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{formatDateTime(s.scheduled_at)}</TableCell>
                      <TableCell>{s.patient?.preferred_name || '—'}</TableCell>
                      <TableCell>{s.therapist?.preferred_name || s.therapist?.full_name || '—'}</TableCell>
                      <TableCell><SessionStatusBadge status={s.status} /></TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableEmpty colSpan={4} message={t('No hay {sesiones} agendadas esta semana.')} />
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Right column */}
        <div className="flex flex-col gap-6">
          {/* Pending approvals list */}
          {pendingApprovalList.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="flex items-center gap-2 text-brand-orange">
                    <AlertOctagon size={15} />{' '}{t('Aprobaciones pendientes')}
                  </span>
                  <Link href="/admin/aprobaciones" className="text-xs text-brand-teal hover:underline font-normal">
                    {t('Ver todas →')}
                  </Link>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ul className="divide-y divide-brand-border">
                  {pendingApprovalList.map((a) => (
                    <li key={a.id} className="px-5 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-brand-text">{APPROVAL_LABEL[a.type] ? t(APPROVAL_LABEL[a.type]) : a.type}</p>
                        <Badge variant="warning" className="text-xs shrink-0">{t('Pendiente')}</Badge>
                      </div>
                      <p className="text-xs text-brand-muted mt-0.5">
                        {a.requester?.full_name || '—'}
                        {a.patient && ` · ${a.patient.preferred_name || a.patient.full_name}`}
                      </p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Incomplete onboardings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-brand-yellow" />{' '}{t('Onboardings incompletos')}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y divide-brand-border">
                {incompleteOnboardings.length === 0 ? (
                  <li className="px-5 py-8 text-center text-sm text-brand-muted">{t('Sin pendientes.')}</li>
                ) : (
                  incompleteOnboardings.map((p) => (
                    <li key={p.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-brand-text truncate">{p.preferred_name || p.full_name}</p>
                        <p className="text-xs text-brand-muted">{t('alta {fecha}', { fecha: formatDateTime(p.created_at) }, 'registro')}</p>
                      </div>
                      <Link href={`/admin/pacientes/${p.id}`} className="text-xs text-brand-teal hover:underline shrink-0">
                        {t('Completar →')}
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </CardContent>
          </Card>

          {/* Reminders */}
          <RemindersWidget initialReminders={(remindersRes.data || []) as Parameters<typeof RemindersWidget>[0]['initialReminders']} />
        </div>
      </div>
    </div>
  )
}

async function SessionStatusBadge({ status }: { status: string }) {
  const { t } = await getT()
  switch (status) {
    case 'scheduled': return <Badge variant="info">{t('Agendada')}</Badge>
    case 'confirmed': return <Badge variant="teal">{t('Confirmada')}</Badge>
    case 'attended': return <Badge variant="success">{t('Asistió')}</Badge>
    case 'no_show': return <Badge variant="danger">{t('No asistió')}</Badge>
    case 'cancelled':
    case 'cancelled_free': return <Badge variant="muted">{t('Cancelada')}</Badge>
    case 'cancelled_billed': return <Badge variant="danger">{t('Cancelada · cobro')}</Badge>
    case 'rescheduled': return <Badge variant="warning">{t('Reagendada')}</Badge>
    default: return <Badge>{status}</Badge>
  }
}
