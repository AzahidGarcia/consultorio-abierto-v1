'use client'

import { APPROVAL_TYPE_LABEL, ERROR, LISTA_NOTAS_AUTOMATICAS } from '@/lib/labels'
import * as React from 'react'
import { LogOut, Loader2, CalendarDays, Repeat2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  ApprovalStatusBadge,
  ApprovalTypeBadge,
  PatientStatusBadge,
} from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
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
import { createBrowserClient } from '@/lib/supabase/browser'
import { useT } from '@/lib/idiomas/cliente'
import { marca, type Texto, traducirOpciones, traducirSiEsDeFabrica } from '@/lib/idiomas/nucleo'
import { Trans } from '@/lib/idiomas/trans'

interface Approval {
  id: string
  type: string
  status: string
  created_at: string
  reviewed_at: string | null
  requester_notes: string | null
  reviewer_notes: string | null
  patient: { preferred_name?: string; full_name?: string } | null
}

interface IntakeItem {
  id: string
  full_name: string
  preferred_name: string | null
  status: string
  created_at: string
  reviewer_notes: string | null
  reviewed_at: string | null
}

interface MyPatient {
  id: string
  full_name: string
  preferred_name: string
  status: string
  session_fee: number
  is_free_tier: boolean
}

interface Room { id: string; name: string }

const DURATION_OPTIONS = [
  { value: '50', label: marca('50 min') },
  { value: '60', label: marca('60 min') },
  { value: '90', label: marca('90 min') },
  { value: '120', label: marca('2 horas') },
]

interface Props {
  initial: Approval[]
  initialIntake: IntakeItem[]
  myPatients: MyPatient[]
  userId: string
  therapistId: string | null
  rooms: Room[]
}

const STATUS_LABEL: Record<string, Texto> = {
  pending: marca('Pendiente'),
  approved: marca('Aprobado'),
  rejected: marca('Rechazado'),
}

