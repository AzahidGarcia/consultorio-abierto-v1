'use client'

import { NICHO } from '@/config/nichos'
import { SELECT, mayuscula } from '@/lib/labels'
import * as React from 'react'
import { Loader2, Save } from 'lucide-react'
import {
  Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerBody,
} from '@/components/ui/drawer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { SessionStatusBadge, PatientStatusBadge } from '@/components/shared/status-badge'
import { HelpTooltip, SESSION_STATUS_HELP, PATIENT_STATUS_HELP } from '@/components/ui/tooltip'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'

type TabKey = 'info' | 'notas' | 'sesiones'

interface PatientSummary {
  id: string
  full_name: string
  preferred_name: string
  status: string
  session_fee: number
  is_free_tier: boolean
}

interface PatientDetail {
  id: string
  full_name: string
  preferred_name: string
  age_range: string | null
  phone: string
  email: string | null
  emergency_contact_name: string
  emergency_contact_phone: string
  reason_for_consultation: string | null
  status: string
  session_fee: number
  is_free_tier: boolean
  onboarding_completed: boolean
  coordinator_notes: string | null
  therapist_notes: string | null
  created_at: string
}

interface Session {
  id: string
  scheduled_at: string
  status: string
  duration_minutes: number
}

interface Props {
  patient: PatientSummary | null
  onClose: () => void
}

