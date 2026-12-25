'use client'

import { ERROR, SELECT } from '@/lib/labels'
import * as React from 'react'
import { Plus, Loader2, Calendar } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'

interface Room { id: string; name: string; type: string }

interface PrivateSession {
  id: string
  scheduled_at: string
  duration_minutes: number
  session_type: string
  event_notes: string | null
  room: { name: string } | null
}

interface Props {
  rooms: Room[]
  initialSessions: PrivateSession[]
  therapistId: string
}

const DAY_FMT = new Intl.DateTimeFormat(locale, { weekday: 'long', day: '2-digit', month: 'long', timeZone: 'America/Mexico_City' })
const HOUR_FMT = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City' })

export function PrivateSessionsClient({ rooms, initialSessions, therapistId }: Props) {
  const { t } = useT()
  const [sessions] = React.useState(initialSessions)
  const [showAdd, setShowAdd] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [loadingSlots, setLoadingSlots] = React.useState(false)
  const [availableSlots, setAvailableSlots] = React.useState<string[]>([])
  const [form, setForm] = React.useState({
    room_id: '',
    date: '',
    slot: '',
    duration: '50',
    session_type: 'private' as 'private' | 'special_event',
    event_notes: '',
    requester_notes: '',
  })

  React.useEffect(() => {
    setForm((p) => ({ ...p, slot: '' }))
    setAvailableSlots([])
  }, [form.room_id, form.date])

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

  const handleSave = async () => {
    if (!form.room_id || !form.date || !form.slot) {
      toast.error(t('Selecciona {sala}, fecha y horario.'))
      return
    }
    if (form.session_type === 'special_event' && !form.event_notes.trim()) {
      toast.error(t('Describe el evento especial.'))
      return
    }
    if (!form.requester_notes.trim() || form.requester_notes.trim().length < 5) {
      toast.error(t('Agrega una nota explicando el motivo (mín. 5 caracteres).'))
      return
    }
    setSaving(true)
    try {
      const scheduled_at = new Date(`${form.date}T${form.slot}:00`).toISOString()
      const room = rooms.find((r) => r.id === form.room_id)
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'private_session_request',
          payload_requested: {
            therapist_id: therapistId,
            room_id: form.room_id,
            room_name: room?.name ?? '',
            scheduled_at,
            duration_minutes: Number(form.duration),
            session_type: form.session_type,
            event_notes: form.event_notes || null,
          },
          requester_notes: form.requester_notes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo enviar la solicitud.')); return }
      toast.success(t('Solicitud enviada a coordinación — pendiente de aprobación.'))
      setShowAdd(false)
      setForm({ room_id: '', date: '', slot: '', duration: '50', session_type: 'private', event_notes: '', requester_notes: '' })
      setAvailableSlots([])
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  const roomOptions = [
    { value: '', label: t(SELECT.selectRoom) },
    ...rooms.map((r) => ({ value: r.id, label: r.name })),
  ]

  const isWeekend = form.date
    ? [0, 6].includes(new Date(`${form.date}T12:00:00`).getDay())
    : false

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-titulos text-lg font-semibold text-brand-text">{t('{Sesiones} privadas')}</h2>
          <p className="text-xs text-brand-muted mt-0.5">
            {t('{Personas} propios, fuera de la {organizacion}. Requieren aprobación de coordinación: solo se reserva {sala} y horario.')}
          </p>
        </div>
        <Button onClick={() => setShowAdd(true)} leftIcon={<Plus size={16} />} size="sm">
          {t('Solicitar {sesion}')}</Button>
      </div>

      {sessions.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-brand-muted text-sm">
            {t('No hay {sesiones} privadas registradas.')}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 stagger-list">
          {sessions.map((s) => (
            <Card key={s.id} className="card-lift border border-brand-border hover:border-brand-purple/30">
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Calendar size={16} className="text-brand-teal shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-brand-text">
                      {DAY_FMT.format(new Date(s.scheduled_at))} · {HOUR_FMT.format(new Date(s.scheduled_at))}
                    </p>
                    <p className="text-xs text-brand-muted">
                      {t('{duration_minutes} min · {nombre}', { duration_minutes: s.duration_minutes, nombre: s.room?.name ?? '—' })}</p>
                    {s.event_notes && (
                      <p className="text-xs text-brand-muted mt-0.5 italic">{s.event_notes}</p>
                    )}
                  </div>
                </div>
                <Badge variant={s.session_type === 'special_event' ? 'purple' : 'muted'}>
                  {s.session_type === 'special_event' ? t('Evento especial') : t('Privada')}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showAdd} onOpenChange={(o) => { if (!o) { setShowAdd(false); setAvailableSlots([]) } }}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar {sesion} privada')}</ModalTitle>
            <ModalDescription>
              {t('La solicitud se enviará a coordinación para aprobación. {Sala} y horario quedan apartados al aprobarse.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <SelectField
              label={t('Tipo')}
              value={form.session_type}
              onValueChange={(v) => setForm((p) => ({ ...p, session_type: v as 'private' | 'special_event' }))}
              options={[
                { value: 'private', label: t('Consulta privada (50 min)') },
                { value: 'special_event', label: t('Evento especial (> 2h o día completo)') },
              ]}
            />
            {form.session_type === 'special_event' && (
              <Input
                label={t('Duración (minutos)')}
                type="number"
                min={60}
                max={480}
                value={form.duration}
                onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
              />
            )}
            <SelectField
              label={t('{Sala}')}
              value={form.room_id}
              onValueChange={(v) => setForm((p) => ({ ...p, room_id: v }))}
              options={roomOptions}
            />
            <Input
              type="date"
              label={t('Fecha')}
              value={form.date}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
            />
            <Button
              variant="outline"
              size="sm"
              disabled={!form.room_id || !form.date || loadingSlots}
              onClick={fetchSlots}
              loading={loadingSlots}
            >
              {t('Ver horarios disponibles')}
            </Button>
            {availableSlots.length > 0 && (
              <div>
                <p className="text-xs text-brand-muted mb-2">Selecciona horario{isWeekend ? ' (Sáb–Dom: 10:00–15:00)' : ' (Lun–Vie: 10:00–20:00)'}:</p>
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
            {form.session_type === 'special_event' && (
              <Textarea
                label={t('Descripción del evento *')}
                value={form.event_notes}
                onChange={(e) => setForm((p) => ({ ...p, event_notes: e.target.value }))}
                placeholder={t('Ej: Taller de mindfulness, grupo de apoyo, etc.')}
                rows={3}
              />
            )}
            <Textarea
              label={t('Motivo / contexto *')}
              value={form.requester_notes}
              onChange={(e) => setForm((p) => ({ ...p, requester_notes: e.target.value }))}
              placeholder={t('Ej: Persona externa, cita de seguimiento, etc.')}
              rows={2}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => { setShowAdd(false); setAvailableSlots([]) }}>{t('Cancelar')}</Button>
            <Button onClick={handleSave} disabled={saving} leftIcon={saving ? <Loader2 size={16} className="animate-spin" /> : undefined}>
              {saving ? t('Enviando…') : t('Enviar solicitud')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}
