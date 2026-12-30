import { ERROR } from '@/lib/labels'
import type { Metadata } from 'next'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth'
import { getSystemConfig } from '@/lib/system-config'
import { PageHeader } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { startOfDayCDMX, startOfWeekCDMX } from '@/lib/utils'
import { ConfirmarClient } from './confirmar-client'
import { getT } from '@/lib/idiomas/servidor'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t('Confirmar {sesiones}') }
}
export const dynamic = 'force-dynamic'

export default async function ConfirmarPage() {
  const { t } = await getT()
  const profile = await requireRole(['admin'])
  if (!profile.therapist_id) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-brand-muted">
          {t(ERROR.profileNotLinked)}
        </CardContent>
      </Card>
    )
  }

  const [supabase, config] = await Promise.all([createServerClient(), getSystemConfig()])
  const noteMin = config.note_min_chars
  const todayStart = startOfDayCDMX()
  const todayEnd = new Date(todayStart.getTime() + 86400_000)
  const tomorrowEnd = new Date(todayEnd.getTime() + 86400_000)
  const cycleStart = startOfWeekCDMX()

  const [todayRes, pendingNotesRes, tomorrowRes] = await Promise.all([
    // Today's sessions
    supabase
      .from('sessions')
      .select('id, scheduled_at, status, duration_minutes, session_notes, late_cancel_charged, patient:patients(id, preferred_name, is_free_tier, session_fee)')
      .eq('therapist_id', profile.therapist_id)
      .gte('scheduled_at', todayStart.toISOString())
      .lt('scheduled_at', todayEnd.toISOString())
      .order('scheduled_at', { ascending: true }),

    // Sessions in this cycle already marked attended/no_show but missing notes ≥100 chars
    supabase
      .from('sessions')
      .select('id, scheduled_at, status, duration_minutes, session_notes, late_cancel_charged, patient:patients(id, preferred_name, is_free_tier, session_fee)')
      .eq('therapist_id', profile.therapist_id)
      .in('status', ['attended', 'no_show'])
      .gte('scheduled_at', cycleStart.toISOString())
      .lt('scheduled_at', todayEnd.toISOString())
      .or('session_notes.is.null,session_notes.like.%')
      .order('scheduled_at', { ascending: true }),

    // Tomorrow's scheduled/confirmed sessions — shown as a preview reminder
    supabase
      .from('sessions')
      .select('id, scheduled_at, status, duration_minutes, session_notes, late_cancel_charged, patient:patients(id, preferred_name, is_free_tier, session_fee)')
      .eq('therapist_id', profile.therapist_id)
      .in('status', ['scheduled', 'confirmed'])
      .gte('scheduled_at', todayEnd.toISOString())
      .lt('scheduled_at', tomorrowEnd.toISOString())
      .order('scheduled_at', { ascending: true }),
  ])

  type SessionRow = {
    id: string; scheduled_at: string; status: string; duration_minutes: number
    session_notes: string | null; late_cancel_charged: boolean
    patient: { id: string; preferred_name?: string; is_free_tier?: boolean; session_fee?: number } | null
  }

  const todaySessions = (todayRes.data || []) as unknown as SessionRow[]
  const pendingNotesCandidates = (pendingNotesRes.data || []) as unknown as SessionRow[]
  const pendingSessions = pendingNotesCandidates.filter(
    (s) => !s.session_notes || s.session_notes.trim().length < noteMin,
  )
  const tomorrowSessions = (tomorrowRes.data || []) as unknown as SessionRow[]

  return (
    <div>
      <PageHeader
        title={t('Confirmar hoy')}
        description={t('Marca asistencia, registra {notas} y pagos en efectivo.')}
      />
      <ConfirmarClient
        sessions={todaySessions}
        pendingSessions={pendingSessions}
        tomorrowSessions={tomorrowSessions}
        noteMin={noteMin}
      />
    </div>
  )
}