export function TherapistPatientDrawer({ patient, onClose }: Props) {
  const { t, formatMxn, formatDateTime } = useT()
  const [tab, setTab] = React.useState<TabKey>('info')
  const [detail, setDetail] = React.useState<PatientDetail | null>(null)
  const [sessions, setSessions] = React.useState<Session[]>([])
  const [loading, setLoading] = React.useState(false)
  const [notes, setNotes] = React.useState('')
  const [savingNotes, setSavingNotes] = React.useState(false)
  const [notesDirty, setNotesDirty] = React.useState(false)

  React.useEffect(() => {
    if (!patient) { setDetail(null); setSessions([]); return }
    setTab('info')
    setLoading(true)
    setNotesDirty(false)
    fetch(`/api/patients/${patient.id}`)
      .then((r) => r.json())
      .then((json) => {
        setDetail(json.patient || null)
        setSessions(json.sessions || [])
        setNotes(json.patient?.therapist_notes || '')
      })
      .catch(() => toast.error(t('No se pudo cargar: {expediente}.')))
      .finally(() => setLoading(false))
  }, [patient])

  const saveNotes = async () => {
    if (!patient) return
    setSavingNotes(true)
    try {
      const res = await fetch(`/api/patients/${patient.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ therapist_notes: notes }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudieron guardar las notas.'))
        return
      }
      toast.success(t('Notas guardadas.'))
      setNotesDirty(false)
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setSavingNotes(false)
    }
  }

  const TABS: { key: TabKey; label: string }[] = [
    { key: 'info', label: t('Información') },
    { key: 'notas', label: t('{Notas}') },
    { key: 'sesiones', label: t('{Sesiones} ({n})', { n: sessions.length }) },
  ]

  return (
    <Drawer open={!!patient} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>
            {patient?.preferred_name || patient?.full_name || t('{Persona}')}
          </DrawerTitle>
          <div className="flex items-center gap-2 mt-1">
            {patient && <PatientStatusBadge status={patient.status} />}
            <HelpTooltip title={t('Estados de {persona}')} items={PATIENT_STATUS_HELP} side="right" />
          </div>
        </DrawerHeader>

        {/* Tabs */}
        <div className="flex gap-1 px-5 border-b border-brand-border">
          {TABS.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={
                'px-3 py-2.5 text-sm border-b-2 transition-colors ' +
                (tab === item.key
                  ? 'border-brand-teal text-brand-teal'
                  : 'border-transparent text-brand-muted hover:text-brand-text')
              }
            >
              {item.label}
            </button>
          ))}
        </div>

        <DrawerBody>
          {loading && (
            <div className="flex items-center justify-center py-12 text-brand-muted">
              <Loader2 size={20} className="animate-spin mr-2" />
              {t('Cargando…')}
            </div>
          )}

          {!loading && tab === 'info' && detail && (
            <div className="flex flex-col gap-4">
              <section>
                <p className="text-xs uppercase tracking-wide text-brand-muted mb-2 font-medium">{t('Datos personales')}</p>
                <Row label={t('Nombre legal')} value={detail.full_name} />
                <Row label={t('¿Cómo le llaman?')} value={detail.preferred_name} />
                <Row label={t('Edad')} value={detail.age_range || '—'} />
                <Row label={t('Teléfono')} value={detail.phone} />
                <Row label={t('Email')} value={detail.email || '—'} />
              </section>
              <div className="border-t border-brand-border" />
              <section>
                <p className="text-xs uppercase tracking-wide text-brand-muted mb-2 font-medium">{t('Contacto de emergencia')}</p>
                <Row label={t('Nombre')} value={detail.emergency_contact_name} />
                <Row label={t('Teléfono')} value={detail.emergency_contact_phone} />
              </section>
              <div className="border-t border-brand-border" />
              <section>
                <p className="text-xs uppercase tracking-wide text-brand-muted mb-2 font-medium">{mayuscula(NICHO.terminos.proceso)}</p>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-brand-muted">{t('Estado')}</span>
                  <PatientStatusBadge status={detail.status} />
                </div>
                <Row
                  label={t('Tarifa')}
                  value={detail.is_free_tier ? SELECT.freeRoom : formatMxn(detail.session_fee)}
                />
                <Row
                  label={t('Onboarding')}
                  value={detail.onboarding_completed ? t('Completado') : t('Pendiente')}
                />
                <Row label={t('Fecha de inicio')} value={formatDateTime(detail.created_at)} />
              </section>
              {detail.reason_for_consultation && (
                <>
                  <div className="border-t border-brand-border" />
                  <section>
                    <p className="text-xs uppercase tracking-wide text-brand-muted mb-2 font-medium">{t('Motivo de consulta')}</p>
                    <p className="text-sm text-brand-text leading-relaxed">{detail.reason_for_consultation}</p>
                  </section>
                </>
              )}
            </div>
          )}

          {!loading && tab === 'notas' && (
            <div className="flex flex-col gap-3 h-full">
              <div className="flex items-start gap-2">
                <p className="text-xs text-brand-muted flex-1">
                  {t('Estas notas son exclusivas del {expediente}. No son visibles para {persona} ni para coordinación.')}
                </p>
              </div>
              <Textarea
                label={t('{Notas}')}
                value={notes}
                onChange={(e) => { setNotes(e.target.value); setNotesDirty(true) }}
                rows={12}
                placeholder={t('Anota aquí tus observaciones, avance del {proceso}, temas tratados en {sesion}, etc.')}
              />
              <Button
                onClick={saveNotes}
                disabled={savingNotes || !notesDirty}
                leftIcon={savingNotes ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              >
                {savingNotes ? t('Guardando…') : t('Guardar notas')}
              </Button>
            </div>
          )}

          {!loading && tab === 'sesiones' && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 mb-1">
                <p className="text-xs text-brand-muted">{t('Historial de {sesiones}')}</p>
                <HelpTooltip title={t('Estados de {sesion}')} items={SESSION_STATUS_HELP} side="right" />
              </div>
              {sessions.length === 0 ? (
                <p className="text-sm text-brand-muted text-center py-8">{t('Sin {sesiones} registradas.')}</p>
              ) : (
                sessions.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-brand-border last:border-0">
                    <div>
                      <p className="text-sm text-brand-text">{formatDateTime(s.scheduled_at)}</p>
                      <p className="text-xs text-brand-muted">{t('{duration_minutes} min', { duration_minutes: s.duration_minutes })}</p>
                    </div>
                    <SessionStatusBadge status={s.status} />
                  </div>
                ))
              )}
            </div>
          )}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <span className="text-xs text-brand-muted shrink-0">{label}</span>
      <span className="text-sm text-brand-text text-right">{value}</span>
    </div>
  )
}
