'use client'

import { ERROR, SELECT } from '@/lib/labels'
import * as React from 'react'
import { CalendarPlus, Trash2, Loader2, Calendar } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalBody, ModalFooter } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import type { CalendarEvent } from '@/types/database'
import { useT } from '@/lib/idiomas/cliente'
import { marca } from '@/lib/idiomas/nucleo'

const DATE_FMT = new Intl.DateTimeFormat(locale, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', timeZone: 'America/Mexico_City' })
const TIME_FMT = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City' })

interface Room { id: string; name: string; type: string }
interface Props { events: CalendarEvent[]; rooms: Room[]; isSuperadmin: boolean }

const DURATION_OPTIONS = [
  { value: '60', label: marca('60 min') },
  { value: '90', label: marca('90 min') },
  { value: '120', label: marca('2 horas') },
  { value: '180', label: marca('3 horas') },
  { value: '240', label: marca('4 horas') },
  { value: '360', label: marca('6 horas') },
  { value: '480', label: marca('8 horas') },
]

export function EventosClient({ events: initial, rooms, isSuperadmin }: Props) {
  const { t } = useT()
  const canCreate = isSuperadmin
  const [events, setEvents] = React.useState(initial)
  const [showAdd, setShowAdd] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [deleting, setDeleting] = React.useState<string | null>(null)
  const [loadingSlots, setLoadingSlots] = React.useState(false)
  const [availableSlots, setAvailableSlots] = React.useState<string[]>([])
  const [form, setForm] = React.useState({
    title: '', description: '', is_public: true,
    room_id: '', date: '', slot: '', duration: '120',
  })

  React.useEffect(() => {
    setForm((p) => ({ ...p, slot: '' }))
    setAvailableSlots([])
  }, [form.room_id, form.date])

  const upcoming = events.filter((e) => !e.ends_at || new Date(e.ends_at) >= new Date())
  const past = events.filter((e) => e.ends_at && new Date(e.ends_at) < new Date())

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

  const handleAdd = async () => {
    if (!form.title) { toast.error(t('El título es obligatorio.')); return }
    if (!form.date) { toast.error(t('La fecha es obligatoria.')); return }
    if (form.room_id && !form.slot) { toast.error(t('Selecciona un horario disponible.')); return }

    const starts_at = form.room_id && form.slot
      ? new Date(`${form.date}T${form.slot}:00`).toISOString()
      : new Date(`${form.date}T12:00:00`).toISOString()
    const ends_at = form.room_id && form.slot
      ? new Date(new Date(`${form.date}T${form.slot}:00`).getTime() + Number(form.duration) * 60000).toISOString()
      : null

    setSaving(true)
    try {
      const res = await fetch('/api/events', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: form.title, description: form.description, starts_at, ends_at, is_public: form.is_public }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al crear.')); return }

      if (form.room_id && starts_at && ends_at) {
        await fetch('/api/room-reservations', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ room_id: form.room_id, starts_at, ends_at, purpose: form.title }),
        })
      }

      setEvents((prev) => [...prev, json as CalendarEvent].sort((a, b) => a.starts_at.localeCompare(b.starts_at)))
      toast.success(t('Evento creado.'))
      setShowAdd(false)
      setForm({ title: '', description: '', is_public: true, room_id: '', date: '', slot: '', duration: '120' })
      setAvailableSlots([])
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  const handleDelete = async (id: string) => {
    if (!confirm(t('¿Eliminar este evento?'))) return
    setDeleting(id)
    try {
      await fetch(`/api/events/${id}`, { method: 'DELETE' })
      setEvents((prev) => prev.filter((e) => e.id !== id))
      toast.success(t('Eliminado.'))
    } catch { toast.error(t('Error de red.'))
    } finally { setDeleting(null) }
  }

  const isWeekend = form.date ? [0, 6].includes(new Date(`${form.date}T12:00:00`).getDay()) : false

  const EventCard = ({ ev }: { ev: CalendarEvent }) => (
    <Card className="card-lift hover:border-brand-teal/35 border border-brand-border">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex gap-3 min-w-0">
            <div className="mt-0.5 p-2 rounded-lg bg-brand-teal/10 shrink-0">
              <Calendar size={18} className="text-brand-teal" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-titulos font-semibold text-brand-text">{ev.title}</h3>
                {ev.is_public && <Badge variant="info" className="text-xs">{t('Público')}</Badge>}
              </div>
              <p className="text-sm text-brand-muted capitalize mt-0.5">
                {DATE_FMT.format(new Date(ev.starts_at))} · {TIME_FMT.format(new Date(ev.starts_at))}
                {ev.ends_at && ` – ${TIME_FMT.format(new Date(ev.ends_at))}`}
              </p>
              {ev.description && <p className="text-sm text-brand-text mt-2">{ev.description}</p>}
            </div>
          </div>
          {isSuperadmin && (
            <button onClick={() => handleDelete(ev.id)} disabled={deleting === ev.id}
              className="p-1.5 rounded-md text-brand-muted hover:text-brand-red hover:bg-brand-red/10 transition-colors shrink-0">
              {deleting === ev.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div>
      {canCreate && (
        <div className="flex justify-end mb-4">
          <Button onClick={() => setShowAdd(true)} leftIcon={<CalendarPlus size={16} />}>{t('Nuevo evento')}</Button>
        </div>
      )}

      {events.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-brand-muted">{t('No hay eventos registrados.')}</CardContent></Card>
      ) : (
        <div className="flex flex-col gap-6">
          {upcoming.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-brand-muted uppercase tracking-wide mb-3">{t('Próximos')}</h2>
              <div className="flex flex-col gap-3 stagger-list">{upcoming.map((ev) => <EventCard key={ev.id} ev={ev} />)}</div>
            </div>
          )}
          {past.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-brand-muted uppercase tracking-wide mb-3">{t('Anteriores')}</h2>
              <div className="flex flex-col gap-3 opacity-60 stagger-list">{past.map((ev) => <EventCard key={ev.id} ev={ev} />)}</div>
            </div>
          )}
        </div>
      )}

      <Modal open={showAdd} onOpenChange={(o) => { if (!o) { setShowAdd(false); setAvailableSlots([]) } }}>
        <ModalContent>
          <ModalHeader><ModalTitle>{t('Nuevo evento')}</ModalTitle></ModalHeader>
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
                  options={DURATION_OPTIONS}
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
                      Selecciona horario{isWeekend ? ' (Sáb–Dom: 10:00–15:00)' : ' (Lun–Vie: 10:00–20:00)'}:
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
                className="rounded" />
              <span>{t('Mostrar en página web pública')}</span>
            </label>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => { setShowAdd(false); setAvailableSlots([]) }}>{t('Cancelar')}</Button>
            <Button onClick={handleAdd} disabled={saving}
              leftIcon={saving ? <Loader2 size={16} className="animate-spin" /> : <CalendarPlus size={16} />}>
              {saving ? t('Creando…') : t('Crear evento')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}
