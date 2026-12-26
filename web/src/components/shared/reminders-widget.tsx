'use client'

import * as React from 'react'
import { Plus, Trash2, Loader2, Bell, BellOff } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalBody, ModalFooter } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/idiomas/cliente'

interface Reminder {
  id: string
  title: string
  body: string | null
  due_at: string | null
  completed: boolean
  created_at: string
}

function formatDue(due: string, locale: string) {
  const d = new Date(due)
  const now = new Date()
  const isOverdue = d < now
  return { label: new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City' }).format(d), overdue: isOverdue }
}

interface Props {
  initialReminders: Reminder[]
}

export function RemindersWidget({ initialReminders }: Props) {
  const { t, tn, locale } = useT()
  const [reminders, setReminders] = React.useState(initialReminders)
  const [showAdd, setShowAdd] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [toggling, setToggling] = React.useState<string | null>(null)
  const [deleting, setDeleting] = React.useState<string | null>(null)
  const [showCompleted, setShowCompleted] = React.useState(false)
  const [form, setForm] = React.useState({ title: '', body: '', due_at: '' })

  const pending = reminders.filter((r) => !r.completed)
  const completed = reminders.filter((r) => r.completed)

  const handleAdd = async () => {
    if (!form.title.trim()) { toast.error(t('El título es obligatorio.')); return }
    setSaving(true)
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title.trim(),
          body: form.body.trim() || null,
          due_at: form.due_at ? new Date(form.due_at).toISOString() : null,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al crear.')); return }
      setReminders((prev) => [json, ...prev])
      toast.success(t('Recordatorio creado.'))
      setShowAdd(false)
      setForm({ title: '', body: '', due_at: '' })
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  const handleToggle = async (r: Reminder) => {
    setToggling(r.id)
    try {
      const res = await fetch(`/api/reminders/${r.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !r.completed }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error.')); return }
      setReminders((prev) => prev.map((x) => x.id === r.id ? json : x))
    } catch { toast.error(t('Error de red.'))
    } finally { setToggling(null) }
  }

  const handleDelete = async (id: string) => {
    setDeleting(id)
    try {
      await fetch(`/api/reminders/${id}`, { method: 'DELETE' })
      setReminders((prev) => prev.filter((r) => r.id !== id))
    } catch { toast.error(t('Error de red.'))
    } finally { setDeleting(null) }
  }

  const ReminderRow = ({ r }: { r: Reminder }) => {
    const due = r.due_at ? formatDue(r.due_at, locale) : null
    return (
      <li className="flex items-start gap-3 py-2.5 group">
        <button
          onClick={() => handleToggle(r)}
          disabled={toggling === r.id}
          className={cn(
            'mt-0.5 w-4 h-4 rounded border-2 shrink-0 flex items-center justify-center transition-colors',
            r.completed
              ? 'bg-brand-teal border-brand-teal'
              : 'border-brand-border hover:border-brand-teal',
          )}
          aria-label={r.completed ? t('Marcar pendiente') : t('Marcar completado')}
        >
          {toggling === r.id
            ? <Loader2 size={10} className="animate-spin text-brand-muted" />
            : r.completed
              ? <span className="text-white text-[9px] leading-none">✓</span>
              : null}
        </button>
        <div className="flex-1 min-w-0">
          <p className={cn('text-sm text-brand-text', r.completed && 'line-through text-brand-muted')}>
            {r.title}
          </p>
          {r.body && <p className="text-xs text-brand-muted mt-0.5 truncate">{r.body}</p>}
          {due && (
            <p className={cn('text-xs mt-0.5', due.overdue && !r.completed ? 'text-brand-red font-medium' : 'text-brand-muted')}>
              {due.overdue && !r.completed ? '⚠ ' : ''}{due.label}
            </p>
          )}
        </div>
        <button
          onClick={() => handleDelete(r.id)}
          disabled={deleting === r.id}
          className="p-1 rounded text-brand-muted hover:text-brand-red opacity-0 group-hover:opacity-100 transition-all shrink-0"
        >
          {deleting === r.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
        </button>
      </li>
    )
  }

  return (
    <>
      <Card className="card-lift border border-brand-border">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between gap-2 flex-wrap text-sm">
            <span className="flex items-center gap-2">
              <Bell size={15} className="text-brand-teal" />
              {t('Mis recordatorios')}
              {pending.length > 0 && (
                <span className="text-xs font-normal text-brand-muted">({pending.length})</span>
              )}
            </span>
            <Button size="sm" variant="ghost" leftIcon={<Plus size={13} />} onClick={() => setShowAdd(true)}>
              {t('Nuevo')}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {pending.length === 0 && completed.length === 0 ? (
            <p className="text-xs text-brand-muted py-2">{t('Sin recordatorios. Crea uno con el botón +')}</p>
          ) : (
            <>
              {pending.length === 0 ? (
                <p className="text-xs text-brand-muted py-2 flex items-center gap-1.5">
                  <BellOff size={13} />{' '}{t('Todo al día.')}
                </p>
              ) : (
                <ul className="divide-y divide-brand-border">
                  {pending.map((r) => <ReminderRow key={r.id} r={r} />)}
                </ul>
              )}
              {completed.length > 0 && (
                <div className="mt-2 pt-2 border-t border-brand-border">
                  <button
                    onClick={() => setShowCompleted((s) => !s)}
                    className="text-xs text-brand-muted hover:text-brand-text transition-colors"
                  >
                    {showCompleted ? '▲' : '▼'} {tn(completed.length, '{n} completado', '{n} completados')}
                  </button>
                  {showCompleted && (
                    <ul className="mt-2 divide-y divide-brand-border opacity-60">
                      {completed.map((r) => <ReminderRow key={r.id} r={r} />)}
                    </ul>
                  )}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Modal open={showAdd} onOpenChange={(o) => { if (!o) setShowAdd(false) }}>
        <ModalContent>
          <ModalHeader><ModalTitle>{t('Nuevo recordatorio')}</ModalTitle></ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <Input
              label={t('Título *')}
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder={t('ej: Llamar a coordinación, Revisar {expediente}…')}
            />
            <Textarea
              label={t('Notas (opcional)')}
              value={form.body}
              onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
              rows={2}
              placeholder={t('Detalles adicionales…')}
            />
            <Input
              type="datetime-local"
              label={t('Fecha límite (opcional)')}
              value={form.due_at}
              onChange={(e) => setForm((p) => ({ ...p, due_at: e.target.value }))}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setShowAdd(false)}>{t('Cancelar')}</Button>
            <Button onClick={handleAdd} loading={saving} leftIcon={<Plus size={14} />}>
              {t('Crear')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  )
}
