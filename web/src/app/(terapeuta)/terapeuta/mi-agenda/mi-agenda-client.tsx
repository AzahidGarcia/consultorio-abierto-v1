'use client'

import { ERROR, SELECT } from '@/lib/labels'
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, CheckCircle2, AlertCircle, Clock, CalendarDays, Repeat2, Loader2, Filter } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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
import { SessionStatusBadge, PatientStatusBadge } from '@/components/shared/status-badge'
import { toast } from '@/components/ui/toast'
import { BUSINESS_TIMEZONE, fechaCDMX, semanaISO, sumarDiasAFecha } from '@/lib/domain/tiempo'
import { useT } from '@/lib/idiomas/cliente'
import type { Idiomas } from '@/lib/idiomas/catalogos'
import { marca, traducirOpciones } from '@/lib/idiomas/nucleo'

interface MySession {
  id: string
  scheduled_at: string
  duration_minutes: number
  status: string
  patient: { id: string; preferred_name?: string; is_free_tier?: boolean; session_fee?: number } | null
  room: { id: string; name: string } | null
  payment: Array<{ id: string; receipt_verified: boolean; amount: number }> | null
}

interface OrphanPayment { id: string; patient_id: string; created_at: string }

interface OtherBlock {
  id: string
  scheduled_at: string
  duration_minutes: number
  therapist_id: string
}

interface Room {
  id: string
  name: string
  type: string
}

interface MyPatient {
  id: string
  full_name: string
  preferred_name: string
  status: string
}

const DURATION_OPTIONS_AGENDA = [
  { value: '50', label: marca('50 min') },
  { value: '60', label: marca('60 min') },
  { value: '90', label: marca('90 min') },
  { value: '120', label: marca('2 horas') },
]

interface Props {
  weekMonday: string
  mySessions: MySession[]
  otherBlocks: OtherBlock[]
  rooms: Room[]
  therapistId: string
  myPatients: MyPatient[]
  orphanPayments?: OrphanPayment[]
}

const HOURS = Array.from({ length: 15 }, (_, i) => i + 8) // 08:00–22:00 (extended calendar hours)
const MX_TZ = BUSINESS_TIMEZONE

function mxDateKey(iso: string): string {
  return fechaCDMX(new Date(iso))
}

function mxHour(iso: string): number {
  return parseInt(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: MX_TZ }).format(new Date(iso)),
    10,
  )
}

function shiftMonday(mondayStr: string, weeks: number): string {
  return sumarDiasAFecha(mondayStr, weeks * 7)
}

/** Texto de la semana mostrada, p. ej. "Sem 3 · 12–17 ene 2026". */
function weekLabel(mondayStr: string, { t, locale }: Idiomas): string {
  const mon = new Date(mondayStr + 'T12:00:00')
  const sat = new Date(sumarDiasAFecha(mondayStr, 5) + 'T12:00:00')
  const week = semanaISO(mondayStr).semana
  const monDay = new Intl.DateTimeFormat(locale, { day: 'numeric' }).format(mon)
  const satFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(sat)
  return t('Sem {week} · {monDay}–{satFmt}', { week, monDay, satFmt })
}

