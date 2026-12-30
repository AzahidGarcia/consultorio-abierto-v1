'use client'

import { LISTA_NOTAS_AUTOMATICAS, NOTAS_AUTOMATICAS, FORM_LABEL, SELECT } from '@/lib/labels'
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import {
  ApprovalStatusBadge,
  ApprovalTypeBadge,
} from '@/components/shared/status-badge'
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalBody,
  ModalFooter,
} from '@/components/ui/modal'
import { HelpTooltip, APPROVAL_STATUS_HELP, APPROVAL_TYPE_HELP } from '@/components/ui/tooltip'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'
import { marca, type Texto, traducirSiEsDeFabrica } from '@/lib/idiomas/nucleo'
import { Trans } from '@/lib/idiomas/trans'
import type { Idiomas } from '@/lib/idiomas/catalogos'

interface Approval {
  id: string
  type: string
  status: string
  created_at: string
  expires_at: string
  payload_before: Record<string, unknown> | null
  payload_requested: Record<string, unknown>
  requester_notes: string | null
  reviewer_notes: string | null
  reviewed_at: string | null
  patient: { id: string; preferred_name?: string; full_name?: string } | null
  requester: { full_name?: string; role?: string } | null
}

interface IntakeSubmission {
  id: string
  full_name: string
  preferred_name: string | null
  age_range: string | null
  phone: string
  email: string | null
  emergency_contact_name: string
  emergency_contact_phone: string
  reason_for_consultation: string | null
  preferred_days: string[] | null
  additional_info: string | null
  status: string
  created_at: string
  reviewer_notes: string | null
  reviewed_at: string | null
  preferred_therapist: { id: string; preferred_name: string | null; full_name: string } | null
}

interface Therapist { id: string; preferred_name: string | null; full_name: string }

interface Props {
  initialPending: Approval[]
  initialHistory: Approval[]
  intakeSubmissions: IntakeSubmission[]
  therapists: Therapist[]
}

