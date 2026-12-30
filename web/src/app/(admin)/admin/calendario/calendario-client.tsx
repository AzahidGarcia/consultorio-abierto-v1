'use client'

import { ERROR, SELECT, SUCCESS } from '@/lib/labels'
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { CalendarPlus, CalendarDays, ChevronLeft, ChevronRight, Loader2, X, Repeat2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter } from '@/components/ui/modal'
import { SessionStatusBadge } from '@/components/shared/status-badge'
import { toast } from '@/components/ui/toast'
import { lunesDeHoyCDMX, sumarDiasAFecha } from '@/lib/domain/tiempo'
import type { CalendarEvent } from '@/types/database'
import { useT } from '@/lib/idiomas/cliente'
import { marca, traducirOpciones } from '@/lib/idiomas/nucleo'
import { Trans } from '@/lib/idiomas/trans'
import type { Idiomas } from '@/lib/idiomas/catalogos'

interface SessionRow {
  id: string
  scheduled_at: string
  status: string
  duration_minutes: number
  recurrence_group_id: string | null
  room: { name: string } | null
  patient: { preferred_name?: string } | null
  therapist: { preferred_name?: string; full_name?: string; color_hex?: string | null } | null
}

interface Room { id: string; name: string; type: string; unlimited_capacity?: boolean }

interface Props {
  sessions: SessionRow[]
  events: CalendarEvent[]
  rooms: Room[]
  isSuperadmin: boolean
  startHour?: number
  endHour?: number
}

interface PatientOption { id: string; preferred_name: string; full_name: string; therapist_id: string; status: string }
interface TherapistOption { id: string; preferred_name: string | null; full_name: string }

const DEFAULT_START_HOUR = 8
const DEFAULT_END_HOUR = 22

function shiftMonday(mondayStr: string, weeks: number): string {
  return sumarDiasAFecha(mondayStr, weeks * 7)
}

/** Texto de la semana mostrada, p. ej. "Sem 12 ene – 17 ene 2026". */
function weekLabel(mondayStr: string, { t, locale }: Idiomas): string {
  const mon = new Date(mondayStr + 'T12:00:00')
  const sat = new Date(sumarDiasAFecha(mondayStr, 5) + 'T12:00:00')
  const monDay = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(mon)
  const satFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(sat)
  return t('Sem {inicio} – {fin}', { inicio: monDay, fin: satFmt })
}

const DURATION_OPTIONS = [
  { value: '50', label: marca('50 min') },
  { value: '60', label: marca('60 min') },
  { value: '90', label: marca('90 min') },
  { value: '120', label: marca('2 horas') },
  { value: '180', label: marca('3 horas') },
  { value: '240', label: marca('4 horas') },
]

// D2: only weekly recurrence exposed in UI. interval_weeks=2 stays valid in schema
// for historical data but la coordinación confirmó que las quincenales se agendan una por una manualmente.
const FREQUENCY_OPTIONS = [
  { value: '1', label: marca('Semanal') },
]

const DAY_NAMES = [marca('Domingo'), marca('Lunes'), marca('Martes'), marca('Miércoles'), marca('Jueves'), marca('Viernes'), marca('Sábado')]

const MX_TZ = 'America/Mexico_City'

function localDateKey(iso: string): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: MX_TZ }).format(new Date(iso))
}

function localHour(iso: string): number {
  return parseInt(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: MX_TZ }).format(new Date(iso)),
    10,
  )
}