export function MiAgendaClient({ weekMonday, mySessions, otherBlocks, rooms, therapistId, myPatients, orphanPayments = [] }: Props) {
  const idiomas = useT()
  const { t, locale } = idiomas
  const router = useRouter()
  const [filterNoPago, setFilterNoPago] = React.useState(false)
  const [requestTarget, setRequestTarget] = React.useState<{
    session: MySession
    kind: 'reschedule_once' | 'cancellation'
  } | null>(null)

  // Session request
  const [showSessionReq, setShowSessionReq] = React.useState(false)
  const [sessionReqForm, setSessionReqForm] = React.useState({ patient_id: '', date: '', time: '', duration: '50', room_id: '', notes: '' })
  const [sessionSlots, setSessionSlots] = React.useState<string[]>([])
  const [loadingSessionSlots, setLoadingSessionSlots] = React.useState(false)
  const [savingSession, setSavingSession] = React.useState(false)

  // Recurrence request
  const [showRecurrenceReq, setShowRecurrenceReq] = React.useState(false)
  const [recurrenceReqForm, setRecurrenceReqForm] = React.useState({ patient_id: '', first_date: '', first_time: '', duration: '50', room_id: '', notes: '' })
  const [recurrenceSlots, setRecurrenceSlots] = React.useState<string[]>([])
  const [loadingRecurrenceSlots, setLoadingRecurrenceSlots] = React.useState(false)
  const [savingRecurrence, setSavingRecurrence] = React.useState(false)

  React.useEffect(() => {
    const { date, duration, room_id } = sessionReqForm
    if (!date) { setSessionSlots([]); return }
    setLoadingSessionSlots(true)
    const params = new URLSearchParams({ date, duration, therapist_id: therapistId })
    if (room_id) params.set('room_id', room_id)
    fetch(`/api/availability?${params}`)
      .then((r) => r.json())
      .then((j) => setSessionSlots(Array.isArray(j.available) ? j.available : []))
      .catch(() => setSessionSlots([]))
      .finally(() => setLoadingSessionSlots(false))
  }, [sessionReqForm.date, sessionReqForm.duration, sessionReqForm.room_id, therapistId])

  React.useEffect(() => {
    const { first_date, duration, room_id } = recurrenceReqForm
    if (!first_date) { setRecurrenceSlots([]); return }
    setLoadingRecurrenceSlots(true)
    const params = new URLSearchParams({ date: first_date, duration, therapist_id: therapistId })
    if (room_id) params.set('room_id', room_id)
    fetch(`/api/availability?${params}`)
      .then((r) => r.json())
      .then((j) => setRecurrenceSlots(Array.isArray(j.available) ? j.available : []))
      .catch(() => setRecurrenceSlots([]))
      .finally(() => setLoadingRecurrenceSlots(false))
  }, [recurrenceReqForm.first_date, recurrenceReqForm.duration, recurrenceReqForm.room_id, therapistId])

  const handleSubmitSessionReq = async () => {
    const { patient_id, date, time, duration, room_id, notes } = sessionReqForm
    if (!patient_id || !date || !time) { toast.error(t('{Persona}, fecha y hora son obligatorios.')); return }
    if (notes.trim().length < 10) { toast.error(t('El motivo debe tener al menos 10 caracteres.')); return }
    setSavingSession(true)
    try {
      const scheduled_at = new Date(`${date}T${time}:00`).toISOString()
      const res = await fetch('/api/approvals', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'session_request',
          patient_id,
          payload_requested: { patient_id, therapist_id: therapistId, scheduled_at, duration_minutes: Number(duration), room_id: room_id || null },
          requester_notes: notes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al enviar.')); return }
      toast.success(t('Solicitud de {sesion} enviada. Coordinación la revisará y creará.'))
      setSessionReqForm({ patient_id: '', date: '', time: '', duration: '50', room_id: '', notes: '' })
      setShowSessionReq(false)
    } catch { toast.error(t('Error de conexión.'))
    } finally { setSavingSession(false) }
  }

  const handleSubmitRecurrenceReq = async () => {
    const { patient_id, first_date, first_time, duration, room_id, notes } = recurrenceReqForm
    if (!patient_id || !first_date || !first_time) { toast.error(t('{Persona}, fecha y hora son obligatorios.')); return }
    if (notes.trim().length < 10) { toast.error(t('El motivo debe tener al menos 10 caracteres.')); return }
    setSavingRecurrence(true)
    try {
      const first_session_at = new Date(`${first_date}T${first_time}:00`).toISOString()
      const res = await fetch('/api/approvals', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'recurrence_request',
          patient_id,
          payload_requested: { patient_id, therapist_id: therapistId, first_session_at, interval_weeks: 1, duration_minutes: Number(duration), room_id: room_id || null },
          requester_notes: notes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al enviar.')); return }
      toast.success(t('Solicitud de serie semanal enviada. Coordinación la revisará y creará.'))
      setRecurrenceReqForm({ patient_id: '', first_date: '', first_time: '', duration: '50', room_id: '', notes: '' })
      setShowRecurrenceReq(false)
    } catch { toast.error(t('Error de conexión.'))
    } finally { setSavingRecurrence(false) }
  }

  const sessionBySlot = React.useMemo(() => {
    const map = new Map<string, MySession>()
    mySessions.forEach((s) => {
      const dateStr = mxDateKey(s.scheduled_at)
      const hour = mxHour(s.scheduled_at)
      map.set(`${dateStr}-${hour}`, s)
    })
    return map
  }, [mySessions])

  // Slots occupied by other therapists or by continuation of my multi-hour sessions
  const occupiedSlots = React.useMemo(() => {
    const set = new Set<string>()
    mySessions.forEach((s) => {
      const dateStr = mxDateKey(s.scheduled_at)
      const startH = mxHour(s.scheduled_at)
      const spanHours = Math.floor(s.duration_minutes / 60)
      for (let h = startH + 1; h < startH + spanHours; h++) {
        set.add(`${dateStr}-${h}`)
      }
    })
    otherBlocks.forEach((b) => {
      const dateStr = mxDateKey(b.scheduled_at)
      const startH = mxHour(b.scheduled_at)
      const spanHours = Math.ceil(b.duration_minutes / 60)
      for (let h = startH; h < startH + spanHours; h++) {
        set.add(`${dateStr}-${h}`)
      }
    })
    return set
  }, [mySessions, otherBlocks])

  const orphanByPatient = React.useMemo(() => {
    const map = new Map<string, OrphanPayment[]>()
    orphanPayments.forEach((p) => {
      const arr = map.get(p.patient_id) ?? []
      arr.push(p)
      map.set(p.patient_id, arr)
    })
    return map
  }, [orphanPayments])

  const unpaidCount = React.useMemo(() =>
    mySessions.filter((s) =>
      s.status === 'attended' &&
      !s.patient?.is_free_tier &&
      (!s.payment || s.payment.length === 0),
    ).length,
  [mySessions])

  const days = React.useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => sumarDiasAFecha(weekMonday, i))
  }, [weekMonday])

  return (
    <div className="flex flex-col gap-4">
      {/* Week navigation */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<ChevronLeft size={16} />}
            onClick={() => router.push(`?week=${shiftMonday(weekMonday, -1)}`)}
          >
            {t('Anterior', undefined, 'semana')}
          </Button>
          <p className="text-sm font-medium text-brand-text text-center">{weekLabel(weekMonday, idiomas)}</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`?week=${shiftMonday(weekMonday, 1)}`)}
          >
            {t('Siguiente', undefined, 'semana')}
            <ChevronRight size={16} className="ml-1 inline-block" />
          </Button>
        </div>
        <div className="flex gap-2 justify-end flex-wrap">
          {unpaidCount > 0 && (
            <Button
              size="sm"
              variant={filterNoPago ? 'default' : 'outline'}
              leftIcon={<Filter size={14} />}
              onClick={() => setFilterNoPago((v) => !v)}
            >
              {t('Sin pago ({unpaidCount})', { unpaidCount })}
            </Button>
          )}
          {myPatients.length > 0 && (
            <>
              <Button size="sm" variant="outline" leftIcon={<CalendarDays size={14} />} onClick={() => setShowSessionReq(true)}>
                {t('Nueva {sesion}')}</Button>
              <Button size="sm" variant="outline" leftIcon={<Repeat2 size={14} />} onClick={() => setShowRecurrenceReq(true)}>
                {t('Nueva serie')}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Day agenda cards */}
      <div className="flex flex-col gap-3 stagger-list">
        {days.map((dateStr) => {
          const dayDate = new Date(dateStr + 'T12:00:00')
          const dayLabel = new Intl.DateTimeFormat(locale, {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
          }).format(dayDate)

          return (
            <Card key={dateStr} className="border border-brand-border overflow-hidden">
              <div className="px-4 py-2.5 bg-brand-surface-2 border-b border-brand-border">
                <h3 className="font-titulos font-semibold text-sm text-brand-text capitalize">
                  {dayLabel}
                </h3>
              </div>
              <div className="divide-y divide-brand-border/40">
                {HOURS.map((h) => {
                  const key = `${dateStr}-${h}`
                  const session = sessionBySlot.get(key)
                  const occupied = occupiedSlots.has(key)
                  const timeLabel = `${String(h).padStart(2, '0')}:00`

                  if (session) {
                    const hasPayment = session.payment && session.payment.length > 0
                    const verified = hasPayment && session.payment![0].receipt_verified
                    const isFree = session.patient?.is_free_tier
                    const canAct = session.status === 'scheduled' || session.status === 'confirmed'
                    const isAttended = session.status === 'attended'

                    // Orphan payment detection: warn before double-registration
                    const patientId = session.patient?.id
                    const orphansForPatient = patientId ? (orphanByPatient.get(patientId) ?? []) : []
                    const sessionTs = new Date(session.scheduled_at).getTime()
                    const hasNearbyOrphan = orphansForPatient.some(
                      (o) => Math.abs(new Date(o.created_at).getTime() - sessionTs) < 7 * 86400_000,
                    )

                    if (filterNoPago && (hasPayment || isFree || !isAttended)) return null

                    return (
                      <div key={h} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="text-xs text-brand-muted font-mono w-10 shrink-0">
                          {timeLabel}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-brand-text">
                            {session.patient?.preferred_name || '—'}
                            {session.room && (
                              <span className="text-xs text-brand-muted font-normal">
                                {' '}· {session.room.name}
                              </span>
                            )}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            {hasPayment ? (
                              <p className={`text-xs flex items-center gap-1 ${verified ? 'text-brand-green' : 'text-brand-yellow'}`}>
                                {verified ? (
                                  <><CheckCircle2 size={10} />{' '}{t('Pago verificado')}</>
                                ) : (
                                  <><AlertCircle size={10} />{' '}{t('Pago pendiente')}</>
                                )}
                              </p>
                            ) : isFree ? (
                              <Badge variant="purple" className="text-[10px] py-0">{t('Gratuito')}</Badge>
                            ) : isAttended ? (
                              hasNearbyOrphan ? (
                                <p className="text-xs flex items-center gap-1 text-brand-yellow">
                                  <AlertCircle size={10} />{' '}{t('Pago posible sin ligar')}
                                </p>
                              ) : (
                                <p className="text-xs flex items-center gap-1 text-brand-orange">
                                  <Clock size={10} />{' '}{t('Sin pago registrado')}
                                </p>
                              )
                            ) : null}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                          <SessionStatusBadge status={session.status} />
                          {canAct && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setRequestTarget({ session, kind: 'reschedule_once' })}
                              >
                                {t('Reagendar')}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setRequestTarget({ session, kind: 'cancellation' })}
                              >
                                {t('Cancelar')}
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  }

                  if (occupied) {
                    return (
                      <div key={h} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="text-xs text-brand-muted font-mono w-10 shrink-0">
                          {timeLabel}
                        </span>
                        <span className="text-xs text-brand-muted flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-brand-border shrink-0" />
                          {t('Sin disponibilidad')}
                        </span>
                      </div>
                    )
                  }

                  return (
                    <div key={h} className="flex items-center gap-3 px-4 py-2.5">
                      <span className="text-xs text-brand-muted font-mono w-10 shrink-0">
                        {timeLabel}
                      </span>
                      <span className="text-xs text-brand-border/70">{t('Vacío')}</span>
                    </div>
                  )
                })}
              </div>
            </Card>
          )
        })}
      </div>

      <RequestModal
        target={requestTarget}
        rooms={rooms}
        onClose={() => setRequestTarget(null)}
      />

      {/* Modal: solicitar sesión individual */}
      <Modal open={showSessionReq} onOpenChange={(o) => { if (!o) { setSessionReqForm({ patient_id: '', date: '', time: '', duration: '50', room_id: '', notes: '' }); setShowSessionReq(false) } }}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar {sesion} individual')}</ModalTitle>
            <ModalDescription>
              {t('Coordinación revisará y creará la {sesion}. La solicitud quedará pendiente de aprobación.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div>
              <p className="text-sm font-medium text-brand-text mb-2">{t('{Persona}')} *</p>
              <div className="flex flex-col gap-2 max-h-36 overflow-y-auto pr-1">
                {myPatients.map((p) => (
                  <button key={p.id} type="button"
                    onClick={() => setSessionReqForm((f) => ({ ...f, patient_id: p.id }))}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg border text-left transition-colors ${sessionReqForm.patient_id === p.id ? 'border-brand-teal bg-brand-teal/10' : 'border-brand-border hover:border-brand-teal/50 hover:bg-brand-surface-2'}`}
                  >
                    <span className="text-sm font-medium text-brand-text truncate flex-1">{p.preferred_name || p.full_name}</span>
                    <PatientStatusBadge status={p.status} />
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label={t('Fecha *')} type="date" value={sessionReqForm.date}
                onChange={(e) => setSessionReqForm((f) => ({ ...f, date: e.target.value, time: '' }))} />
              {loadingSessionSlots ? (
                <div className="flex items-end pb-2"><Loader2 size={16} className="animate-spin text-brand-muted" /><span className="text-xs text-brand-muted ml-2">{t('Cargando…')}</span></div>
              ) : sessionSlots.length > 0 ? (
                <SelectField label={t('Hora disponible *')} value={sessionReqForm.time}
                  onValueChange={(v) => setSessionReqForm((f) => ({ ...f, time: v }))}
                  options={sessionSlots.map((s) => ({ value: s, label: s }))} placeholder={t('Selecciona horario…')} />
              ) : sessionReqForm.date ? (
                <div className="flex items-end pb-2"><p className="text-xs text-brand-orange">{t('Sin horarios libres ese día.')}</p></div>
              ) : null}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SelectField label={t('Duración')} value={sessionReqForm.duration}
                onValueChange={(v) => setSessionReqForm((f) => ({ ...f, duration: v }))}
                options={traducirOpciones(t, DURATION_OPTIONS_AGENDA)} />
              <SelectField label={t('{Sala} (opcional)')} value={sessionReqForm.room_id}
                onValueChange={(v) => setSessionReqForm((f) => ({ ...f, room_id: v }))}
                options={[{ value: '', label: t('Sin preferencia') }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]} />
            </div>
            <Textarea label={t('Motivo / contexto *')} value={sessionReqForm.notes}
              onChange={(e) => setSessionReqForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3} placeholder={t('Explica brevemente por qué necesitas esta {sesion}.')} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setShowSessionReq(false)} disabled={savingSession}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitSessionReq} loading={savingSession} leftIcon={<CalendarDays size={16} />}>
              {t('Enviar solicitud')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Modal: Solicitar serie semanal */}
      <Modal open={showRecurrenceReq} onOpenChange={(o) => { if (!o) { setRecurrenceReqForm({ patient_id: '', first_date: '', first_time: '', duration: '50', room_id: '', notes: '' }); setShowRecurrenceReq(false) } }}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar serie semanal')}</ModalTitle>
            <ModalDescription>
              {t('Coordinación creará {sesiones} semanales a partir de la primera fecha. La solicitud quedará pendiente de aprobación.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div>
              <p className="text-sm font-medium text-brand-text mb-2">{t('{Persona}')} *</p>
              <div className="flex flex-col gap-2 max-h-36 overflow-y-auto pr-1">
                {myPatients.map((p) => (
                  <button key={p.id} type="button"
                    onClick={() => setRecurrenceReqForm((f) => ({ ...f, patient_id: p.id }))}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg border text-left transition-colors ${recurrenceReqForm.patient_id === p.id ? 'border-brand-teal bg-brand-teal/10' : 'border-brand-border hover:border-brand-teal/50 hover:bg-brand-surface-2'}`}
                  >
                    <span className="text-sm font-medium text-brand-text truncate flex-1">{p.preferred_name || p.full_name}</span>
                    <PatientStatusBadge status={p.status} />
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label={t('Primera {sesion} *')} type="date" value={recurrenceReqForm.first_date}
                onChange={(e) => setRecurrenceReqForm((f) => ({ ...f, first_date: e.target.value, first_time: '' }))} />
              {loadingRecurrenceSlots ? (
                <div className="flex items-end pb-2"><Loader2 size={16} className="animate-spin text-brand-muted" /><span className="text-xs text-brand-muted ml-2">{t('Cargando…')}</span></div>
              ) : recurrenceSlots.length > 0 ? (
                <SelectField label={t('Hora disponible *')} value={recurrenceReqForm.first_time}
                  onValueChange={(v) => setRecurrenceReqForm((f) => ({ ...f, first_time: v }))}
                  options={recurrenceSlots.map((s) => ({ value: s, label: s }))} placeholder={t('Selecciona horario…')} />
              ) : recurrenceReqForm.first_date ? (
                <div className="flex items-end pb-2"><p className="text-xs text-brand-orange">{t('Sin horarios libres ese día.')}</p></div>
              ) : null}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SelectField label={t('Duración')} value={recurrenceReqForm.duration}
                onValueChange={(v) => setRecurrenceReqForm((f) => ({ ...f, duration: v }))}
                options={traducirOpciones(t, DURATION_OPTIONS_AGENDA)} />
              <SelectField label={t('{Sala} (opcional)')} value={recurrenceReqForm.room_id}
                onValueChange={(v) => setRecurrenceReqForm((f) => ({ ...f, room_id: v }))}
                options={[{ value: '', label: t('Sin preferencia') }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]} />
            </div>
            <Textarea label={t('Motivo / contexto *')} value={recurrenceReqForm.notes}
              onChange={(e) => setRecurrenceReqForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3} placeholder={t('Describe el motivo: inicio de proceso, cambio de horario, etc.')} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setShowRecurrenceReq(false)} disabled={savingRecurrence}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitRecurrenceReq} loading={savingRecurrence} leftIcon={<Repeat2 size={16} />}>
              {t('Enviar solicitud')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}

function RequestModal({
  target,
  rooms,
  onClose,
}: {
  target: { session: MySession; kind: 'reschedule_once' | 'cancellation' } | null
  rooms: Room[]
  onClose: () => void
}) {
  const { t, formatDateTime } = useT()
  const router = useRouter()
  const [loading, setLoading] = React.useState(false)
  const [newDate, setNewDate] = React.useState('')
  const [selectedRoomId, setSelectedRoomId] = React.useState('')
  const [selectedSlot, setSelectedSlot] = React.useState('')
  const [reason, setReason] = React.useState('')
  const [permanent, setPermanent] = React.useState(false)
  const [availableSlots, setAvailableSlots] = React.useState<string[]>([])
  const [loadingSlots, setLoadingSlots] = React.useState(false)

  React.useEffect(() => {
    if (target) {
      setReason('')
      setNewDate('')
      setSelectedRoomId(target.session.room?.id ?? '')
      setSelectedSlot('')
      setAvailableSlots([])
      setPermanent(false)
    }
  }, [target])

  React.useEffect(() => {
    setSelectedSlot('')
    setAvailableSlots([])
  }, [selectedRoomId, newDate])

  if (!target) {
    return (
      <Modal open={false} onOpenChange={onClose}>
        <ModalContent />
      </Modal>
    )
  }

  const isReschedule = target.kind === 'reschedule_once'
  const duration = target.session.duration_minutes

  const fetchAvailableSlots = async () => {
    if (!selectedRoomId || !newDate) {
      toast.error(t(ERROR.selectRoomDate))
      return
    }
    setLoadingSlots(true)
    try {
      const res = await fetch(
        `/api/rooms/${selectedRoomId}/availability?date=${newDate}&duration=${duration}`,
      )
      const json = await res.json()
      if (!res.ok) {
        toast.error(json?.error || t('No se pudo consultar disponibilidad.'))
        return
      }
      setAvailableSlots(json.available || [])
      if ((json.available || []).length === 0) {
        toast.error(t(ERROR.noSlots))
      }
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoadingSlots(false)
    }
  }

  const submit = async () => {
    if (reason.trim().length < 5) {
      toast.error(t('Describe brevemente el motivo.'))
      return
    }
    if (isReschedule && (!newDate || !selectedSlot)) {
      toast.error(t('Elige fecha y horario para reagendar.'))
      return
    }
    setLoading(true)
    try {
      const scheduledAt = isReschedule
        ? new Date(`${newDate}T${selectedSlot}:00`).toISOString()
        : undefined

      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: isReschedule
            ? permanent
              ? 'reschedule_permanent'
              : 'reschedule_once'
            : 'cancellation',
          session_id: target.session.id,
          patient_id: target.session.patient?.id || null,
          requester_notes: reason,
          payload_before: {
            scheduled_at: target.session.scheduled_at,
            duration_minutes: duration,
            room: target.session.room?.name ?? null,
          },
          payload_requested: isReschedule
            ? {
                scheduled_at: scheduledAt,
                duration_minutes: duration,
                room_id: selectedRoomId || null,
                room: rooms.find((r) => r.id === selectedRoomId)?.name ?? null,
                permanent,
              }
            : { status: 'cancelled_free' },
        }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo enviar la solicitud.'))
        return
      }
      toast.success(t('Solicitud enviada. Espera la aprobación.'))
      onClose()
      router.refresh()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  const roomOptions = [
    { value: '', label: t(SELECT.noRoom) },
    ...rooms.map((r) => ({ value: r.id, label: r.name })),
  ]

  return (
    <Modal open={true} onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>
            {isReschedule ? t('Solicitar reagendar') : t('Solicitar cancelación')}
          </ModalTitle>
          <ModalDescription>
            {t('{Sesion} actual: {fecha} con {nombre}.', { fecha: formatDateTime(target.session.scheduled_at), nombre: target.session.patient?.preferred_name || '—' })}
          </ModalDescription>
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-3">
            {isReschedule && (
              <>
                <SelectField
                  label={t('{Sala}')}
                  value={selectedRoomId}
                  onValueChange={setSelectedRoomId}
                  options={roomOptions}
                />
                <Input
                  type="date"
                  label={t('Nueva fecha')}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                />
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Clock size={14} />}
                  disabled={!selectedRoomId || !newDate || loadingSlots}
                  onClick={fetchAvailableSlots}
                  loading={loadingSlots}
                >
                  {t('Ver horarios disponibles')}
                </Button>
                {availableSlots.length > 0 && (
                  <div>
                    <p className="text-xs text-brand-muted mb-2">
                      {t('Selecciona un horario disponible:')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {availableSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                            selectedSlot === slot
                              ? 'bg-brand-teal/15 border-brand-teal text-brand-teal font-medium'
                              : 'border-brand-border text-brand-muted hover:border-brand-teal/40'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <SelectField
                  label={t('Tipo de cambio')}
                  value={permanent ? 'permanent' : 'once'}
                  onValueChange={(v) => setPermanent(v === 'permanent')}
                  options={[
                    { value: 'once', label: t('Solo esta vez') },
                    { value: 'permanent', label: t('Permanente (recurrencia)') },
                  ]}
                />
              </>
            )}
            <Textarea
              label={t('Motivo')}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              required
              placeholder={t('Cuéntale a la coordinación por qué necesitas este cambio.')}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {t('Cancelar')}
          </Button>
          <Button onClick={submit} loading={loading}>
            {t('Enviar solicitud')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