export function ApprovalsBoard({ initialPending, initialHistory, intakeSubmissions, therapists }: Props) {
  const { t } = useT()
  const [tab, setTab] = React.useState<'pending' | 'intake' | 'history' | 'preauth'>('pending')
  const [pending] = React.useState(initialPending)
  const [history] = React.useState(initialHistory)
  const [intakeItems, setIntakeItems] = React.useState(intakeSubmissions)
  const [target, setTarget] = React.useState<{
    approval: Approval
    decision: 'approve' | 'reject' | 'cancel'
  } | null>(null)
  const [intakeTarget, setIntakeTarget] = React.useState<{
    item: IntakeSubmission
    decision: 'approve' | 'reject'
  } | null>(null)

  const pendingIntake = intakeItems.filter((i) => i.status === 'pending')
  const historyIntake = intakeItems.filter((i) => i.status !== 'pending')

  const list = tab === 'pending' ? pending : history

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b border-brand-border">
        <div className="flex gap-1 flex-1 min-w-0 overflow-x-auto">
          <TabButton active={tab === 'pending'} onClick={() => setTab('pending')}>
            {t('Pendientes ({n})', { n: pending.length })}
          </TabButton>
          <TabButton active={tab === 'intake'} onClick={() => setTab('intake')}>
            {t('Ingresos ({n})', { n: pendingIntake.length })}
          </TabButton>
          <TabButton active={tab === 'history'} onClick={() => setTab('history')}>
            {t('Historial')}
          </TabButton>
          <TabButton active={tab === 'preauth'} onClick={() => setTab('preauth')}>
            {t('Pre-autorizar')}
          </TabButton>
        </div>
        <div className="flex items-center gap-1 pb-1">
          <HelpTooltip title={t('Estados de solicitud')} items={APPROVAL_STATUS_HELP} side="top" />
          <HelpTooltip title={t('Tipos de solicitud')} items={APPROVAL_TYPE_HELP} side="top" />
        </div>
      </div>

      {(tab === 'pending' || tab === 'history') && (
        list.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-brand-muted">
              {tab === 'pending'
                ? t('No hay aprobaciones pendientes.')
                : t('Aún no hay historial.')}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 stagger-list">
            {list.map((a) => (
              <ApprovalCard
                key={a.id}
                approval={a}
                onAction={(decision) => setTarget({ approval: a, decision })}
              />
            ))}
          </div>
        )
      )}

      {tab === 'intake' && (
        <div className="flex flex-col gap-4">
          {pendingIntake.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-brand-muted">
                {t('No hay solicitudes de ingreso pendientes.')}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 stagger-list">
              {pendingIntake.map((item) => (
                <IntakeCard
                  key={item.id}
                  item={item}
                  onAction={(decision) => setIntakeTarget({ item, decision })}
                />
              ))}
            </div>
          )}
          {historyIntake.length > 0 && (
            <>
              <p className="text-sm font-medium text-brand-muted mt-2">{t('Historial de ingresos')}</p>
              <div className="grid gap-3 stagger-list">
                {historyIntake.map((item) => (
                  <IntakeCard key={item.id} item={item} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'preauth' && (
        <PreauthForm therapists={therapists} />
      )}

      <ReviewModal
        target={target}
        onClose={() => setTarget(null)}
      />

      <IntakeReviewModal
        target={intakeTarget}
        therapists={therapists}
        onClose={() => setIntakeTarget(null)}
        onResolved={(id, status, notes) => {
          setIntakeItems((prev) =>
            prev.map((i) =>
              i.id === id
                ? { ...i, status, reviewer_notes: notes, reviewed_at: new Date().toISOString() }
                : i,
            ),
          )
        }}
      />
    </div>
  )
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={
        'px-4 py-2.5 text-sm border-b-2 transition-colors whitespace-nowrap shrink-0 ' +
        (active
          ? 'border-brand-teal text-brand-teal'
          : 'border-transparent text-brand-muted hover:text-brand-text')
      }
    >
      {children}
    </button>
  )
}

function ApprovalCard({
  approval,
  onAction,
}: {
  approval: Approval
  onAction?: (d: 'approve' | 'reject' | 'cancel') => void
}) {
  const { t, formatDateTime, relativeTime } = useT()
  const expiresIn = countdown(approval.expires_at, t)
  // For new_patient requests, no patient row exists yet — extract name from payload
  const newPatientPayload = approval.type === 'new_patient'
    ? (approval.payload_requested as { preferred_name?: string; full_name?: string })
    : null
  const patientName =
    approval.patient?.preferred_name || approval.patient?.full_name ||
    newPatientPayload?.preferred_name || newPatientPayload?.full_name || '—'
  const requester = approval.requester?.full_name || t('Sistema')

  return (
    <Card className="card-lift border border-brand-border">
      <CardContent className="p-5">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <ApprovalTypeBadge type={approval.type} />
          <ApprovalStatusBadge status={approval.status} />
          <span className="text-xs text-brand-muted ml-auto">
            <span suppressHydrationWarning>{relativeTime(approval.created_at)}</span>
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <p className="text-xs text-brand-muted">{t('{Persona}')}</p>
            <p className="text-sm font-medium">{patientName}</p>
          </div>
          <div>
            <p className="text-xs text-brand-muted">{t('Solicitante')}</p>
            <p className="text-sm font-medium">
              {requester}
              {approval.requester?.role && (
                <span className="text-brand-muted"> · {approval.requester.role}</span>
              )}
            </p>
          </div>
        </div>
        {approval.requester_notes && (
          <div className="mt-3 rounded-lg bg-brand-surface-2 p-3 text-sm">
            <p className="text-xs uppercase tracking-wide text-brand-muted mb-1">{t('Motivo')}</p>
            <p>{approval.requester_notes}</p>
          </div>
        )}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <DiffBlock title={t('Antes')} data={approval.payload_before} />
          <DiffBlock title={t('Solicitado')} data={approval.payload_requested} highlight />
        </div>
        {approval.reviewer_notes && (
          <div className="mt-3 rounded-lg border border-brand-border bg-brand-bg p-3 text-sm">
            <p className="text-xs uppercase tracking-wide text-brand-muted mb-1">{t('Respuesta')}</p>
            <p>{traducirSiEsDeFabrica(t, approval.reviewer_notes, LISTA_NOTAS_AUTOMATICAS)}</p>
            {approval.reviewed_at && (
              <p className="text-xs text-brand-muted mt-1">
                {formatDateTime(approval.reviewed_at)}
              </p>
            )}
          </div>
        )}
        {approval.status === 'pending' && onAction && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-brand-muted">
              <Trans texto={t('Expira en <1>{tiempo}</1>', { tiempo: expiresIn })} partes={[<span className="text-brand-yellow font-medium" />]} />
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => onAction('cancel')}>
                {t('Cancelar solicitud')}
              </Button>
              <Button variant="danger" onClick={() => onAction('reject')}>
                {t('Rechazar')}
              </Button>
              <Button variant="success" onClick={() => onAction('approve')}>
                {t('Aprobar')}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function IntakeCard({
  item,
  onAction,
}: {
  item: IntakeSubmission
  onAction?: (d: 'approve' | 'reject') => void
}) {
  const { t, formatDateTime, relativeTime } = useT()
  const statusColor =
    item.status === 'approved'
      ? 'bg-brand-teal/10 text-brand-teal'
      : item.status === 'rejected'
      ? 'bg-brand-red/10 text-brand-red'
      : 'bg-brand-yellow/10 text-brand-yellow'
  const statusLabel =
    item.status === 'approved' ? t('Aprobado') : item.status === 'rejected' ? t('Rechazado') : t('Pendiente')

  return (
    <Card className="card-lift border border-brand-border">
      <CardContent className="p-5">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColor}`}>
            {t('Nuevo ingreso')}
          </span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColor}`}>
            {statusLabel}
          </span>
          <span className="text-xs text-brand-muted ml-auto"><span suppressHydrationWarning>{relativeTime(item.created_at)}</span></span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-brand-muted">{t('Nombre')}</p>
            <p className="text-sm font-medium">{item.preferred_name || item.full_name}</p>
            {item.preferred_name && (
              <p className="text-xs text-brand-muted">{item.full_name}</p>
            )}
          </div>
          <div>
            <p className="text-xs text-brand-muted">{t('Teléfono')}</p>
            <p className="text-sm">{item.phone}</p>
          </div>
          {item.email && (
            <div>
              <p className="text-xs text-brand-muted">{t('Email')}</p>
              <p className="text-sm">{item.email}</p>
            </div>
          )}
          {item.age_range && (
            <div>
              <p className="text-xs text-brand-muted">{t('Edad')}</p>
              <p className="text-sm">{item.age_range}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-brand-muted">{t('Contacto de emergencia')}</p>
            <p className="text-sm">{item.emergency_contact_name} · {item.emergency_contact_phone}</p>
          </div>
          {item.preferred_therapist && (
            <div>
              <p className="text-xs text-brand-muted">{t('Preferencia de {profesional}')}</p>
              <p className="text-sm">
                {item.preferred_therapist.preferred_name || item.preferred_therapist.full_name}
              </p>
            </div>
          )}
        </div>

        {item.preferred_days && item.preferred_days.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-brand-muted mb-1">{t('Días disponibles')}</p>
            <div className="flex flex-wrap gap-1">
              {item.preferred_days.map((d) => (
                <span key={d} className="px-2 py-0.5 rounded-md bg-brand-surface-2 text-xs text-brand-text">
                  {d}
                </span>
              ))}
            </div>
          </div>
        )}

        {item.reason_for_consultation && (
          <div className="mt-3 rounded-lg bg-brand-surface-2 p-3 text-sm">
            <p className="text-xs uppercase tracking-wide text-brand-muted mb-1">{t('Motivo de consulta')}</p>
            <p>{item.reason_for_consultation}</p>
          </div>
        )}

        {item.additional_info && (
          <div className="mt-2 rounded-lg bg-brand-surface-2 p-3 text-sm">
            <p className="text-xs uppercase tracking-wide text-brand-muted mb-1">{t('Información adicional')}</p>
            <p>{item.additional_info}</p>
          </div>
        )}

        {item.reviewer_notes && (
          <div className="mt-3 rounded-lg border border-brand-border bg-brand-bg p-3 text-sm">
            <p className="text-xs uppercase tracking-wide text-brand-muted mb-1">{t('Notas de revisión')}</p>
            <p>{traducirSiEsDeFabrica(t, item.reviewer_notes, LISTA_NOTAS_AUTOMATICAS)}</p>
            {item.reviewed_at && (
              <p className="text-xs text-brand-muted mt-1">{formatDateTime(item.reviewed_at)}</p>
            )}
          </div>
        )}

        {item.status === 'pending' && onAction && (
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="danger" size="sm" onClick={() => onAction('reject')}>
              {t('Rechazar')}
            </Button>
            <Button variant="success" size="sm" onClick={() => onAction('approve')}>
              {t('Aprobar e ingresar {persona}')}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function DiffBlock({
  title,
  data,
  highlight,
}: {
  title: string
  data: Record<string, unknown> | null
  highlight?: boolean
}) {
  const { t } = useT()
  return (
    <div
      className={
        'rounded-lg border p-3 text-xs ' +
        (highlight
          ? 'border-brand-teal/40 bg-brand-teal/5'
          : 'border-brand-border bg-brand-bg')
      }
    >
      <p className="uppercase tracking-wide text-brand-muted mb-2">{title}</p>
      {data && Object.keys(data).length > 0 ? (
        <ul className="space-y-1">
          {Object.entries(data).filter(([k]) => !HIDDEN_FIELDS.has(k)).map(([k, v]) => (
            <li key={k} className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-brand-muted truncate">{FIELD_LABEL[k] ? t(FIELD_LABEL[k]) : k}</span>
              <span className="text-brand-text break-words">{formatValue(v, t)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-brand-muted">—</p>
      )}
    </div>
  )
}

const FIELD_LABEL: Record<string, Texto> = {
  full_name: marca('Nombre legal'),
  preferred_name: marca('Nombre preferido'),
  phone: marca('Teléfono'),
  email: marca('Email'),
  age_range: marca('Edad'),
  emergency_contact_name: marca('Emergencia (nombre)'),
  emergency_contact_phone: marca('Emergencia (tel)'),
  reason_for_consultation: FORM_LABEL.consultationReason,
  session_fee: marca('Cuota (MXN)'),
  coordinator_notes: marca('Notas coordinación'),
  therapist_id: marca('{Profesional}'),
  new_therapist_id: marca('{Profesional} (nuevo registro)'),
  session_frequency: marca('Frecuencia'),
  frequency_notes: marca('Notas frecuencia'),
  onboarding_completed: marca('Onboarding'),
  status: marca('Estado'),
  old_therapist_name: marca('{Profesional} anterior'),
  new_therapist_name: marca('{Profesional} (nuevo registro)'),
}

const HIDDEN_FIELDS = new Set(['therapist_id', 'new_therapist_id', 'patient_id'])

function formatValue(v: unknown, t: Idiomas['t']): string {
  if (v === null || v === undefined) return '—'
  if (typeof v === 'boolean') return v ? t('Sí') : t('No')
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function countdown(iso: string, t: Idiomas['t']): string {
  try {
    const diff = new Date(iso).getTime() - Date.now()
    if (diff <= 0) return t('expirada')
    const hours = Math.floor(diff / 3600000)
    const minutes = Math.floor((diff % 3600000) / 60000)
    if (hours >= 24) {
      const days = Math.floor(hours / 24)
      return `${days}d ${hours % 24}h`
    }
    return `${hours}h ${minutes}m`
  } catch {
    return '—'
  }
}

function PreauthForm({ therapists }: { therapists: Therapist[] }) {
  const { t } = useT()
  const [phone, setPhone] = React.useState('')
  const [therapistId, setTherapistId] = React.useState('')
  const [sessionFee, setSessionFee] = React.useState('')
  const [loading, setLoading] = React.useState(false)

  const therapistOptions = [
    { value: '', label: t(SELECT.selectTherapist) },
    ...therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name })),
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone.trim()) {
      toast.error(t('Ingresa un número de teléfono.'))
      return
    }
    if (!therapistId) {
      toast.error(t('Selecciona {profesional}.'))
      return
    }
    if (sessionFee === '' || Number(sessionFee) < 0) {
      toast.error(t('Ingresa una cuota válida (mínimo 0).'))
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/bot-preauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phone.trim(),
          therapist_id: therapistId,
          session_fee: Number(sessionFee),
        }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo registrar la pre-autorización.'))
        return
      }
      toast.success(t('{Persona} con preautorización para WhatsApp.'))
      setPhone('')
      setTherapistId('')
      setSessionFee('')
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardContent className="p-6">
        <p className="text-sm text-brand-muted mb-5">
          {t('Registra el número de WhatsApp de {persona} para que el bot inicie el flujo de onboarding cuando escriba por primera vez.')}
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md">
          <Input
            label={t('Teléfono (formato internacional)')}
            placeholder="5215512345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          <SelectField
            label={`${FORM_LABEL.therapistAssigned} *`}
            value={therapistId}
            onValueChange={setTherapistId}
            options={therapistOptions}
          />
          <Input
            label={`${FORM_LABEL.sessionFee} *`}
            type="number"
            min="0"
            placeholder={t('0 para tarifa libre')}
            value={sessionFee}
            onChange={(e) => setSessionFee(e.target.value)}
            required
          />
          <div className="flex justify-end">
            <Button type="submit" loading={loading}>
              {t('Pre-autorizar para WhatsApp')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

const DAY_NAMES = [marca('Domingo'), marca('Lunes'), marca('Martes'), marca('Miércoles'), marca('Jueves'), marca('Viernes'), marca('Sábado')]

interface ExistingSeriesConflict {
  id: string; day_of_week: number; time_of_day: string; interval_weeks: number; future_sessions: number; therapist_name: string
}

interface RecurrencePreview {
  would_create: string[]
  would_skip_room: string[]
  would_skip_therapist: string[]
  total_instances: number
}

interface TherapistChangePreview {
  patient: { id: string; preferred_name: string; full_name: string }
  old_therapist: { id: string; full_name: string }
  new_therapist: { id: string; full_name: string }
  individual_sessions: { count: number; conflicts: number }
  series: { id: string; day_label: string; future_count: number; transfer_conflicts: number } | null
  pending: { payment_requests: number; others: number; other_types: string[] }
}

function ReviewModal({
  target,
  onClose,
}: {
  target: { approval: Approval; decision: 'approve' | 'reject' | 'cancel' } | null
  onClose: () => void
}) {
  const { t, tn, formatTimeOfDayMx } = useT()
  const [notes, setNotes] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [preview, setPreview] = React.useState<RecurrencePreview | null>(null)
  const [tcPreview, setTcPreview] = React.useState<TherapistChangePreview | null>(null)
  const [recurrenceAction, setRecurrenceAction] = React.useState<'transfer' | 'cancel'>('transfer')
  const [loadingPreview, setLoadingPreview] = React.useState(false)
  const [previewError, setPreviewError] = React.useState<string | null>(null)
  const [existingSeriesConflict, setExistingSeriesConflict] = React.useState<ExistingSeriesConflict | null>(null)
  const [replaceExistingSeries, setReplaceExistingSeries] = React.useState(false)
  const router = useRouter()

  React.useEffect(() => {
    if (!target) return
    setNotes('')
    setPreview(null)
    setTcPreview(null)
    setPreviewError(null)
    setRecurrenceAction('transfer')
    setExistingSeriesConflict(null)
    setReplaceExistingSeries(false)

    if (target.decision !== 'approve') return

    if (target.approval.type === 'recurrence_request') {
      const p = target.approval.payload_requested
      setLoadingPreview(true)
      fetch('/api/sessions/recurrence/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: p.patient_id,
          therapist_id: p.therapist_id,
          first_session_at: p.first_session_at,
          interval_weeks: p.interval_weeks ?? 1,
          duration_minutes: p.duration_minutes,
          room_id: p.room_id ?? null,
        }),
      })
        .then((r) => r.json())
        .then((j) => {
          if (j.conflict === 'active_series' && j.existing_series) {
            setExistingSeriesConflict(j.existing_series as ExistingSeriesConflict)
            setPreviewError(j.error)
            return
          }
          if (j.error) { setPreviewError(j.error); return }
          setPreview(j as RecurrencePreview)
        })
        .catch(() => setPreviewError(t('Error al calcular la vista previa.')))
        .finally(() => setLoadingPreview(false))
    }

    if (target.approval.type === 'therapist_change') {
      const p = target.approval.payload_requested
      if (!p.patient_id || !p.new_therapist_id) return
      setLoadingPreview(true)
      fetch(`/api/approvals/therapist-change-preview?patient_id=${p.patient_id}&new_therapist_id=${p.new_therapist_id}`)
        .then((r) => r.json())
        .then((j) => { if (j.error) { setPreviewError(j.error); return }; setTcPreview(j as TherapistChangePreview) })
        .catch(() => setPreviewError(t('Error al calcular el impacto.')))
        .finally(() => setLoadingPreview(false))
    }
  }, [target])

  if (!target) {
    return (
      <Modal open={false} onOpenChange={onClose}>
        <ModalContent />
      </Modal>
    )
  }

  const isApprove = target.decision === 'approve'
  const isCancel = target.decision === 'cancel'
  const isRecurrence = target.approval.type === 'recurrence_request'
  const isTherapistChange = target.approval.type === 'therapist_change'

  const submit = async () => {
    if (!isCancel && notes.trim().length < 3) {
      toast.error(t('Por favor incluye una nota.'))
      return
    }
    setLoading(true)
    try {
      const body: Record<string, unknown> = { decision: target.decision, reviewer_notes: notes || '' }
      if (isTherapistChange && isApprove) body.recurrence_action = recurrenceAction
      if (isRecurrence && isApprove && replaceExistingSeries) body.replace = true
      const res = await fetch(`/api/approvals/${target.approval.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo registrar la decisión.'))
        return
      }
      toast.success(
        isApprove ? t('Solicitud aprobada.') : isCancel ? t('Solicitud cancelada.') : t('Solicitud rechazada.'),
      )
      onClose()
      router.refresh()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  const needsPreview = isApprove && (isRecurrence || isTherapistChange)

  return (
    <Modal open={true} onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>
            {isApprove ? t('Aprobar solicitud') : isCancel ? t('Cancelar solicitud') : t('Rechazar solicitud')}
          </ModalTitle>
          <ModalDescription>
            {isCancel
              ? t('La solicitud quedará cancelada y no se aplicará ningún cambio.')
              : t('La nota quedará registrada y será visible para {profesional}.')}
          </ModalDescription>
        </ModalHeader>
        <ModalBody className="flex flex-col gap-4">
          {/* Recurrence series preview */}
          {isApprove && isRecurrence && (
            <div className="rounded-lg border border-brand-border bg-brand-surface-2 p-4">
              <p className="text-xs uppercase tracking-wide text-brand-muted mb-2">{t('Vista previa de la serie')}</p>
              {loadingPreview ? (
                <div className="flex items-center gap-2 text-xs text-brand-muted"><Loader2 size={14} className="animate-spin" />{t('Calculando {sesiones}…')}</div>
              ) : existingSeriesConflict ? (
                <div className="flex flex-col gap-3">
                  <div className="rounded-md border border-brand-red/40 bg-brand-red/5 p-3">
                    <p className="text-xs text-brand-red font-medium mb-2">{t('{Persona}: ya tiene serie activa')}</p>
                    <div className="text-xs space-y-1 text-brand-text">
                      <p><span className="text-brand-muted">{t('Día y hora:')}</span> <strong>{t(DAY_NAMES[existingSeriesConflict.day_of_week])} {formatTimeOfDayMx(existingSeriesConflict.time_of_day)}</strong></p>
                      <p><span className="text-brand-muted">{t('{Profesional}')}:</span> <strong>{existingSeriesConflict.therapist_name || '—'}</strong></p>
                      <p><span className="text-brand-muted">{t('Frecuencia:')}</span> <strong>{existingSeriesConflict.interval_weeks === 1 ? t('Semanal') : t('Quincenal')}</strong></p>
                      <p><span className="text-brand-muted">{t('{Sesiones} futuras a cancelar:')}</span> <strong className="text-brand-red">{existingSeriesConflict.future_sessions}</strong></p>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-sm">
                    <input
                      type="checkbox"
                      checked={replaceExistingSeries}
                      onChange={(e) => setReplaceExistingSeries(e.target.checked)}
                      className="accent-brand-teal"
                    />
                    <span>{t('Reemplazar la serie existente al aprobar')}</span>
                  </label>
                  {replaceExistingSeries && (
                    <p className="text-xs text-brand-orange">{t('Al confirmar: la serie actual se cancela y la nueva se crea en una sola operación.')}</p>
                  )}
                </div>
              ) : previewError ? (
                <p className="text-xs text-brand-red">{previewError}</p>
              ) : preview ? (
                <div className="flex flex-col gap-2 text-sm">
                  <p><Trans texto={t('<1>{n}</1> / {total_instances} {sesiones} se crearán.', { n: preview.would_create.length, total_instances: preview.total_instances })} partes={[<span className="font-semibold text-brand-teal" />]} /></p>
                  {preview.would_skip_room.length > 0 && <p className="text-xs text-brand-muted">{tn(preview.would_skip_room.length, '{n} omitida por conflicto de {sala}.', '{n} omitidas por conflicto de {sala}.')}</p>}
                  {preview.would_skip_therapist.length > 0 && <p className="text-xs text-brand-orange">{tn(preview.would_skip_therapist.length, '{n} omitida por conflicto de {profesional}: requiere reagendado manual.', '{n} omitidas por conflicto de {profesional}: requiere reagendado manual.')}</p>}
                  {preview.would_create.length === 0 && <p className="text-xs text-brand-red font-medium">{t('No se crearía ninguna {sesion}: revisa los conflictos antes de aprobar.')}</p>}
                </div>
              ) : null}
            </div>
          )}

          {/* Therapist change impact preview */}
          {isApprove && isTherapistChange && (
            <div className="rounded-lg border border-brand-border bg-brand-surface-2 p-4 flex flex-col gap-3">
              <p className="text-xs uppercase tracking-wide text-brand-muted">{t('Impacto del cambio')}</p>
              {loadingPreview ? (
                <div className="flex items-center gap-2 text-xs text-brand-muted"><Loader2 size={14} className="animate-spin" />{t('Calculando impacto…')}</div>
              ) : previewError ? (
                <p className="text-xs text-brand-red">{previewError}</p>
              ) : tcPreview ? (
                <>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-brand-muted">{t('{Profesional}: registro actual')}</p>
                      <p className="font-medium">{tcPreview.old_therapist.full_name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-brand-muted">{t('{Profesional}: nuevo registro')}</p>
                      <p className="font-medium text-brand-teal">{tcPreview.new_therapist.full_name}</p>
                    </div>
                  </div>

                  <div className="border-t border-brand-border pt-3 flex flex-col gap-2 text-sm">
                    {tcPreview.individual_sessions.count > 0 ? (
                      <p>
                        <Trans
                          texto={tn(tcPreview.individual_sessions.count, '<1>{n}</1> {sesion} individual futura → re-asignada a {nombre}', '<1>{n}</1> {sesiones} individuales futuras → re-asignadas a {nombre}', { nombre: tcPreview.new_therapist.full_name })}
                          partes={[<span className="font-semibold" />]}
                        />
                        {tcPreview.individual_sessions.conflicts > 0 && (
                          <span className="ml-1 text-brand-orange">{t('⚠️ {conflicts} en conflicto de horario — quedarán marcadas para reagendar.', { conflicts: tcPreview.individual_sessions.conflicts })}</span>
                        )}
                      </p>
                    ) : (
                      <p className="text-brand-muted text-xs">{t('Sin {sesiones} individuales futuras.')}</p>
                    )}

                    {tcPreview.series ? (
                      <div className="rounded-md border border-brand-border bg-brand-bg p-3">
                        <p className="text-xs text-brand-muted mb-2"><Trans texto={t('Serie recurrente · <1>{day_label}</1> · {future_count} {sesiones} futuras', { day_label: tcPreview.series.day_label, future_count: tcPreview.series.future_count })} partes={[<span className="font-medium text-brand-text" />]} /></p>
                        <div className="flex gap-3 text-sm">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="rec_action" value="transfer"
                              checked={recurrenceAction === 'transfer'}
                              onChange={() => setRecurrenceAction('transfer')}
                              className="accent-brand-teal"
                            />
                            <span>{t('Transferir serie')}</span>
                            {recurrenceAction === 'transfer' && tcPreview.series.transfer_conflicts > 0 && (
                              <span className="text-xs text-brand-orange">{tn(tcPreview.series.transfer_conflicts, '⚠️ {n} conflicto', '⚠️ {n} conflictos')}</span>
                            )}
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="rec_action" value="cancel"
                              checked={recurrenceAction === 'cancel'}
                              onChange={() => setRecurrenceAction('cancel')}
                              className="accent-brand-red"
                            />
                            <span className="text-brand-muted">{t('Cancelar serie')}</span>
                          </label>
                        </div>
                        {recurrenceAction === 'cancel' && (
                          <p className="mt-2 text-xs text-brand-red">{t('⚠️ El horario quedará libre. {Profesional} del nuevo registro deberá crear una serie nueva si es necesario.')}</p>
                        )}
                        {recurrenceAction === 'transfer' && tcPreview.series.transfer_conflicts === 0 && (
                          <p className="mt-2 text-xs text-brand-teal">{t('✓ {nombre} está libre en ese horario.', { nombre: tcPreview.new_therapist.full_name })}</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-brand-muted text-xs">{t('Sin serie recurrente activa.')}</p>
                    )}

                    {(tcPreview.pending.payment_requests > 0 || tcPreview.pending.others > 0) && (
                      <div className="rounded-md border border-brand-border bg-brand-bg p-3 text-xs flex flex-col gap-1">
                        <p className="font-medium text-brand-muted uppercase tracking-wide mb-1">{t('Solicitudes pendientes de {profesional} anterior')}</p>
                        {tcPreview.pending.payment_requests > 0 && (
                          <p><Trans texto={t('✓ <1>{payment_requests}</1> de pago: se conservan (corresponden a {sesiones} ya atendidas).', { payment_requests: tcPreview.pending.payment_requests })} partes={[<span className="font-semibold" />]} /></p>
                        )}
                        {tcPreview.pending.others > 0 && (
                          <p className="text-brand-orange"><Trans texto={t('✕ <1>{others}</1> de otro tipo ({tipos}) — se rechazarán automáticamente.', { others: tcPreview.pending.others, tipos: tcPreview.pending.other_types.join(', ') })} partes={[<span className="font-semibold" />]} /></p>
                        )}
                      </div>
                    )}

                    <p className="text-xs text-brand-muted border-t border-brand-border pt-2">{t('Historial ({sesiones} pasadas y pagos) → intacto, queda con {nombre}.', { nombre: tcPreview.old_therapist.full_name })}</p>
                  </div>
                </>
              ) : null}
            </div>
          )}

          <Textarea
            label={isCancel ? t('Notas (opcional)') : isTherapistChange ? t('Nota para {profesionales} (obligatoria)') : t('Notas de revisión')}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            required={!isCancel}
            placeholder={
              isApprove && isTherapistChange
                ? t('Ej. Cambio autorizado por solicitud de {profesional} saliente. Coordinación notificará a ambas partes.')
                : isApprove
                ? t('Ej. Aprobado. Confirmar nuevo horario por WhatsApp.')
                : isCancel
                ? t('Ej. Se retiró la solicitud.')
                : t('Ej. No es posible aprobar porque…')
            }
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {t('Cerrar')}
          </Button>
          <Button
            variant={isApprove ? 'success' : isCancel ? 'outline' : 'danger'}
            loading={loading}
            onClick={submit}
            disabled={needsPreview && (loadingPreview || (!!previewError && !existingSeriesConflict) || (!!existingSeriesConflict && !replaceExistingSeries))}
          >
            {isApprove
              ? isRecurrence ? (replaceExistingSeries ? t('Reemplazar y aprobar') : t('Confirmar y aprobar'))
              : isTherapistChange ? t('Confirmar reasignación')
              : t('Aprobar')
              : isCancel ? t('Confirmar cancelación') : t('Rechazar')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

function IntakeReviewModal({
  target,
  therapists,
  onClose,
  onResolved,
}: {
  target: { item: IntakeSubmission; decision: 'approve' | 'reject' } | null
  therapists: Therapist[]
  onClose: () => void
  onResolved: (id: string, status: string, notes: string) => void
}) {
  const { t } = useT()
  const [therapistId, setTherapistId] = React.useState('')
  const [sessionFee, setSessionFee] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    if (target) {
      setTherapistId(target.item.preferred_therapist?.id ?? '')
      setSessionFee('')
      setNotes('')
    }
  }, [target])

  if (!target) {
    return (
      <Modal open={false} onOpenChange={onClose}>
        <ModalContent />
      </Modal>
    )
  }

  const isApprove = target.decision === 'approve'

  const submit = async () => {
    if (isApprove && (!therapistId || sessionFee === '')) {
      toast.error(t('Selecciona {profesional} y cuota de {sesion}.'))
      return
    }
    if (!isApprove && notes.trim().length < 3) {
      toast.error(t('Incluye una nota para el rechazo.'))
      return
    }
    setLoading(true)
    try {
      const body = isApprove
        ? { action: 'approve', therapist_id: therapistId, session_fee: Number(sessionFee), reviewer_notes: notes || NOTAS_AUTOMATICAS.aprobado }
        : { action: 'reject', reviewer_notes: notes }

      const res = await fetch(`/api/intake/${target.item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('Error al procesar.'))
        return
      }
      toast.success(isApprove ? t('Ingreso aprobado: {expediente} creado.') : t('Solicitud rechazada.'))
      onResolved(target.item.id, isApprove ? 'approved' : 'rejected', notes || (isApprove ? NOTAS_AUTOMATICAS.aprobado : ''))
      onClose()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  const therapistOptions = [
    { value: '', label: t(SELECT.selectTherapist) },
    ...therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name })),
  ]

  return (
    <Modal open={true} onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>
            {isApprove ? t('Aprobar ingreso') : t('Rechazar ingreso')}
          </ModalTitle>
          <ModalDescription>
            {isApprove
              ? t('Se creará automáticamente el registro ({expediente}) de {nombre}.', { nombre: target.item.preferred_name || target.item.full_name })
              : t('Se notificará el rechazo al solicitante.')}
          </ModalDescription>
        </ModalHeader>
        <ModalBody className="flex flex-col gap-4">
          {isApprove && (
            <>
              <SelectField
                label={`${FORM_LABEL.therapistAssigned} *`}
                value={therapistId}
                onValueChange={setTherapistId}
                options={therapistOptions}
              />
              <Input
                label={`${FORM_LABEL.sessionFee} *`}
                type="number"
                min="0"
                value={sessionFee}
                onChange={(e) => setSessionFee(e.target.value)}
                placeholder={t('0 para tarifa libre')}
              />
            </>
          )}
          <Textarea
            label={isApprove ? t('Notas (opcional)') : t('Motivo del rechazo *')}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder={
              isApprove
                ? t('Ej. Primera cita agendada para el martes 10.')
                : t('Ej. No hay disponibilidad en este momento…')
            }
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {t('Cancelar')}
          </Button>
          <Button
            variant={isApprove ? 'success' : 'danger'}
            loading={loading}
            onClick={submit}
          >
            {isApprove ? t('Ingresar {persona}') : t('Rechazar')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
