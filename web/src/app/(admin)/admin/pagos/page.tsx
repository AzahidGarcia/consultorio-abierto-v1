import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import { PaymentsClient } from './payments-client'
import { weekLabel } from '@/lib/utils'
import { getT } from '@/lib/idiomas/servidor'
import type { Idiomas } from '@/lib/idiomas/catalogos'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Pagos') }
}
export const dynamic = 'force-dynamic'

type Period = 'week' | 'biweekly' | 'month' | 'quarter' | 'semester' | 'year'

function getPeriodRange(period: Period, now: Date, { t, locale }: Idiomas): { from: Date; to: Date; label: string } {
  const y = now.getFullYear()
  const m = now.getMonth()

  switch (period) {
    case 'biweekly': {
      const day = now.getDate()
      const from = new Date(y, m, day <= 15 ? 1 : 16)
      const to = day <= 15
        ? new Date(y, m, 16)
        : new Date(y, m + 1, 1)
      return { from, to, label: t('Quincena {fecha}', { fecha: from.toLocaleDateString(locale, { month: 'short', day: 'numeric' }) }) }
    }
    case 'month':
      return { from: new Date(y, m, 1), to: new Date(y, m + 1, 1), label: now.toLocaleDateString(locale, { month: 'long', year: 'numeric' }) }
    case 'quarter': {
      const q = Math.floor(m / 3)
      return { from: new Date(y, q * 3, 1), to: new Date(y, q * 3 + 3, 1), label: t('T{trimestre} {anio}', { trimestre: q + 1, anio: y }) }
    }
    case 'semester': {
      const half = m < 6 ? 0 : 1
      return { from: new Date(y, half * 6, 1), to: new Date(y, half * 6 + 6, 1), label: half === 0 ? t('1er semestre {anio}', { anio: y }) : t('2do semestre {anio}', { anio: y }) }
    }
    case 'year':
      return { from: new Date(y, 0, 1), to: new Date(y + 1, 0, 1), label: String(y) }
    default: // week
      return { from: new Date(0), to: new Date(0), label: '' }
  }
}

export default async function PagosPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string; period?: string; therapist_id?: string }>
}) {
  const idiomas = await getT()
  const { t } = idiomas
  await requireRole(['superadmin'])
  const sp = await searchParams
  const period = (sp?.period as Period) || 'week'
  const therapistId = sp?.therapist_id || ''
  const now = new Date()

  const supabase = await createServerClient()

  let paymentsQuery = supabase
    .from('payments')
    .select('*, patient:patients(id, preferred_name, full_name), therapist:therapists(id, full_name, preferred_name), session:sessions(id, scheduled_at)')
    .order('created_at', { ascending: false })

  let currentLabel = ''
  let wk = ''

  if (period === 'week') {
    wk = sp?.week || weekLabel()
    paymentsQuery = paymentsQuery.eq('week_label', wk)
    currentLabel = t('Semana {semana}', { semana: wk })
  } else {
    const { from, to, label } = getPeriodRange(period, now, idiomas)
    paymentsQuery = paymentsQuery
      .gte('created_at', from.toISOString())
      .lt('created_at', to.toISOString())
    currentLabel = label
  }

  if (therapistId) {
    paymentsQuery = paymentsQuery.eq('therapist_id', therapistId)
  }

  const [paymentsRes, therapistsRes, patientsRes, sessionsRes] = await Promise.all([
    paymentsQuery,
    supabase.from('therapists').select('id, full_name, preferred_name').order('preferred_name'),
    supabase.from('patients').select('id, preferred_name, full_name, therapist_id').order('preferred_name'),
    supabase
      .from('sessions')
      .select('id, patient_id, scheduled_at')
      .in('status', ['scheduled', 'confirmed'])
      .order('scheduled_at', { ascending: true }),
  ])

  return (
    <div>
      <PageHeader
        title={t('Pagos')}
        description={t('Registro y verificación de pagos por período.')}
      />
      <PaymentsClient
        initialPayments={paymentsRes.data || []}
        therapists={therapistsRes.data || []}
        patients={patientsRes.data || []}
        sessions={sessionsRes.data || []}
        currentWeek={wk || currentLabel}
        currentPeriod={period}
        currentTherapistId={therapistId}
      />
    </div>
  )
}
