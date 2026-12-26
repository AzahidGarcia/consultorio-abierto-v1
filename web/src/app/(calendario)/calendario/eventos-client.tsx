'use client'

import { SELECT } from '@/lib/labels'
import * as React from 'react'
import { CalendarPlus, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'
import { marca, traducirOpciones } from '@/lib/idiomas/nucleo'

interface Room { id: string; name: string; type: string }
interface CalendarEvent { id: string; title: string; description: string | null; starts_at: string; ends_at: string | null; is_public: boolean }

const DURATION_OPTIONS = [
  { value: '60',  label: marca('1 hora') },
  { value: '90',  label: marca('1.5 horas') },
  { value: '120', label: marca('2 horas') },
  { value: '180', label: marca('3 horas') },
  { value: '240', label: marca('4 horas') },
]

export function EventosClient({ rooms, events: initialEvents }: { rooms: Room[]; events: CalendarEvent[] }) {
  const { t, locale, formatDateTime } = useT()
  const [events] = React.useState(initialEvents)
  const [showForm, setShowForm] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [submitted, setSubmitted] = React.useState(false)

  const [form, setForm] = React.useState({
    title: '', description: '', room_id: '', date: '', duration: '60', slot: '', is_public: true, requester_notes: '',
  })
  const [slots, setSlots] = React.useState<string[]>([])
  const [loadingSlots, setLoadingSlots] = React.useState(false)

  React.useEffect(() => {
    setSlots([])
    setForm((f) => ({ ...f, slot: '' }))
    if (!form.date || !form.duration) return
    setLoadingSlots(true)
    const params = new URLSearchParams({ date: form.date, duration: form.duration })
    if (form.room_id) params.set('room_id', form.room_id)
    fetch(`/api/availability?${params}`)
      .then((r) => r.json())
      .then((j) => setSlots(Array.isArray(j.available) ? j.available : []))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false))
  }, [form.date, form.room_id, form.duration])

  const nonConsultorioRooms = rooms.filter((r) => r.type !== 'consultorio')

  const resetForm = () => {
    setForm({ title: '', description: '', room_id: '', date: '', duration: '60', slot: '', is_public: true, requester_notes: '' })
    setSlots([])
    setSubmitted(false)
    setShowForm(false)
  }

  const handleSubmit = async () => {
    if (!form.title) { toast.error(t('El título es obligatorio.')); return }
    if (!form.date || !form.slot) { toast.error(t('Selecciona fecha y hora.')); return }
    setSaving(true)
    try {
      const starts_at = new Date(`${form.date}T${form.slot}:00`).toISOString()
      const ends_at = new Date(new Date(`${form.date}T${form.slot}:00`).getTime() + Number(form.duration) * 60000).toISOString()
      const res = await fetch('/api/calendar-event-requests', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title,
          description: form.description || null,
          starts_at, ends_at,
          room_id: form.room_id || null,
          is_public: form.is_public,
          requester_notes: form.requester_notes || null,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json?.error || t('No se pudo enviar la solicitud.'))
        return
      }
      setSubmitted(true)
    } catch {
      toast.error(t('Error de red. Verifica tu conexión e intenta de nuevo.'))
    } finally {
      setSaving(false)
    }
  }

  const upcoming = events.filter((e) => new Date(e.ends_at ?? e.starts_at) >= new Date())
  const past = events.filter((e) => new Date(e.ends_at ?? e.starts_at) < new Date())

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-brand-muted">
          {upcoming.length === 0 ? t('No hay eventos próximos.') : `${upcoming.length} evento${upcoming.length !== 1 ? 's' : ''} próximo${upcoming.length !== 1 ? 's' : ''}.`}
        </p>
        <Button onClick={() => setShowForm(true)} leftIcon={<CalendarPlus size={16} />}>
          {t('Solicitar evento')}
        </Button>
      </div>

      {/* Upcoming events */}
      {upcoming.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs uppercase tracking-wide text-brand-muted font-medium">{t('Próximos')}</p>
          {upcoming.map((ev) => (
            <div key={ev.id} className="rounded-lg border border-brand-border bg-brand-surface-2 px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-brand-text">{ev.title}</p>
                  <p className="text-xs text-brand-muted mt-0.5">
                    {formatDateTime(ev.starts_at)}
                    {ev.ends_at ? ` → ${new Date(ev.ends_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City' })}` : ''}
                  </p>
                  {ev.description && <p className="text-xs text-brand-muted mt-1">{ev.description}</p>}
                </div>
                {ev.is_public && (
                  <span className="shrink-0 rounded text-[10px] px-1.5 py-0.5 bg-brand-teal/10 text-brand-teal border border-brand-teal/20">{t('Público')}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {past.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs uppercase tracking-wide text-brand-muted font-medium">{t('Pasados')}</p>
          {past.slice(0, 5).map((ev) => (
            <div key={ev.id} className="rounded-lg border border-brand-border/40 bg-brand-surface-2/40 px-4 py-2 opacity-60">
              <p className="text-sm text-brand-text">{ev.title}</p>
              <p className="text-xs text-brand-muted">{formatDateTime(ev.starts_at)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Request modal */}
      <Modal open={showForm} onOpenChange={(o) => !o && resetForm()}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar evento')}</ModalTitle>
            <ModalDescription>
              {t('Tu solicitud entra a coordinación para aprobación. Recibirás confirmación.')}
            </ModalDescription>
          </ModalHeader>

          {submitted ? (
            <ModalBody>
              <div className="flex flex-col gap-2 py-4 text-center">
                <p className="text-brand-teal font-medium">{t('¡Solicitud enviada!')}</p>
                <p className="text-sm text-brand-muted">{t('Coordinación revisará tu solicitud y te confirmará.')}</p>
              </div>
            </ModalBody>
          ) : (
            <ModalBody className="flex flex-col gap-3">
              <Input
                label={t('Título del evento *')}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder={t('Ej. Taller de invierno')}
              />
              <Textarea
                label={t('Descripción (opcional)')}
                value={form.description}
                rows={2}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
              <SelectField
                label={t('{Sala} (opcional)')}
                value={form.room_id}
                onValueChange={(v) => setForm((f) => ({ ...f, room_id: v, slot: '' }))}
                options={[{ value: '', label: t(SELECT.noRoomSpecific) }, ...nonConsultorioRooms.map((r) => ({ value: r.id, label: r.name }))]}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={t('Fecha *')}
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value, slot: '' }))}
                />
                <SelectField
                  label={t('Duración *')}
                  value={form.duration}
                  onValueChange={(v) => setForm((f) => ({ ...f, duration: v, slot: '' }))}
                  options={traducirOpciones(t, DURATION_OPTIONS)}
                />
              </div>
              {form.date && (
                loadingSlots ? (
                  <div className="flex items-center gap-2 text-xs text-brand-muted">
                    <Loader2 size={14} className="animate-spin" />{t('Cargando horarios…')}
                  </div>
                ) : slots.length > 0 ? (
                  <div>
                    <p className="text-xs font-medium text-brand-muted mb-1.5">{t('Hora de inicio *')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {slots.map((s) => (
                        <button key={s} type="button"
                          onClick={() => setForm((f) => ({ ...f, slot: s }))}
                          className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                            form.slot === s
                              ? 'bg-brand-teal/15 border-brand-teal text-brand-teal font-semibold'
                              : 'border-brand-border text-brand-muted hover:border-brand-teal/40'
                          }`}
                        >{s}</button>
                      ))}
                    </div>
                  </div>
                ) : form.date ? (
                  <div>
                    <p className="text-xs font-medium text-brand-muted mb-1.5">{t('Hora de inicio *')}</p>
                    <Input
                      type="time"
                      value={form.slot}
                      onChange={(e) => setForm((f) => ({ ...f, slot: e.target.value }))}
                    />
                  </div>
                ) : null
              )}
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.is_public}
                  onChange={(e) => setForm((f) => ({ ...f, is_public: e.target.checked }))}
                  className="rounded border-brand-border accent-brand-teal"
                />
                <span>{t('Mostrar en página web pública')}</span>
              </label>
              <Textarea
                label={t('Nota para coordinación (opcional)')}
                value={form.requester_notes}
                rows={2}
                onChange={(e) => setForm((f) => ({ ...f, requester_notes: e.target.value }))}
                placeholder={t('Ej. Es para el taller de invierno confirmado con la coordinación.')}
              />
            </ModalBody>
          )}

          <ModalFooter>
            <Button variant="ghost" onClick={resetForm}>
              {submitted ? t('Cerrar') : t('Cancelar')}
            </Button>
            {!submitted && (
              <Button onClick={handleSubmit} loading={saving}>
                {t('Enviar solicitud')}
              </Button>
            )}
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}
