'use client'

import { ACTION, SELECT, SUCCESS } from '@/lib/labels'
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, CalendarPlus, Loader2, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter,
} from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { horaCDMX } from '@/lib/domain/tiempo'
import { useT } from '@/lib/idiomas/cliente'
import { marca, traducirOpciones } from '@/lib/idiomas/nucleo'

interface Room { id: string; name: string; type: string; unlimited_capacity: boolean }
interface Session {
  id: string; scheduled_at: string; duration_minutes: number; status: string; room_id: string
  patient: { preferred_name?: string } | null
  therapist: { preferred_name?: string; full_name?: string } | null
}
interface Reservation {
  id: string; room_id: string; starts_at: string; ends_at: string; purpose: string
}
interface Therapist { id: string; preferred_name: string | null; full_name: string }

interface Props {
  viewDate: string
  rooms: Room[]
  sessions: Session[]
  reservations: Reservation[]
  therapists: Therapist[]
  isSuperadmin: boolean
  startHour?: number
  endHour?: number
}

const DURATION_OPTIONS = [
  { value: '50', label: marca('50 min ({sesion} estándar)') },
  { value: '60', label: marca('60 min') },
  { value: '90', label: marca('90 min') },
  { value: '120', label: marca('2 horas') },
  { value: '180', label: marca('3 horas') },
  { value: '240', label: marca('4 horas') },
  { value: '360', label: marca('6 horas') },
  { value: '480', label: marca('8 horas') },
]

const EMPTY_FORM = { room_id: '', date: '', slot: '', duration: '50', purpose: '', requester_notes: '' }