export function MisSolicitudesClient({ initial, initialIntake, myPatients, userId, therapistId, rooms }: Props) {
  const { t, formatMxn, formatDateTime, relativeTime } = useT()
  const [tab, setTab] = React.useState<'approvals' | 'intake'>('approvals')
  const [items, setItems] = React.useState(initial)
  const [intakeItems] = React.useState(initialIntake)
  const [modalOpen, setModalOpen] = React.useState(false)
  const [selectedPatient, setSelectedPatient] = React.useState<MyPatient | null>(null)
  const [motivo, setMotivo] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  // ── session_request state ──
  const [showSessionReq, setShowSessionReq] = React.useState(false)
  const [sessionReqForm, setSessionReqForm] = React.useState({
    patient_id: '', date: '', time: '', duration: '50', room_id: '', notes: '',
  })
  const [sessionReqSlots, setSessionReqSlots] = React.useState<string[]>([])
  const [loadingSessionReqSlots, setLoadingSessionReqSlots] = React.useState(false)

  // ── recurrence_request state ──
  const [showRecurrenceReq, setShowRecurrenceReq] = React.useState(false)
  const [recurrenceReqForm, setRecurrenceReqForm] = React.useState({
    patient_id: '', first_date: '', first_time: '', duration: '50', room_id: '', notes: '',
  })
  const [recurrenceReqSlots, setRecurrenceReqSlots] = React.useState<string[]>([])
  const [loadingRecurrenceReqSlots, setLoadingRecurrenceReqSlots] = React.useState(false)

  React.useEffect(() => {
    const supabase = createBrowserClient()
    const channel = supabase
      .channel(`my-approvals-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pending_approvals',
          filter: `requested_by_user_id=eq.${userId}`,
        },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            const { data } = await supabase
              .from('pending_approvals')
              .select('*, patient:patients(preferred_name, full_name)')
              .eq('id', (payload.new as { id: string }).id)
              .single()
            if (data) setItems((prev) => [data as Approval, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            setItems((prev) =>
              prev.map((a) =>
                a.id === (payload.new as { id: string }).id
                  ? { ...a, ...(payload.new as Approval) }
                  : a,
              ),
            )
          } else if (payload.eventType === 'DELETE') {
            setItems((prev) =>
              prev.filter((a) => a.id !== (payload.old as { id: string }).id),
            )
          }
        },
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [userId])

  // P0-bis: available slots for session_request
  React.useEffect(() => {
    const { date, duration, room_id } = sessionReqForm
    if (!date || !therapistId) { setSessionReqSlots([]); return }
    setLoadingSessionReqSlots(true)
    const params = new URLSearchParams({ date, duration, therapist_id: therapistId })
    if (room_id) params.set('room_id', room_id)
    fetch(`/api/availability?${params}`)
      .then((r) => r.json())
      .then((j) => setSessionReqSlots(Array.isArray(j.available) ? j.available : []))
      .catch(() => setSessionReqSlots([]))
      .finally(() => setLoadingSessionReqSlots(false))
  }, [sessionReqForm.date, sessionReqForm.duration, sessionReqForm.room_id, therapistId])

  // P0-bis: available slots for recurrence_request
  React.useEffect(() => {
    const { first_date, duration, room_id } = recurrenceReqForm
    if (!first_date || !therapistId) { setRecurrenceReqSlots([]); return }
    setLoadingRecurrenceReqSlots(true)
    const params = new URLSearchParams({ date: first_date, duration, therapist_id: therapistId })
    if (room_id) params.set('room_id', room_id)
    fetch(`/api/availability?${params}`)
      .then((r) => r.json())
      .then((j) => setRecurrenceReqSlots(Array.isArray(j.available) ? j.available : []))
      .catch(() => setRecurrenceReqSlots([]))
      .finally(() => setLoadingRecurrenceReqSlots(false))
  }, [recurrenceReqForm.first_date, recurrenceReqForm.duration, recurrenceReqForm.room_id, therapistId])

  const resetSessionReq = () => {
    setSessionReqForm({ patient_id: '', date: '', time: '', duration: '50', room_id: '', notes: '' })
    setSessionReqSlots([])
    setShowSessionReq(false)
  }

  const resetRecurrenceReq = () => {
    setRecurrenceReqForm({ patient_id: '', first_date: '', first_time: '', duration: '50', room_id: '', notes: '' })
    setRecurrenceReqSlots([])
    setShowRecurrenceReq(false)
  }

  const handleSubmitSessionReq = async () => {
    const { patient_id, date, time, duration, room_id, notes } = sessionReqForm
    if (!patient_id || !date || !time) { toast.error(t('{Persona}, fecha y hora son obligatorios.')); return }
    if (notes.trim().length < 10) { toast.error(t('El motivo debe tener al menos 10 caracteres.')); return }
    setSaving(true)
    try {
      const scheduled_at = new Date(`${date}T${time}:00`).toISOString()
      const res = await fetch('/api/approvals', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'session_request',
          patient_id,
          payload_requested: {
            patient_id, therapist_id: therapistId, scheduled_at,
            duration_minutes: Number(duration),
            room_id: room_id || null,
          },
          requester_notes: notes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al enviar.')); return }
      toast.success(t('Solicitud de {sesion} enviada a coordinación.'))
      resetSessionReq()
      setTab('approvals')
    } catch { toast.error(t('Error de conexión.'))
    } finally { setSaving(false) }
  }

  const handleSubmitRecurrenceReq = async () => {
    const { patient_id, first_date, first_time, duration, room_id, notes } = recurrenceReqForm
    if (!patient_id || !first_date || !first_time) { toast.error(t('{Persona}, fecha y hora son obligatorios.')); return }
    if (notes.trim().length < 10) { toast.error(t('El motivo debe tener al menos 10 caracteres.')); return }
    setSaving(true)
    try {
      const first_session_at = new Date(`${first_date}T${first_time}:00`).toISOString()
      const res = await fetch('/api/approvals', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'recurrence_request',
          patient_id,
          payload_requested: {
            patient_id, therapist_id: therapistId, first_session_at,
            interval_weeks: 1,
            duration_minutes: Number(duration),
            room_id: room_id || null,
          },
          requester_notes: notes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al enviar.')); return }
      toast.success(t('Solicitud de serie semanal enviada a coordinación.'))
      resetRecurrenceReq()
      setTab('approvals')
    } catch { toast.error(t('Error de conexión.'))
    } finally { setSaving(false) }
  }

  const openModal = () => {
    setSelectedPatient(null)
    setMotivo('')
    setModalOpen(true)
  }

  const handleSubmitDischarge = async () => {
    if (!selectedPatient) {
      toast.error(t(ERROR.selectPatient))
      return
    }
    if (motivo.trim().length < 10) {
      toast.error(t('El motivo debe tener al menos 10 caracteres.'))
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'patient_discharge',
          patient_id: selectedPatient.id,
          payload_before: { status: selectedPatient.status },
          payload_requested: { status: 'discharged', nombre: selectedPatient.preferred_name || selectedPatient.full_name },
          requester_notes: motivo,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al enviar.')); return }
      toast.success(t('Solicitud de {accionAlta} enviada a coordinación.'))
      setModalOpen(false)
      setTab('approvals')
    } catch {
      toast.error(t('Error de conexión.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex gap-1 border-b border-brand-border flex-1 min-w-0 overflow-x-auto">
          <TabBtn active={tab === 'approvals'} onClick={() => setTab('approvals')}>
            {t('Solicitudes ({n})', { n: items.length })}
          </TabBtn>
          <TabBtn active={tab === 'intake'} onClick={() => setTab('intake')}>
            {t('Ingresos enviados ({n})', { n: intakeItems.length })}
          </TabBtn>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button size="sm" variant="outline" leftIcon={<CalendarDays size={15} />} onClick={() => setShowSessionReq(true)}>
            {t('Nueva {sesion}')}</Button>
          <Button size="sm" variant="outline" leftIcon={<Repeat2 size={15} />} onClick={() => setShowRecurrenceReq(true)}>
            {t('Nueva serie')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            leftIcon={<LogOut size={15} />}
            onClick={openModal}
            title={t('Solicitar: {patient_discharge}', { patient_discharge: t(APPROVAL_TYPE_LABEL.patient_discharge) })}
          >
            {t('Solicitar {accionAlta}')}
          </Button>
        </div>
      </div>

      {tab === 'approvals' && (
        <div className="flex flex-col gap-3 stagger-list">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-xs text-brand-muted">{t('Estado de tus solicitudes')}</p>
            <HelpTooltip title={t('Estados de solicitud')} items={APPROVAL_STATUS_HELP} side="right" />
            <HelpTooltip title={t('Tipos de solicitud')} items={APPROVAL_TYPE_HELP} side="right" />
          </div>
          {items.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-brand-muted">
                {t('No has enviado solicitudes.')}
              </CardContent>
            </Card>
          ) : (
            items.map((a) => (
              <Card key={a.id} className="card-lift border border-brand-border">
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <ApprovalTypeBadge type={a.type} />
                    <ApprovalStatusBadge status={a.status} />
                    <span className="text-xs text-brand-muted ml-auto">
                      <span suppressHydrationWarning>{relativeTime(a.created_at)}</span>
                    </span>
                  </div>
                  {a.patient && (
                    <p className="text-sm">
                      <span className="text-brand-muted">{t('{Persona}')}:</span>{' '}
                      {a.patient.preferred_name || a.patient.full_name}
                    </p>
                  )}
                  {a.requester_notes && (
                    <div className="mt-2 rounded-lg bg-brand-surface-2 p-3 text-sm">
                      <p className="text-xs uppercase tracking-wide text-brand-muted mb-1">{t('Tu motivo')}</p>
                      <p>{a.requester_notes}</p>
                    </div>
                  )}
                  {a.reviewer_notes && (
                    <div className="mt-2 rounded-lg border border-brand-border bg-brand-bg p-3 text-sm">
                      <p className="text-xs uppercase tracking-wide text-brand-muted mb-1">
                        {t('Respuesta de coordinación')}
                      </p>
                      <p>{traducirSiEsDeFabrica(t, a.reviewer_notes, LISTA_NOTAS_AUTOMATICAS)}</p>
                      {a.reviewed_at && (
                        <p className="text-xs text-brand-muted mt-1">
                          {formatDateTime(a.reviewed_at)}
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'intake' && (
        intakeItems.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-brand-muted">
              {t('No has enviado solicitudes de ingreso de {personas}.')}
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-3 stagger-list">
            {intakeItems.map((item) => {
              const colorClass =
                item.status === 'approved'
                  ? 'bg-brand-teal/10 text-brand-teal'
                  : item.status === 'rejected'
                  ? 'bg-brand-red/10 text-brand-red'
                  : 'bg-brand-yellow/10 text-brand-yellow'
              return (
                <Card key={item.id} className="card-lift border border-brand-border">
                  <CardContent className="p-5">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
                        {STATUS_LABEL[item.status] ? t(STATUS_LABEL[item.status]) : item.status}
                      </span>
                      <span className="text-xs text-brand-muted ml-auto">
                        <span suppressHydrationWarning>{relativeTime(item.created_at)}</span>
                      </span>
                    </div>
                    <p className="text-sm font-medium text-brand-text">
                      {item.preferred_name || item.full_name}
                    </p>
                    <p className="text-xs text-brand-muted">{item.full_name}</p>
                    {item.reviewer_notes && (
                      <div className="mt-2 rounded-lg border border-brand-border bg-brand-bg p-3 text-sm">
                        <p className="text-xs uppercase tracking-wide text-brand-muted mb-1">
                          {t('Respuesta de coordinación')}
                        </p>
                        <p>{traducirSiEsDeFabrica(t, item.reviewer_notes, LISTA_NOTAS_AUTOMATICAS)}</p>
                        {item.reviewed_at && (
                          <p className="text-xs text-brand-muted mt-1">
                            {formatDateTime(item.reviewed_at)}
                          </p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )
      )}

      {/* ── session_request modal ── */}
      <Modal open={showSessionReq} onOpenChange={(o) => !o && resetSessionReq()}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar {sesion} individual')}</ModalTitle>
            <ModalDescription>
              {t('La coordinación revisará y creará la {sesion} si hay disponibilidad.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div>
              <p className="text-sm font-medium text-brand-text mb-2">{t('{Persona}')} *</p>
              <div className="flex flex-col gap-2 max-h-36 overflow-y-auto pr-1">
                {myPatients.map((p) => (
                  <button
                    key={p.id} type="button"
                    onClick={() => setSessionReqForm((f) => ({ ...f, patient_id: p.id }))}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg border text-left transition-colors ${
                      sessionReqForm.patient_id === p.id
                        ? 'border-brand-teal bg-brand-teal/10'
                        : 'border-brand-border hover:border-brand-teal/50 hover:bg-brand-surface-2'
                    }`}
                  >
                    <span className="text-sm font-medium text-brand-text truncate">
                      {p.preferred_name || p.full_name}
                    </span>
                    <PatientStatusBadge status={p.status} />
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label={t('Fecha *')} type="date"
                value={sessionReqForm.date}
                onChange={(e) => setSessionReqForm((f) => ({ ...f, date: e.target.value, time: '' }))}
              />
              {loadingSessionReqSlots ? (
                <div className="flex items-end pb-2">
                  <Loader2 size={16} className="animate-spin text-brand-muted" />
                  <span className="text-xs text-brand-muted ml-2">{t('Cargando…')}</span>
                </div>
              ) : sessionReqSlots.length > 0 ? (
                <SelectField
                  label={t('Hora disponible *')}
                  value={sessionReqForm.time}
                  onValueChange={(v) => setSessionReqForm((f) => ({ ...f, time: v }))}
                  options={sessionReqSlots.map((s) => ({ value: s, label: s }))}
                  placeholder={t('Selecciona horario…')}
                />
              ) : sessionReqForm.date ? (
                <div className="flex items-end pb-2">
                  <p className="text-xs text-brand-orange">{t('Sin horarios libres ese día.')}</p>
                </div>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label={t('Duración')}
                value={sessionReqForm.duration}
                onValueChange={(v) => setSessionReqForm((f) => ({ ...f, duration: v }))}
                options={traducirOpciones(t, DURATION_OPTIONS)}
              />
              <SelectField
                label={t('{Sala} (opcional)')}
                value={sessionReqForm.room_id}
                onValueChange={(v) => setSessionReqForm((f) => ({ ...f, room_id: v }))}
                options={[{ value: '', label: t('Sin preferencia') }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]}
              />
            </div>
            <Textarea
              label={t('Motivo / contexto *')}
              value={sessionReqForm.notes}
              onChange={(e) => setSessionReqForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3}
              placeholder={t('Explica brevemente por qué necesitas esta {sesion} extra o en qué consiste.')}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={resetSessionReq} disabled={saving}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitSessionReq} loading={saving} leftIcon={<CalendarDays size={16} />}>
              {t('Enviar solicitud')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* ── recurrence_request modal ── */}
      <Modal open={showRecurrenceReq} onOpenChange={(o) => !o && resetRecurrenceReq()}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar serie semanal')}</ModalTitle>
            <ModalDescription>
              {t('La coordinación revisará y creará hasta 52 {sesiones} semanales a partir de la primera fecha.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div>
              <p className="text-sm font-medium text-brand-text mb-2">{t('{Persona}')} *</p>
              <div className="flex flex-col gap-2 max-h-36 overflow-y-auto pr-1">
                {myPatients.map((p) => (
                  <button
                    key={p.id} type="button"
                    onClick={() => setRecurrenceReqForm((f) => ({ ...f, patient_id: p.id }))}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg border text-left transition-colors ${
                      recurrenceReqForm.patient_id === p.id
                        ? 'border-brand-teal bg-brand-teal/10'
                        : 'border-brand-border hover:border-brand-teal/50 hover:bg-brand-surface-2'
                    }`}
                  >
                    <span className="text-sm font-medium text-brand-text truncate">
                      {p.preferred_name || p.full_name}
                    </span>
                    <PatientStatusBadge status={p.status} />
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label={t('Primera {sesion} *')} type="date"
                value={recurrenceReqForm.first_date}
                onChange={(e) => setRecurrenceReqForm((f) => ({ ...f, first_date: e.target.value, first_time: '' }))}
              />
              {loadingRecurrenceReqSlots ? (
                <div className="flex items-end pb-2">
                  <Loader2 size={16} className="animate-spin text-brand-muted" />
                  <span className="text-xs text-brand-muted ml-2">{t('Cargando…')}</span>
                </div>
              ) : recurrenceReqSlots.length > 0 ? (
                <SelectField
                  label={t('Hora disponible *')}
                  value={recurrenceReqForm.first_time}
                  onValueChange={(v) => setRecurrenceReqForm((f) => ({ ...f, first_time: v }))}
                  options={recurrenceReqSlots.map((s) => ({ value: s, label: s }))}
                  placeholder={t('Selecciona horario…')}
                />
              ) : recurrenceReqForm.first_date ? (
                <div className="flex items-end pb-2">
                  <p className="text-xs text-brand-orange">{t('Sin horarios libres ese día.')}</p>
                </div>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label={t('Duración')}
                value={recurrenceReqForm.duration}
                onValueChange={(v) => setRecurrenceReqForm((f) => ({ ...f, duration: v }))}
                options={traducirOpciones(t, DURATION_OPTIONS)}
              />
              <SelectField
                label={t('{Sala} (opcional)')}
                value={recurrenceReqForm.room_id}
                onValueChange={(v) => setRecurrenceReqForm((f) => ({ ...f, room_id: v }))}
                options={[{ value: '', label: t('Sin preferencia') }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]}
              />
            </div>
            <Textarea
              label={t('Motivo / contexto *')}
              value={recurrenceReqForm.notes}
              onChange={(e) => setRecurrenceReqForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3}
              placeholder={t('Describe brevemente el motivo de la serie: inicio de proceso, cambio de horario, etc.')}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={resetRecurrenceReq} disabled={saving}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitRecurrenceReq} loading={saving} leftIcon={<Repeat2 size={16} />}>
              {t('Enviar solicitud')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Solicitar alta (discharge) modal */}
      <Modal open={modalOpen} onOpenChange={setModalOpen}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar: {patient_discharge}', { patient_discharge: t(APPROVAL_TYPE_LABEL.patient_discharge) })}</ModalTitle>
            <ModalDescription>
              {t('Esta solicitud notifica a coordinación que deseas cerrar formalmente el {proceso} de {persona}. Será revisada antes de hacerse efectiva.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-4">
            {myPatients.length === 0 ? (
              <p className="text-sm text-brand-muted text-center py-4">
                {t('No tienes {personas} en curso o en pausa para cerrar.')}
              </p>
            ) : (
              <>
                <div>
                  <p className="text-sm font-medium text-brand-text mb-2">{t('Selecciona {persona} *')}</p>
                  <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                    {myPatients.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPatient(p)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                          selectedPatient?.id === p.id
                            ? 'border-brand-teal bg-brand-teal/10'
                            : 'border-brand-border hover:border-brand-teal/50 hover:bg-brand-surface-2'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-brand-text truncate">
                            {p.preferred_name || p.full_name}
                          </p>
                          <p className="text-xs text-brand-muted truncate">{p.full_name}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <PatientStatusBadge status={p.status} />
                          <Badge variant="muted">
                            {p.is_free_tier ? t('Libre') : formatMxn(p.session_fee)}
                          </Badge>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {selectedPatient && (
                  <div className="rounded-lg border border-brand-teal/30 bg-brand-teal/5 p-3 text-sm">
                    <p className="font-medium text-brand-teal">
                      {selectedPatient.preferred_name || selectedPatient.full_name}
                    </p>
                    <p className="text-brand-muted text-xs mt-0.5">
                      <Trans texto={t('Al aprobarse, el estado cambiará a <1>{estadoAlta}</1> y se cerrará su proceso.')} partes={[<strong />]} />
                    </p>
                  </div>
                )}

                <Textarea
                  label={t('Motivo del {accionAlta} *')}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  rows={4}
                  placeholder={t('Describe brevemente el motivo del cierre: objetivos alcanzados, decisión de la persona, derivación a otro servicio, etc.')}
                />
              </>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              {t('Cancelar')}
            </Button>
            {myPatients.length > 0 && (
              <Button
                onClick={handleSubmitDischarge}
                disabled={saving || !selectedPatient}
                leftIcon={saving ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
              >
                {saving ? t('Enviando…') : t('Enviar solicitud')}
              </Button>
            )}
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}

function TabBtn({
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
