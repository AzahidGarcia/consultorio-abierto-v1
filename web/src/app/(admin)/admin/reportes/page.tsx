import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { KPICard } from '@/components/shared/kpi-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  SessionsByTherapistChart,
  PatientDistributionChart,
  MonthlyIncomeChart,
} from '@/components/shared/charts'
import { getT } from '@/lib/idiomas/servidor'
import { marca } from '@/lib/idiomas/nucleo'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Reportes') }
}
export const dynamic = 'force-dynamic'

const MONTH_NAMES = [marca('Ene'), marca('Feb'), marca('Mar'), marca('Abr'), marca('May'), marca('Jun'), marca('Jul'), marca('Ago'), marca('Sep'), marca('Oct'), marca('Nov'), marca('Dic')]

export default async function ReportesPage() {
  const { t, formatMxn, formatDate, idioma } = await getT()
  await requireRole(['superadmin', 'readonly'])
  const supabase = await createServerClient()

  const now = new Date()
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const startQuarter = new Date(
    now.getFullYear(),
    Math.floor(now.getMonth() / 3) * 3,
    1,
  )
  const startYear = new Date(now.getFullYear(), 0, 1)

  const sumPayments = async (start: Date) => {
    const { data } = await supabase
      .from('payments')
      .select('amount')
      .gte('created_at', start.toISOString())
    return (data || []).reduce((s, p: { amount: number }) => s + Number(p.amount || 0), 0)
  }

  const countSessions = async (start: Date) => {
    const { count } = await supabase
      .from('sessions')
      .select('id', { count: 'exact', head: true })
      .gte('scheduled_at', start.toISOString())
      .eq('status', 'attended')
    return count || 0
  }

  const [
    monthIncome,
    quarterIncome,
    yearIncome,
    monthSessions,
    quarterSessions,
    yearSessions,
    activePatients,
    freePatients,
    sessionsByTherapistData,
    last6MonthsPaymentsData,
  ] = await Promise.all([
    sumPayments(startMonth),
    sumPayments(startQuarter),
    sumPayments(startYear),
    countSessions(startMonth),
    countSessions(startQuarter),
    countSessions(startYear),
    supabase
      .from('patients')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')
      .then((r) => r.count || 0),
    supabase
      .from('patients')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')
      .eq('is_free_tier', true)
      .then((r) => r.count || 0),
    supabase
      .from('sessions')
      .select('therapist:therapists(preferred_name, full_name)')
      .eq('status', 'attended')
      .gte('scheduled_at', startYear.toISOString()),
    supabase
      .from('payments')
      .select('amount, created_at')
      .gte('created_at', new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString())
      .order('created_at', { ascending: true }),
  ])

  type TherapistRaw = { therapist: { preferred_name?: string; full_name?: string } | null }
  const therapistCounts = new Map<string, number>()
  for (const row of (sessionsByTherapistData.data || []) as TherapistRaw[]) {
    const name = row.therapist?.preferred_name || row.therapist?.full_name || t('Desconocido')
    therapistCounts.set(name, (therapistCounts.get(name) ?? 0) + 1)
  }
  const sessionsByTherapist = Array.from(therapistCounts.entries())
    .map(([name, sesiones]) => ({ name, sesiones }))
    .sort((a, b) => b.sesiones - a.sesiones)

  const monthlyMap = new Map<string, number>()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    monthlyMap.set(`${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`, 0)
  }
  for (const p of last6MonthsPaymentsData.data || []) {
    const d = new Date((p as { created_at: string }).created_at)
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`
    if (monthlyMap.has(key)) {
      monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + Number((p as { amount: number }).amount || 0))
    }
  }
  const monthlyIncome = Array.from(monthlyMap.entries()).map(([key, ingresos]) => {
    const [year, month] = key.split('-').map(Number)
    // En español, las abreviaturas de siempre. En otros idiomas, las del propio
    // idioma (Intl): por el catálogo no se puede, porque "Mar" ya es martes ahí.
    const mes = idioma.startsWith('es')
      ? `${MONTH_NAMES[month]} ${year}`
      : formatDate(new Date(year, month, 15, 12).toISOString(), { day: undefined, month: 'short', year: 'numeric' })
    return { mes, ingresos }
  })

  const paidPatients = activePatients - freePatients
  const patientDist = [
    { name: t('Con cuota'), value: paidPatients },
    { name: t('Tarifa libre'), value: freePatients },
  ].filter((d) => d.value > 0)

  return (
    <div>
      <PageHeader
        title={t('Reportes')}
        description={t('Indicadores agregados (sin datos personales).')}
      />

      <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-3">{t('Mes en curso')}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8 stagger-list">
        <KPICard label={t('Ingresos')} value={formatMxn(monthIncome)} variant="success" />
        <KPICard label={t('{Sesiones} atendidas')} value={monthSessions} variant="info" />
        <KPICard label={t('{Personas} en atención')} value={activePatients} />
      </div>

      <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-3">{t('Trimestre')}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8 stagger-list">
        <KPICard label={t('Ingresos')} value={formatMxn(quarterIncome)} variant="success" />
        <KPICard label={t('{Sesiones} atendidas')} value={quarterSessions} variant="info" />
        <KPICard label={t('Cuotas gratuitas')} value={freePatients} variant="warning" />
      </div>

      <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-3">{t('Año')}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8 stagger-list">
        <KPICard label={t('Ingresos')} value={formatMxn(yearIncome)} variant="success" />
        <KPICard label={t('{Sesiones} atendidas')} value={yearSessions} variant="info" />
      </div>

      <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-4 mt-2">{t('Visualizaciones')}</p>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>{t('{Sesiones} atendidas por {profesional} (año)')}</CardTitle>
          </CardHeader>
          <CardContent>
            <SessionsByTherapistChart data={sessionsByTherapist} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('Distribución de {personas}')}</CardTitle>
          </CardHeader>
          <CardContent>
            <PatientDistributionChart data={patientDist} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 xl:col-span-3">
          <CardHeader>
            <CardTitle>{t('Ingresos últimos 6 meses')}</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlyIncomeChart data={monthlyIncome} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