function shiftDate(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00')
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

type SlotCell =
  | { type: 'session'; label: string; detail?: string; isStart: boolean }
  | { type: 'reservation'; label: string; isStart: boolean }

export function ConsultoriosClient({
  viewDate, rooms: initialRooms, sessions, reservations: initial, therapists, isSuperadmin,
  startHour = 8, endHour = 22,
}: Props) {
  const { t, locale } = useT()
  const HOURS = Array.from({ length: endHour - startHour + 1 }, (_, i) => i + startHour)
  const router = useRouter()
  const [rooms, setRooms] = React.useState(initialRooms)
  const [reservations, setReservations] = React.useState(initial)
  const [showReserve, setShowReserve] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [loadingSlots, setLoadingSlots] = React.useState(false)
  const [availableSlots, setAvailableSlots] = React.useState<string[]>([])
  const [form, setForm] = React.useState(EMPTY_FORM)
  const [togglingRoom, setTogglingRoom] = React.useState<string | null>(null)

  const toggleUnlimitedCapacity = async (roomId: string, current: boolean) => {
    setTogglingRoom(roomId)
    try {
      const res = await fetch(`/api/rooms/${roomId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unlimited_capacity: !current }),
      })
      if (!res.ok) { toast.error(t('No se pudo actualizar.')); return }
      setRooms((prev) => prev.map((r) => r.id === roomId ? { ...r, unlimited_capacity: !current } : r))
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setTogglingRoom(null)
    }
  }

  React.useEffect(() => {
    setForm((p) => ({ ...p, slot: '' }))
    setAvailableSlots([])
  }, [form.room_id, form.date])

  const dayLabel = new Intl.DateTimeFormat(locale, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date(viewDate + 'T12:00:00'))

  // Map: "roomId-hour" → SlotCell
  const slotMap = React.useMemo(() => {
    const map = new Map<string, SlotCell>()
    sessions.forEach((s) => {
      if (!s.room_id) return
      const d = new Date(s.scheduled_at)
      const startH = horaCDMX(d)
      const spanH = Math.ceil(s.duration_minutes / 60)
      for (let h = startH; h < startH + spanH; h++) {
        const key = `${s.room_id}-${h}`
        if (!map.has(key)) {
          map.set(key, {
            type: 'session',
            isStart: h === startH,
            label: isSuperadmin
              ? `${s.patient?.preferred_name || '—'} · ${s.therapist?.preferred_name || s.therapist?.full_name || '—'}`
              : t('Ocupado'),
            detail: h === startH ? t('{duration_minutes} min', { duration_minutes: s.duration_minutes }) : undefined,
          })
        }
      }
    })
    reservations.forEach((r) => {
      const startD = new Date(r.starts_at)
      const endD = new Date(r.ends_at)
      const startH = horaCDMX(startD)
      const durationH = Math.ceil((endD.getTime() - startD.getTime()) / 3600000)
      for (let h = startH; h < startH + durationH; h++) {
        const key = `${r.room_id}-${h}`
        if (!map.has(key)) {
          map.set(key, { type: 'reservation', label: r.purpose, isStart: h === startH })
        }
      }
    })
    return map
  }, [sessions, reservations, isSuperadmin])

  const openWithSlot = (roomId: string, hour: number) => {
    const slotStr = `${String(hour).padStart(2, '0')}:00`
    setForm({ ...EMPTY_FORM, room_id: roomId, date: viewDate, slot: slotStr })
    setAvailableSlots([slotStr])
    setShowReserve(true)
  }

  const openEmpty = () => {
    setForm({ ...EMPTY_FORM, date: viewDate })
    setAvailableSlots([])
    setShowReserve(true)
  }

  const closeModal = () => {
    setShowReserve(false)
    setAvailableSlots([])
    setForm(EMPTY_FORM)
  }

  const fetchSlots = async () => {
    if (!form.room_id || !form.date) { toast.error(t('Selecciona espacio y fecha primero.')); return }
    setLoadingSlots(true)
    try {
      const res = await fetch(`/api/rooms/${form.room_id}/availability?date=${form.date}&duration=${form.duration}`)
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al consultar disponibilidad.')); return }
      setAvailableSlots(json.available || [])
      if (!json.available?.length) toast.error(t('No hay horarios disponibles ese día.'))
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoadingSlots(false)
    }
  }

  const handleReserve = async () => {
    if (!form.room_id || !form.date || !form.slot || !form.purpose) {
      toast.error(t('Completa todos los campos obligatorios.'))
      return
    }
    setSaving(true)
    try {
      const starts_at = new Date(`${form.date}T${form.slot}:00`).toISOString()
      const ends_at = new Date(
        new Date(`${form.date}T${form.slot}:00`).getTime() + Number(form.duration) * 60000,
      ).toISOString()
      const res = await fetch('/api/room-reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_id: form.room_id,
          starts_at,
          ends_at,
          purpose: form.purpose,
          requester_notes: form.requester_notes || undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo reservar.')); return }
      if (isSuperadmin) {
        setReservations((prev) => [...prev, json])
        toast.success(t(SUCCESS.roomReserved))
      } else {
        toast.success(t('Solicitud enviada — pendiente de aprobación.'))
      }
      closeModal()
      router.refresh()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setSaving(false)
    }
  }

  const roomTypeLabel = (type: string) =>
    // El valor guardado sigue siendo 'consultorio'; lo que se muestra sale del nicho
    type === 'sala_juntas' ? t('Sala de juntas') : type === 'otros' ? t('Otro') : t('{Sala}')

  const roomTypeBadge = (type: string) =>
    type === 'sala_juntas' ? 'purple' : type === 'otros' ? 'orange' : ('teal' as const)

  const selectedRoom = rooms.find((r) => r.id === form.room_id)

  return (
    <div className="flex flex-col gap-4">
      {/* Date navigation */}
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<ChevronLeft size={16} />}
          onClick={() => router.push(`?date=${shiftDate(viewDate, -1)}`)}
        >
          {t('Anterior')}
        </Button>
        <p className="text-sm font-medium text-brand-text capitalize text-center">{dayLabel}</p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`?date=${shiftDate(viewDate, 1)}`)}
        >
          {t('Siguiente')}
          <ChevronRight size={16} className="ml-1 inline-block" />
        </Button>
      </div>

      {/* Reserve button */}
      <div className="flex justify-end">
        <Button onClick={openEmpty} leftIcon={<CalendarPlus size={16} />}>
          {isSuperadmin ? t(ACTION.reserveRoom) : t(ACTION.requestReserve)}
        </Button>
      </div>

      {/* Calendar grid */}
      <div className="overflow-x-auto overscroll-x-contain rounded-xl border border-brand-border">
        <table className="w-full border-collapse" style={{ minWidth: `${180 + rooms.length * 140}px` }}>
          <thead>
            <tr className="border-b border-brand-border bg-brand-surface-2">
              <th className="w-16 px-3 py-2 text-left text-xs text-brand-muted font-medium sticky left-0 bg-brand-surface-2 z-10">
                {t('Hora')}
              </th>
              {rooms.map((r) => (
                <th key={r.id} className="px-3 py-2 text-left">
                  <span className="text-xs font-semibold text-brand-text">{r.name}</span>
                  <Badge
                    variant={roomTypeBadge(r.type)}
                    className="ml-1.5 text-[10px] px-1 py-0"
                  >
                    {roomTypeLabel(r.type)}
                  </Badge>
                  {r.unlimited_capacity && (
                    <Badge variant="info" className="ml-1 text-[10px] px-1 py-0">{t('Ilimitado')}</Badge>
                  )}
                  {isSuperadmin && (
                    <button
                      type="button"
                      disabled={togglingRoom === r.id}
                      onClick={() => toggleUnlimitedCapacity(r.id, r.unlimited_capacity)}
                      className="ml-1.5 text-[10px] text-brand-muted underline hover:text-brand-teal transition-colors disabled:opacity-50"
                      title={r.unlimited_capacity ? t('Quitar capacidad ilimitada') : t('Marcar como capacidad ilimitada')}
                    >
                      {togglingRoom === r.id ? '…' : r.unlimited_capacity ? '⊖' : '⊕'}
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HOURS.map((h) => (
              <tr key={h} className="border-b border-brand-border/40 last:border-b-0">
                <td className="px-3 py-2 text-xs text-brand-muted font-mono sticky left-0 bg-brand-surface z-10">
                  {String(h).padStart(2, '0')}:00
                </td>
                {rooms.map((r) => {
                  const cell = slotMap.get(`${r.id}-${h}`)

                  if (cell?.type === 'session') {
                    return (
                      <td
                        key={r.id}
                        className="px-3 py-2 bg-brand-teal/10 border-l border-brand-border/30"
                      >
                        {cell.isStart ? (
                          <>
                            <p className="text-xs font-medium text-brand-text leading-snug">
                              {cell.label}
                            </p>
                            {cell.detail && (
                              <p className="text-[10px] text-brand-muted">{cell.detail}</p>
                            )}
                          </>
                        ) : (
                          <p className="text-[10px] text-brand-muted">{t('↕ continúa')}</p>
                        )}
                      </td>
                    )
                  }

                  if (cell?.type === 'reservation') {
                    return (
                      <td
                        key={r.id}
                        className="px-3 py-2 bg-brand-orange/10 border-l border-brand-border/30"
                      >
                        {cell.isStart ? (
                          <p className="text-xs font-medium text-brand-text leading-snug truncate max-w-[120px]">
                            {cell.label}
                          </p>
                        ) : (
                          <p className="text-[10px] text-brand-muted">{t('↕ continúa')}</p>
                        )}
                      </td>
                    )
                  }

                  return (
                    <td
                      key={r.id}
                      className="px-3 py-1.5 border-l border-brand-border/30 group"
                    >
                      <button
                        type="button"
                        onClick={() => openWithSlot(r.id, h)}
                        className="w-full h-7 flex items-center justify-center rounded-md text-brand-border hover:bg-brand-teal/10 hover:text-brand-teal transition-colors"
                        title={t('Reservar {nombre} a las {hora}:00', { nombre: r.name, hora: String(h).padStart(2, '0') })}
                      >
                        <Plus size={13} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-brand-muted px-1">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-brand-teal/30" /> {t('{Sesion}')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-brand-orange/30" />{' '}{t('Reserva')}
        </span>
        <span className="flex items-center gap-1.5">
          <Plus size={10} />{' '}{t('Click para reservar')}
        </span>
      </div>

      {/* Reserve modal */}
      <Modal open={showReserve} onOpenChange={(o) => { if (!o) closeModal() }}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>
              {isSuperadmin ? t(ACTION.reserveRoom) : t(ACTION.requestReserveRoom)}
            </ModalTitle>
            <ModalDescription>
              {isSuperadmin
                ? t('Se asignará directamente.')
                : t('Se enviará a aprobación de coordinación.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <SelectField
              label={t('{Sala} *')}
              value={form.room_id}
              onValueChange={(v) => setForm((p) => ({ ...p, room_id: v }))}
              options={[
                { value: '', label: t(SELECT.selectRoom) },
                ...rooms.map((r) => ({ value: r.id, label: r.name })),
              ]}
            />
            <Input
              label={t('Motivo/uso *')}
              value={form.purpose}
              placeholder={t('ej: Reunión de equipo, Supervisión, etc.')}
              onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
            />
            <SelectField
              label={t('Duración')}
              value={form.duration}
              onValueChange={(v) => setForm((p) => ({ ...p, duration: v, slot: '' }))}
              options={traducirOpciones(t, DURATION_OPTIONS)}
            />
            <Input
              type="date"
              label={t('Fecha *')}
              value={form.date}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
            />
            {availableSlots.length === 0 ? (
              <Button
                variant="outline"
                size="sm"
                disabled={!form.room_id || !form.date || loadingSlots}
                onClick={fetchSlots}
                loading={loadingSlots}
              >
                {t('Ver horarios disponibles')}
              </Button>
            ) : null}
            {availableSlots.length > 0 && (
              <div>
                <p className="text-xs text-brand-muted mb-2">
                  {availableSlots.length === 1 && form.slot
                    ? t('Horario preseleccionado:')
                    : t('Selecciona horario de inicio:')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, slot }))}
                      className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                        form.slot === slot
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
            {form.slot && (
              <p className="text-xs text-brand-teal font-medium">
                Horario:{' '}
                {form.slot}
                {' '}–{' '}
                {(() => {
                  const end = new Date(`2000-01-01T${form.slot}:00`)
                  end.setMinutes(end.getMinutes() + Number(form.duration))
                  return end.toTimeString().slice(0, 5)
                })()}
                {selectedRoom && <> · {selectedRoom.name}</>}
              </p>
            )}
            {!isSuperadmin && (
              <Input
                label={t('Notas adicionales')}
                value={form.requester_notes}
                onChange={(e) => setForm((p) => ({ ...p, requester_notes: e.target.value }))}
              />
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={closeModal}>
              {t('Cancelar')}
            </Button>
            <Button
              onClick={handleReserve}
              disabled={saving}
              leftIcon={saving ? <Loader2 size={16} className="animate-spin" /> : <CalendarPlus size={16} />}
            >
              {saving ? t('Enviando…') : isSuperadmin ? t('Reservar') : t('Enviar solicitud')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}
