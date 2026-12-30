import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { PageHeader } from '@/components/layout/header'
import type { PaymentReminder, SessionReminder } from './reminders-client'
import { RemindersClient } from './reminders-client'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Recordatorios') }
}
export const dynamic = 'force-dynamic'

function getWeekBounds(now: Date): { startOfWeek: Date; endOfWeek: Date } {
  // Monday 00:00:00 UTC of the current week
  const day = now.getUTCDay() // 0 = Sunday, 1 = Monday, …
  const diffToMonday = day === 0 ? -6 : 1 - day
  const startOfWeek = new Date(now)
  startOfWeek.setUTCHours(0, 0, 0, 0)
  startOfWeek.setUTCDate(now.getUTCDate() + diffToMonday)

  // Saturday 00:00:00 UTC (exclusive upper bound = start of Saturday)
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setUTCDate(startOfWeek.getUTCDate() + 5)

  return { startOfWeek, endOfWeek }
}

export default async function RecordatoriosPage() {
  const { t } = await getT()
  await requireRole(['superadmin'])

  const supabase = await createServerClient()
  const now = new Date()
  const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000)
  const { startOfWeek, endOfWeek } = getWeekBounds(now)

  const [paymentRes, sessionRes] = await Promise.all([
    supabase
      .from('sessions')
      .select(
        'id, scheduled_at, status, patient:patients(id, preferred_name, full_name, phone, session_fee)',
      )
      .gte('scheduled_at', startOfWeek.toISOString())
      .lt('scheduled_at', endOfWeek.toISOString())
      .in('status', ['scheduled', 'confirmed'])
      .order('scheduled_at', { ascending: true }),
    supabase
      .from('sessions')
      .select(
        'id, scheduled_at, status, patient:patients(id, preferred_name, full_name, phone)',
      )
      .gte('scheduled_at', now.toISOString())
      .lt('scheduled_at', in48h.toISOString())
      .in('status', ['scheduled', 'confirmed'])
      .order('scheduled_at', { ascending: true }),
  ])

  return (
    <div>
      <PageHeader
        title={t('Recordatorios')}
        description={t('Los recordatorios se envían automáticamente por el bot. Lunes 9:00 AM → pagos · Cada hora → {sesiones} en 48h')}
      />
      <RemindersClient
        paymentReminders={(paymentRes.data || []) as unknown as PaymentReminder[]}
        sessionReminders={(sessionRes.data || []) as unknown as SessionReminder[]}
      />
    </div>
  )
}