export function CalendarioClient({ sessions, events: initial, rooms, isSuperadmin, startHour = DEFAULT_START_HOUR, endHour = DEFAULT_END_HOUR }: Props) {
  const idiomas = useT()
  const { t, tn, locale, formatTime, formatTimeOfDayMx, encabezadoDia } = idiomas
  const HOURS = Array.from({ length: endHour - startHour + 1 }, (_, i) => i + startHour)
  const router = useRouter()
  const [events, setEvents] = React.useState(initial)
  const [showAdd, setShowAdd] = React.useState(false)
  const [showRecurrence, setShowRecurrence] = React.useState(false)
  const [sessionDetail, setSessionDetail] = React.useState<SessionRow | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [deleting, setDeleting] = React.useState<string | null>(null)
  const [loadingSlots, setLoadingSlots] = React.useState(false)
  const [availableSlots, setAvailableSlots] = React.useState<string[]>([])
  // Lunes de la semana actual en hora de CDMX
  const [weekMonday, setWeekMonday] = React.useState<string>(() => lunesDeHoyCDMX())
  const [form, setForm] = React.useState({
    title: '', description: '', is_public: true,
    room_id: '', date: '', slot: '', duration: '60',
  })

  // Recurrence form state
  const [recurrenceForm, setRecurrenceForm] = React.useState({
    patient_id: '', therapist_id: '', first_session_date: '', first_session_time: '10:00',
    interval_weeks: '1', room_id: '', duration: '50',
  })
  const [patients, setPatients] = React.useState<PatientOption[]>([])
  const [therapists, setTherapists] = React.useState<TherapistOption[]>([])
  const [loadingMeta, setLoadingMeta] = React.useState(false)
  const [recurrenceResult, setRecurrenceResult] = React.useState<{
    created: number
    skipped: string[]
    therapist_skipped: string[]
  } | null>(null)
  const [recurrenceSlots, setRecurrenceSlots] = React.useState<string[]>([])
  const [loadingRecurrenceSlots, setLoadingRecurrenceSlots] = React.useState(false)

  // Single-session form state (superadmin only — creates session directly)
  const [showSession, setShowSession] = React.useState(false)
  const [sessionForm, setSessionForm] = React.useState({
    patient_id: '', therapist_id: '', date: '', time: '', duration: '50', room_id: '',
  })
  const [sessionSlots, setSessionSlots] = React.useState<string[]>([])
  const [sessionTherapistBusySlots, setSessionTherapistBusySlots] = React.useState<string[]>([])
  const [loadingSessionSlots, setLoadingSessionSlots] = React.useState(false)
  const [therapistWarn, setTherapistWarn] = React.useState(false)
  const [recurrenceTherapistBusySlots, setRecurrenceTherapistBusySlots] = React.useState<string[]>([])
  const [existingSeriesConflict, setExistingSeriesConflict] = React.useState<{
    id: string; day_of_week: number; time_of_day: string; interval_weeks: number; future_sessions: number; therapist_name: string
  } | null>(null)

  React.useEffect(() => {
    setForm((p) => ({ ...p, slot: '' }))
    setAvailableSlots([])
  }, [form.room_id, form.date])

  // P0-bis: fetch available slots when recurrence date/therapist/room/duration change
  React.useEffect(() => {
    const { first_session_date, therapist_id, room_id, duration } = recurrenceForm
    if (!first_session_date || (!therapist_id && !room_id)) {
      setRecurrenceSlots([])
      setRecurrenceTherapistBusySlots([])
      return
    }
    setLoadingRecurrenceSlots(true)
    const params = new URLSearchParams({ date: first_session_date, duration })
    if (therapist_id) params.set('therapist_id', therapist_id)
    if (room_id) params.set('room_id', room_id)
    fetch(`/api/availability?${params}`)
      .then((r) => r.json())
      .then((j) => {
        setRecurrenceSlots(Array.isArray(j.available) ? j.available : [])
        setRecurrenceTherapistBusySlots(Array.isArray(j.therapist_busy) ? j.therapist_busy : [])
      })
      .catch(() => { setRecurrenceSlots([]); setRecurrenceTherapistBusySlots([]) })
      .finally(() => setLoadingRecurrenceSlots(false))
  }, [recurrenceForm.first_session_date, recurrenceForm.therapist_id, recurrenceForm.room_id, recurrenceForm.duration])

  // Load patients & therapists lazily when recurrence or session modal opens
  React.useEffect(() => {
    if ((!showRecurrence && !showSession) || patients.length > 0) return
    setLoadingMeta(true)
    Promise.all([
      fetch('/api/patients').then((r) => r.json()),
      fetch('/api/therapists').then((r) => r.json()),
    ]).then(([pRes, tRes]) => {
      const allPatients: PatientOption[] = Array.isArray(pRes) ? pRes : (pRes.data ?? [])
      setPatients(allPatients.filter((p) => p.status === 'active'))
      setTherapists(Array.isArray(tRes) ? tRes : (tRes.data ?? []))
    }).catch(() => toast.error(t('Error al cargar datos.'))).finally(() => setLoadingMeta(false))
  }, [showRecurrence, showSession, patients.length])

  // Auto-fill therapist when patient changes (recurrence form)
  React.useEffect(() => {
    if (!recurrenceForm.patient_id) return
    const p = patients.find((pt) => pt.id === recurrenceForm.patient_id)
    if (p?.therapist_id) setRecurrenceForm((f) => ({ ...f, therapist_id: p.therapist_id }))
  }, [recurrenceForm.patient_id, patients])

  // Auto-fill therapist when patient changes (single session form)
  React.useEffect(() => {
    if (!sessionForm.patient_id) return
    const p = patients.find((pt) => pt.id === sessionForm.patient_id)
    if (p?.therapist_id) setSessionForm((f) => ({ ...f, therapist_id: p.therapist_id }))
  }, [sessionForm.patient_id, patients])

  // P0-bis: fetch available slots for single-session form
  React.useEffect(() => {
    const { date, therapist_id, room_id, duration } = sessionForm
    if (!date || (!therapist_id && !room_id)) {
      setSessionSlots([])
      setSessionTherapistBusySlots([])
      setTherapistWarn(false)
      return
    }
    setLoadingSessionSlots(true)
    const params = new URLSearchParams({ date, duration })
    if (therapist_id) params.set('therapist_id', therapist_id)
    if (room_id) params.set('room_id', room_id)
    fetch(`/api/availability?${params}`)
      .then((r) => r.json())
      .then((j) => {
        setSessionSlots(Array.isArray(j.available) ? j.available : [])
        setSessionTherapistBusySlots(Array.isArray(j.therapist_busy) ? j.therapist_busy : [])
      })
      .catch(() => { setSessionSlots([]); setSessionTherapistBusySlots([]) })
      .finally(() => setLoadingSessionSlots(false))
  }, [sessionForm.date, sessionForm.therapist_id, sessionForm.room_id, sessionForm.duration])

  const days = React.useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => sumarDiasAFecha(weekMonday, i))
  }, [weekMonday])

  const sessionBySlot = React.useMemo(() => {
    const map = new Map<string, SessionRow>()
    sessions.forEach((s) => {
      const day = localDateKey(s.scheduled_at)
      const hour = localHour(s.scheduled_at)
      map.set(`${day}-${hour}`, s)
    })
    return map
  }, [sessions])

  const eventBySlot = React.useMemo(() => {
    const map = new Map<string, CalendarEvent>()
    events.forEach((e) => {
      const day = localDateKey(e.starts_at)
      const hour = localHour(e.starts_at)
      const key = `${day}-${hour}`
      if (!map.has(key)) map.set(key, e)
    })
    return map
  }, [events])

  const fetchSlots = async () => {
    if (!form.room_id || !form.date) { toast.error(t(ERROR.selectRoomDate)); return }
    setLoadingSlots(true)
    try {
      const res = await fetch(`/api/rooms/${form.room_id}/availability?date=${form.date}&duration=${form.duration}`)
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al consultar disponibilidad.')); return }
      setAvailableSlots(json.available || [])
      if (!json.available?.length) toast.error(t('No hay horarios disponibles ese día.'))
    } catch { toast.error(t('Error de red.'))
    } finally { setLoadingSlots(false) }
  }

  const handleAddEvent = async () => {
    if (!form.title) { toast.error(t('El título es obligatorio.')); return }
    if (form.room_id && !form.slot) { toast.error(t('Selecciona un horario disponible.')); return }
    if (!form.room_id && !form.date) { toast.error(t('Selecciona al menos una fecha.')); return }

    let starts_at: string
    let ends_at: string | null = null

    if (form.room_id && form.slot) {
      starts_at = new Date(`${form.date}T${form.slot}:00`).toISOString()
      ends_at = new Date(new Date(`${form.date}T${form.slot}:00`).getTime() + Number(form.duration) * 60000).toISOString()
    } else {
      starts_at = new Date(`${form.date}T12:00:00`).toISOString()
    }

    setSaving(true)
    try {
      const res = await fetch('/api/events', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: form.title, description: form.description, starts_at, ends_at, is_public: form.is_public }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo crear el evento.')); return }

      if (form.room_id && starts_at && ends_at) {
        await fetch('/api/room-reservations', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ room_id: form.room_id, starts_at, ends_at, purpose: form.title }),
        })
      }

      setEvents((prev) => [...prev, json as CalendarEvent].sort((a, b) => a.starts_at.localeCompare(b.starts_at)))
      toast.success(t('Evento agregado.'))
      setShowAdd(false)
      setForm({ title: '', description: '', is_public: true, room_id: '', date: '', slot: '', duration: '60' })
      setAvailableSlots([])
      router.refresh()
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  const handleDelete = async (id: string) => {
    if (!confirm(t('¿Eliminar este evento?'))) return
    setDeleting(id)
    try {
      const res = await fetch(`/api/events/${id}`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) { toast.error(t('No se pudo eliminar.')); return }
      setEvents((prev) => prev.filter((e) => e.id !== id))
      toast.success(t('Evento eliminado.'))
    } catch { toast.error(t('Error de red.'))
    } finally { setDeleting(null) }
  }

  const handleCreateRecurrence = async () => {
    const { patient_id, therapist_id, first_session_date, first_session_time, interval_weeks, room_id, duration } = recurrenceForm
    if (!patient_id || !therapist_id || !first_session_date || !first_session_time) {
      toast.error(t(ERROR.sessionRequired)); return
    }
    setSaving(true)
    try {
      const first_session_at = new Date(`${first_session_date}T${first_session_time}:00`).toISOString()
      const res = await fetch('/api/sessions/recurrence', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id, therapist_id, first_session_at,
          interval_weeks: Number(interval_weeks),
          room_id: room_id || null,
          duration_minutes: Number(duration),
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        if (json.conflict === 'active_series' && json.existing_series) {
          setExistingSeriesConflict(json.existing_series)
          return
        }
        toast.error(json?.error || t('No se pudo crear la serie.'))
        return
      }
      setRecurrenceResult({
        created: json.created,
        skipped: json.skipped ?? [],
        therapist_skipped: json.therapist_skipped ?? [],
      })
      router.refresh()
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  const handleReplaceAndCreate = async () => {
    const { patient_id, therapist_id, first_session_date, first_session_time, interval_weeks, room_id, duration } = recurrenceForm
    setSaving(true)
    try {
      const first_session_at = new Date(`${first_session_date}T${first_session_time}:00`).toISOString()
      const res = await fetch('/api/sessions/recurrence', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id, therapist_id, first_session_at,
          interval_weeks: Number(interval_weeks),
          room_id: room_id || null,
          duration_minutes: Number(duration),
          replace: true,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo reemplazar la serie.')); return }
      setExistingSeriesConflict(null)
      setRecurrenceResult({ created: json.created, skipped: json.skipped ?? [], therapist_skipped: json.therapist_skipped ?? [] })
      router.refresh()
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  const handleCancelSingleSession = async (session: SessionRow) => {
    if (!confirm(t('¿Cancelar la {sesion} de {nombre} del {fecha}?', { nombre: session.patient?.preferred_name ?? '', fecha: new Date(session.scheduled_at).toLocaleDateString(locale, { timeZone: 'America/Mexico_City' }) }))) return
    try {
      const res = await fetch(`/api/sessions/${session.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled_free' }),
      })
      if (!res.ok) { toast.error(t('No se pudo cancelar.')); return }
      toast.success(t(SUCCESS.sessionCancelled))
      setSessionDetail(null)
      router.refresh()
    } catch { toast.error(t('Error de red.')) }
  }

  const handleCancelSeries = async (session: SessionRow) => {
    if (!session.recurrence_group_id) return
    if (!confirm(t('¿Cancelar TODA la serie futura de {nombre}? Esta acción no se puede deshacer.', { nombre: session.patient?.preferred_name ?? '' }))) return
    try {
      const res = await fetch(`/api/sessions/recurrence/${session.recurrence_group_id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo cancelar la serie.')); return }
      toast.success(t('Serie cancelada: {cancelled} {sesiones} futuras canceladas.', { cancelled: json.cancelled }))
      setSessionDetail(null)
      router.refresh()
    } catch { toast.error(t('Error de red.')) }
  }

  const isWeekend = form.date ? [0, 6].includes(new Date(`${form.date}T12:00:00`).getDay()) : false

  const resetRecurrence = () => {
    setRecurrenceForm({ patient_id: '', therapist_id: '', first_session_date: '', first_session_time: '10:00', interval_weeks: '1', room_id: '', duration: '50' })
    setRecurrenceResult(null)
    setExistingSeriesConflict(null)
    setShowRecurrence(false)
  }

  const resetSession = () => {
    setSessionForm({ patient_id: '', therapist_id: '', date: '', time: '', duration: '50', room_id: '' })
    setSessionSlots([])
    setSessionTherapistBusySlots([])
    setTherapistWarn(false)
    setShowSession(false)
  }

  const handleCreateSession = async () => {
    const { patient_id, therapist_id, date, time, duration, room_id } = sessionForm
    if (!patient_id || !therapist_id || !date || !time) {
      toast.error(t(ERROR.sessionRequired)); return
    }
    setSaving(true)
    try {
      const scheduled_at = new Date(`${date}T${time}:00`).toISOString()
      const res = await fetch('/api/sessions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id, therapist_id, scheduled_at,
          duration_minutes: Number(duration),
          room_id: room_id || null,
          force_therapist: therapistWarn,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo crear la {sesion}.')); return }
      toast.success(t('{Sesion} creada.'))
      resetSession()
      router.refresh()
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* ── Week navigation + action buttons ── */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="ghost" size="sm" leftIcon={<ChevronLeft size={16} />}
            onClick={() => setWeekMonday((w) => shiftMonday(w, -1))}>
            {t('Anterior', undefined, 'semana')}
          </Button>
          <p className="text-sm font-medium text-brand-text text-center sm:min-w-[180px]">
            {weekLabel(weekMonday, idiomas)}
          </p>
          <Button variant="ghost" size="sm" onClick={() => setWeekMonday((w) => shiftMonday(w, 1))}>
            {t('Siguiente', undefined, 'semana')}
            <ChevronRight size={16} className="ml-1 inline-block" />
          </Button>
          <Button variant="outline" size="sm"
            onClick={() => setWeekMonday(lunesDeHoyCDMX())}>
            {t('Hoy')}
          </Button>
        </div>
        {isSuperadmin && (
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" onClick={() => setShowRecurrence(true)} leftIcon={<Repeat2 size={16} />}>
              {t('Agendar recurrente')}
            </Button>
            <Button variant="outline" onClick={() => setShowSession(true)} leftIcon={<CalendarDays size={16} />}>
              {t('Nueva {sesion}')}</Button>
            <Button onClick={() => setShowAdd(true)} leftIcon={<CalendarPlus size={16} />}>
              {t('Agregar evento')}
            </Button>
          </div>
        )}
      </div>

      {/* ── Calendar grid ── */}
      <Card className="border border-brand-border overflow-hidden">
        <div className="grid grid-cols-[60px_repeat(6,1fr)] bg-brand-surface-2 border-b border-brand-border">
          <div className="px-2 py-2 text-[10px] uppercase tracking-wider text-brand-muted text-center border-r border-brand-border">
            {t('Hora')}
          </div>
          {days.map((d) => (
            <div key={d} className="px-2 py-2 text-xs text-center border-r border-brand-border last:border-r-0">
              <span className="block capitalize font-medium text-brand-text">
                {encabezadoDia(d).dia}
              </span>
              <span className="block text-brand-muted text-[10px]">
                {encabezadoDia(d).fecha}
              </span>
            </div>
          ))}
        </div>
        <div className="divide-y divide-brand-border/60">
          {HOURS.map((h) => (
            <div key={h} className="grid grid-cols-[60px_repeat(6,1fr)]">
              <div className="px-2 py-2 text-[10px] text-brand-muted font-mono text-center border-r border-brand-border bg-brand-surface-2/40 flex items-center justify-center">
                {String(h).padStart(2, '0')}:00
              </div>
              {days.map((d) => {
                const key = `${d}-${h}`
                const session = sessionBySlot.get(key)
                const event = eventBySlot.get(key)
                return (
                  <div key={key} className="px-1.5 py-1 border-r border-brand-border last:border-r-0 min-h-[44px]">
                    {session && (
                      <button
                        type="button"
                        onClick={() => isSuperadmin ? setSessionDetail(session) : undefined}
                        className={`w-full text-left rounded-md bg-brand-surface-2/60 border border-brand-border px-1.5 py-1 border-l-[3px] ${isSuperadmin ? 'hover:bg-brand-surface-2 cursor-pointer transition-colors' : 'cursor-default'}`}
                        style={{ borderLeftColor: session.therapist?.color_hex ?? '#64B5F6' }}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-mono" style={{ color: session.therapist?.color_hex ?? '#64B5F6' }}>
                            {formatTime(session.scheduled_at)}
                          </span>
                          <div className="flex items-center gap-0.5">
                            {session.recurrence_group_id && (
                              <Repeat2 size={9} className="text-brand-teal/70" aria-label={t('Recurrente')} />
                            )}
                            <SessionStatusBadge status={session.status} />
                          </div>
                        </div>
                        <p className="text-[11px] font-medium text-brand-text truncate leading-tight mt-0.5">
                          {session.patient?.preferred_name || '—'}
                        </p>
                        <p className="text-[10px] text-brand-muted truncate leading-tight">
                          {session.therapist?.preferred_name || session.therapist?.full_name || '—'}
                          {session.room && ` · ${session.room.name}`}
                        </p>
                      </button>
                    )}
                    {event && (
                      <div className="rounded-md bg-brand-purple/10 border border-brand-purple/30 px-1.5 py-1 mt-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-mono text-brand-purple">
                            {formatTime(event.starts_at)}
                          </span>
                          {isSuperadmin && (
                            <button
                              onClick={() => handleDelete(event.id)}
                              disabled={deleting === event.id}
                              className="p-0.5 rounded text-brand-muted hover:text-brand-red"
                            >
                              {deleting === event.id ? <Loader2 size={10} className="animate-spin" /> : <X size={10} />}
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-brand-text truncate leading-tight mt-0.5">
                          {event.title}
                        </p>
                        {event.is_public && <Badge variant="info" className="text-[9px] px-1 py-0 mt-0.5">{t('Público')}</Badge>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </Card>

      {/* ── Session detail modal (single session or series actions) ── */}
      {sessionDetail && (
        <Modal open onOpenChange={(o) => !o && setSessionDetail(null)}>
          <ModalContent>
            <ModalHeader>
              <ModalTitle>
                {sessionDetail.patient?.preferred_name || t('{Sesion}')}
              </ModalTitle>
              <ModalDescription>
                {new Date(sessionDetail.scheduled_at).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' })}
                {' · '}{formatTime(sessionDetail.scheduled_at)}
                {sessionDetail.room && ` · ${sessionDetail.room.name}`}
              </ModalDescription>
            </ModalHeader>
            <ModalBody>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-brand-muted">{t('Estado')}</span>
                  <SessionStatusBadge status={sessionDetail.status} />
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-brand-muted">{t('{Profesional}')}</span>
                  <span>{sessionDetail.therapist?.preferred_name || sessionDetail.therapist?.full_name || '—'}</span>
                </div>
                {sessionDetail.recurrence_group_id && (
                  <div className="flex items-center gap-1.5 text-xs text-brand-teal mt-1">
                    <Repeat2 size={12} />
                    <span>{t('{Sesion} recurrente')}</span>
                  </div>
                )}
              </div>
            </ModalBody>
            <ModalFooter className="flex-col gap-2">
              {sessionDetail.status === 'scheduled' && (
                <>
                  <Button
                    variant="outline"
                    className="w-full text-brand-red border-brand-red/30 hover:bg-brand-red/10"
                    onClick={() => handleCancelSingleSession(sessionDetail)}
                  >
                    {t('Cancelar esta {sesion}')}</Button>
                  {sessionDetail.recurrence_group_id && (
                    <Button
                      variant="ghost"
                      className="w-full text-brand-muted hover:text-brand-red"
                      onClick={() => handleCancelSeries(sessionDetail)}
                    >
                      {t('Cancelar toda la serie futura')}
                    </Button>
                  )}
                </>
              )}
              <Button variant="ghost" onClick={() => setSessionDetail(null)} className="w-full">
                {t('Cerrar')}
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      )}

      {/* ── Recurrence creation modal ── */}
      <Modal open={showRecurrence} onOpenChange={(o) => !o && resetRecurrence()}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Agendar serie recurrente')}</ModalTitle>
            <ModalDescription>
              {t('Genera hasta 1 año de {sesiones} a partir de la primera fecha.')}
            </ModalDescription>
          </ModalHeader>

          {recurrenceResult ? (
            // ── Result screen ──
            <ModalBody>
              <div className="flex flex-col gap-3">
                <p className="text-sm text-brand-text">
                  <Trans texto={t('<1>{created} {sesiones}</1> agendadas exitosamente.', { created: recurrenceResult.created })} partes={[<span className="font-semibold text-brand-teal" />]} />
                </p>
                {recurrenceResult.skipped.length > 0 && (
                  <div>
                    <p className="text-xs text-brand-muted mb-1">
                      {tn(recurrenceResult.skipped.length, '{n} fecha omitida por conflicto de {sala}:', '{n} fechas omitidas por conflicto de {sala}:')}
                    </p>
                    <ul className="text-xs text-brand-muted space-y-0.5 max-h-24 overflow-y-auto">
                      {recurrenceResult.skipped.map((d) => (
                        <li key={d}>· {new Date(d + 'T12:00:00').toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {recurrenceResult.therapist_skipped.length > 0 && (
                  <div>
                    <p className="text-xs text-brand-orange mb-1">
                      {tn(recurrenceResult.therapist_skipped.length, '{n} fecha omitida por conflicto de {profesional}: revisa y reagenda manualmente:', '{n} fechas omitidas por conflicto de {profesional}: revisa y reagenda manualmente:')}
                    </p>
                    <ul className="text-xs text-brand-orange space-y-0.5 max-h-24 overflow-y-auto">
                      {recurrenceResult.therapist_skipped.map((d) => (
                        <li key={d}>· {new Date(d + 'T12:00:00').toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </ModalBody>
          ) : existingSeriesConflict ? (
            // ── Conflict / replace confirmation screen ──
            <ModalBody>
              <div className="flex flex-col gap-4">
                <div className="rounded-lg border border-brand-red/40 bg-brand-red/5 p-4">
                  <p className="text-xs uppercase tracking-wide text-brand-red font-semibold mb-3">{t('Serie existente — se cancelará')}</p>
                  <div className="text-sm space-y-1.5">
                    <p><span className="text-brand-muted">{t('Día y hora:')}</span> <strong>{t(DAY_NAMES[existingSeriesConflict.day_of_week])} {formatTimeOfDayMx(existingSeriesConflict.time_of_day)}</strong></p>
                    <p><span className="text-brand-muted">{t('{Profesional}')}:</span> <strong>{existingSeriesConflict.therapist_name || '—'}</strong></p>
                    <p><span className="text-brand-muted">{t('Frecuencia:')}</span> <strong>{existingSeriesConflict.interval_weeks === 1 ? t('Semanal') : t('Quincenal')}</strong></p>
                    <p><span className="text-brand-muted">{t('{Sesiones} futuras a cancelar:')}</span> <strong className="text-brand-red">{existingSeriesConflict.future_sessions}</strong></p>
                  </div>
                </div>
                <div className="rounded-lg border border-brand-teal/40 bg-brand-teal/5 p-4">
                  <p className="text-xs uppercase tracking-wide text-brand-teal font-semibold mb-3">{t('Nueva serie')}</p>
                  <div className="text-sm space-y-1.5">
                    <p><span className="text-brand-muted">{t('Primera {sesion}:')}</span> <strong>
                      {recurrenceForm.first_session_date
                        ? new Date(`${recurrenceForm.first_session_date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
                        : '—'}
                      {recurrenceForm.first_session_time ? ` ${recurrenceForm.first_session_time}` : ''}
                    </strong></p>
                    <p><span className="text-brand-muted">{t('Frecuencia:')}</span> <strong>{recurrenceForm.interval_weeks === '1' ? t('Semanal') : t('Quincenal')}</strong></p>
                    <p><span className="text-brand-muted">{t('{Sesiones} a crear (aprox.):')}</span> <strong className="text-brand-teal">{Math.floor(52 / Number(recurrenceForm.interval_weeks))}</strong></p>
                  </div>
                </div>
                <p className="text-xs text-brand-muted">{t('Al confirmar, la serie existente se cancela y la nueva se crea en una sola operación. Esta acción no se puede deshacer.')}</p>
              </div>
            </ModalBody>
          ) : (
            // ── Form ──
            <ModalBody className="flex flex-col gap-3">
              {loadingMeta ? (
                <div className="flex justify-center py-6">
                  <Loader2 size={24} className="animate-spin text-brand-teal" />
                </div>
              ) : (
                <>
                  <SelectField
                    label={t('{Persona} *')}
                    value={recurrenceForm.patient_id}
                    onValueChange={(v) => setRecurrenceForm((f) => ({ ...f, patient_id: v }))}
                    options={patients.map((p) => ({ value: p.id, label: `${p.preferred_name} (${p.full_name})` }))}
                    placeholder={t('Selecciona {persona}…')}
                  />
                  <SelectField
                    label={t('{Profesional} *')}
                    value={recurrenceForm.therapist_id}
                    onValueChange={(v) => setRecurrenceForm((f) => ({ ...f, therapist_id: v }))}
                    options={therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name }))}
                    placeholder={t(SELECT.selectTherapist)}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label={t('Primera {sesion} *')}
                      type="date"
                      value={recurrenceForm.first_session_date}
                      onChange={(e) => setRecurrenceForm((f) => ({
                        ...f,
                        first_session_date: e.target.value,
                        first_session_time: '',
                      }))}
                    />
                    {/* P0-bis: show available + therapist-busy slots with markers */}
                    {loadingRecurrenceSlots ? (
                      <div className="flex items-end pb-2">
                        <Loader2 size={16} className="animate-spin text-brand-muted" />
                        <span className="text-xs text-brand-muted ml-2">{t('Cargando horarios…')}</span>
                      </div>
                    ) : (recurrenceSlots.length > 0 || recurrenceTherapistBusySlots.length > 0) ? (
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-medium text-brand-muted">{t('Hora disponible *')}</span>
                        <div className="flex flex-wrap gap-1.5">
                          {recurrenceSlots.map((s) => (
                            <button key={s} type="button"
                              onClick={() => setRecurrenceForm((f) => ({ ...f, first_session_time: s }))}
                              className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                                recurrenceForm.first_session_time === s
                                  ? 'bg-brand-teal/15 border-brand-teal text-brand-teal font-semibold'
                                  : 'border-brand-border text-brand-muted hover:border-brand-teal/40'
                              }`}>{s}</button>
                          ))}
                          {recurrenceTherapistBusySlots.map((s) => (
                            <button key={s} type="button"
                              onClick={() => setRecurrenceForm((f) => ({ ...f, first_session_time: s }))}
                              className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                                recurrenceForm.first_session_time === s
                                  ? 'bg-brand-orange/15 border-brand-orange text-brand-orange font-semibold'
                                  : 'border-brand-orange/40 text-brand-orange/70 hover:border-brand-orange'
                              }`}
                              title={t('{Profesional} con otra cita a esa hora: las instancias en conflicto se omiten de la serie')}
                            >{s} ⚠</button>
                          ))}
                        </div>
                        <p className="text-xs text-brand-muted mt-1">
                          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-brand-teal/20 border border-brand-teal mr-1" />{t('libre·')}
                          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-brand-orange/20 border border-brand-orange mx-1" />{t('{profesional} con otra cita en otro lugar (esas fechas se omiten)')}
                        </p>
                        {recurrenceTherapistBusySlots.includes(recurrenceForm.first_session_time) && (
                          <p className="text-xs text-brand-orange mt-0.5">
                            {t('{Profesional} con otra cita a esa hora: las fechas con conflicto se omitirán de la serie.')}
                          </p>
                        )}
                      </div>
                    ) : recurrenceForm.first_session_date && !recurrenceForm.therapist_id && !recurrenceForm.room_id ? (
                      <Input
                        label={t('Hora *')}
                        type="time"
                        value={recurrenceForm.first_session_time}
                        onChange={(e) => setRecurrenceForm((f) => ({ ...f, first_session_time: e.target.value }))}
                      />
                    ) : recurrenceForm.first_session_date ? (
                      <div className="flex items-end pb-2">
                        <p className="text-xs text-brand-orange">{t('Sin horarios disponibles ese día.')}</p>
                      </div>
                    ) : null}
                  </div>
                  <SelectField
                    label={t('Frecuencia')}
                    value={recurrenceForm.interval_weeks}
                    onValueChange={(v) => setRecurrenceForm((f) => ({ ...f, interval_weeks: v }))}
                    options={traducirOpciones(t, FREQUENCY_OPTIONS)}
                  />
                  <SelectField
                    label={t('Duración')}
                    value={recurrenceForm.duration}
                    onValueChange={(v) => setRecurrenceForm((f) => ({ ...f, duration: v }))}
                    options={traducirOpciones(t, DURATION_OPTIONS)}
                  />
                  <SelectField
                    label={t('{Sala} (opcional)')}
                    value={recurrenceForm.room_id}
                    onValueChange={(v) => setRecurrenceForm((f) => ({ ...f, room_id: v }))}
                    options={[{ value: '', label: t(SELECT.noRoom) }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]}
                  />
                  {recurrenceForm.first_session_date && recurrenceForm.first_session_time && (
                    <p className="text-xs text-brand-muted bg-brand-surface-2 rounded-md px-3 py-2">
                      <Trans
                        texto={t('Se generarán <1>{n}</1> {sesiones} semanales hasta aprox. <2>{fecha}</2>. Las fechas con conflicto se omiten y se listan al final.', {
                          n: 52,
                          fecha: new Date(new Date(`${recurrenceForm.first_session_date}T12:00:00`).getTime() + 52 * 7 * 86400000)
                            .toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }),
                        })}
                        partes={[<strong />, <strong />]}
                      />
                    </p>
                  )}
                </>
              )}
            </ModalBody>
          )}

          <ModalFooter>
            <Button variant="ghost" onClick={existingSeriesConflict ? () => setExistingSeriesConflict(null) : resetRecurrence}>
              {recurrenceResult ? t('Cerrar') : existingSeriesConflict ? t('Volver') : t('Cancelar')}
            </Button>
            {!recurrenceResult && !existingSeriesConflict && (
              <Button onClick={handleCreateRecurrence} loading={saving}>
                {t('Agendar serie')}
              </Button>
            )}
            {existingSeriesConflict && (
              <Button
                onClick={handleReplaceAndCreate}
                loading={saving}
                className="bg-brand-red hover:bg-brand-red/90 text-white"
              >
                {t('Reemplazar y crear')}
              </Button>
            )}
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* ── Single session creation modal (superadmin only) ── */}
      <Modal open={showSession} onOpenChange={(o) => !o && resetSession()}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Nueva {sesion} individual')}</ModalTitle>
            <ModalDescription>
              {t('Crea una {sesion} única directamente en el sistema.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            {loadingMeta ? (
              <div className="flex justify-center py-6">
                <Loader2 size={24} className="animate-spin text-brand-teal" />
              </div>
            ) : (
              <>
                <SelectField
                  label={t('{Persona} *')}
                  value={sessionForm.patient_id}
                  onValueChange={(v) => setSessionForm((f) => ({ ...f, patient_id: v }))}
                  options={patients.map((p) => ({ value: p.id, label: `${p.preferred_name} (${p.full_name})` }))}
                  placeholder={t('Selecciona {persona}…')}
                />
                <SelectField
                  label={t('{Profesional} *')}
                  value={sessionForm.therapist_id}
                  onValueChange={(v) => setSessionForm((f) => ({ ...f, therapist_id: v }))}
                  options={therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name }))}
                  placeholder={t(SELECT.selectTherapist)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label={t('Fecha *')}
                    type="date"
                    value={sessionForm.date}
                    onChange={(e) => setSessionForm((f) => ({ ...f, date: e.target.value, time: '' }))}
                  />
                  {loadingSessionSlots ? (
                    <div className="flex items-end pb-2">
                      <Loader2 size={16} className="animate-spin text-brand-muted" />
                      <span className="text-xs text-brand-muted ml-2">{t('Cargando horarios…')}</span>
                    </div>
                  ) : (sessionSlots.length > 0 || sessionTherapistBusySlots.length > 0) ? (
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-medium text-brand-muted">{t('Hora disponible *')}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {sessionSlots.map((s) => (
                          <button key={s} type="button"
                            onClick={() => { setSessionForm((f) => ({ ...f, time: s })); setTherapistWarn(false) }}
                            className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                              sessionForm.time === s
                                ? 'bg-brand-teal/15 border-brand-teal text-brand-teal font-semibold'
                                : 'border-brand-border text-brand-muted hover:border-brand-teal/40'
                            }`}>{s}</button>
                        ))}
                        {sessionTherapistBusySlots.map((s) => (
                          <button key={s} type="button"
                            onClick={() => { setSessionForm((f) => ({ ...f, time: s })); setTherapistWarn(true) }}
                            className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                              sessionForm.time === s
                                ? 'bg-brand-orange/15 border-brand-orange text-brand-orange font-semibold'
                                : 'border-brand-orange/40 text-brand-orange/70 hover:border-brand-orange'
                            }`}
                            title={t('{Profesional} con otra cita a esta hora: se pedirá confirmación')}
                          >{s} ⚠</button>
                        ))}
                      </div>
                    </div>
                  ) : sessionForm.date && !sessionForm.therapist_id && !sessionForm.room_id ? (
                    <Input
                      label={t('Hora *')}
                      type="time"
                      value={sessionForm.time}
                      onChange={(e) => setSessionForm((f) => ({ ...f, time: e.target.value }))}
                    />
                  ) : sessionForm.date ? (
                    <div className="flex items-end pb-2">
                      <p className="text-xs text-brand-orange">{t('Sin horarios disponibles ese día.')}</p>
                    </div>
                  ) : null}
                </div>
                <SelectField
                  label={t('Duración')}
                  value={sessionForm.duration}
                  onValueChange={(v) => setSessionForm((f) => ({ ...f, duration: v }))}
                  options={traducirOpciones(t, DURATION_OPTIONS)}
                />
                <SelectField
                  label={t('{Sala} (opcional)')}
                  value={sessionForm.room_id}
                  onValueChange={(v) => setSessionForm((f) => ({ ...f, room_id: v }))}
                  options={[{ value: '', label: t(SELECT.noRoom) }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]}
                />
                {therapistWarn && (
                  <div className="rounded-md bg-brand-orange/10 border border-brand-orange/30 px-3 py-2">
                    <p className="text-xs text-brand-orange font-medium">
                      {t('{Profesional} con otra cita a esa hora. ¿Confirmar de todas formas?')}
                    </p>
                    <p className="text-xs text-brand-muted mt-0.5">
                      {t('{Profesional} ya tiene otra {sesion} a esa hora. Al crear esta, quedará con dos {sesiones} simultáneas.')}
                    </p>
                  </div>
                )}
              </>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={resetSession}>{t('Cancelar')}</Button>
            <Button
              onClick={handleCreateSession}
              loading={saving}
              className={therapistWarn ? 'bg-brand-orange hover:bg-brand-orange/90 text-white' : ''}
            >
              {therapistWarn ? t('Confirmar de todas formas') : t('Crear {sesion}')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* ── New event modal ── */}
      <Modal open={showAdd} onOpenChange={(o) => { if (!o) { setShowAdd(false); setAvailableSlots([]) } }}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Nuevo evento')}</ModalTitle>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-4">
            <Input label={t('Título *')} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
            <Textarea label={t('Descripción')} value={form.description} rows={2} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />

            <div className="border-t border-brand-border pt-3">
              <p className="text-xs text-brand-muted mb-2">{t('{Sala} (opcional, si se necesita un lugar específico)')}</p>
              <SelectField
                label={t('{Sala}')}
                value={form.room_id}
                onValueChange={(v) => setForm((p) => ({ ...p, room_id: v }))}
                options={[{ value: '', label: t(SELECT.noRoomSpecific) }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]}
              />
            </div>

            {form.room_id ? (
              <>
                <SelectField
                  label={t('Duración')}
                  value={form.duration}
                  onValueChange={(v) => setForm((p) => ({ ...p, duration: v, slot: '' }))}
                  options={traducirOpciones(t, DURATION_OPTIONS)}
                />
                <Input type="date" label={t('Fecha *')} value={form.date}
                  onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
                <Button variant="outline" size="sm"
                  disabled={!form.room_id || !form.date || loadingSlots}
                  onClick={fetchSlots} loading={loadingSlots}>
                  {t('Ver horarios disponibles')}
                </Button>
                {availableSlots.length > 0 && (
                  <div>
                    <p className="text-xs text-brand-muted mb-2">
                      {isWeekend ? t('Selecciona horario (Sáb–Dom: 10:00–15:00):') : t('Selecciona horario (Lun–Vie: 10:00–20:00):')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {availableSlots.map((slot) => (
                        <button key={slot} type="button"
                          onClick={() => setForm((p) => ({ ...p, slot }))}
                          className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                            form.slot === slot
                              ? 'bg-brand-teal/15 border-brand-teal text-brand-teal font-medium'
                              : 'border-brand-border text-brand-muted hover:border-brand-teal/40'
                          }`}>
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <Input type="date" label={t('Fecha *')} value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
            )}

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.is_public}
                onChange={(e) => setForm((p) => ({ ...p, is_public: e.target.checked }))}
                className="rounded border-brand-border" />
              <span>{t('Mostrar en página web pública')}</span>
            </label>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => { setShowAdd(false); setAvailableSlots([]) }}>{t('Cancelar')}</Button>
            <Button onClick={handleAddEvent} disabled={saving}
              leftIcon={saving ? <Loader2 size={16} className="animate-spin" /> : <CalendarPlus size={16} />}>
              {saving ? t('Guardando…') : t('Agregar')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}
