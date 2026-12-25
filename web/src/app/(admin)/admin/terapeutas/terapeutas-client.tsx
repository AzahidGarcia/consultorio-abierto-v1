'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, Save, Loader2, PowerOff, Power } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalBody, ModalFooter } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { ACTION, ERROR, SUCCESS } from '@/lib/labels'
import { useT } from '@/lib/idiomas/cliente'
import { marca } from '@/lib/idiomas/nucleo'

interface Therapist {
  id: string; full_name: string; preferred_name: string | null
  photo_url: string | null; specialties: string[]; status: string
  is_public: boolean; email: string | null; schedule_days: string[]
  _patient_count: number; display_id: string | null
}

interface Props {
  therapists: Therapist[]
  role: 'superadmin' | 'readonly'
}

const DAYS = [marca('Lunes'), marca('Martes'), marca('Miércoles'), marca('Jueves'), marca('Viernes'), marca('Sábado'), marca('Domingo')]

const EMPTY_FORM = {
  full_name: '',
  preferred_name: '',
  email: '',
  whatsapp: '',
  cedula: '',
  specialties: '',
  schedule_days: [] as string[],
}

export function TerapeutasClient({ therapists: initial, role }: Props) {
  const { t } = useT()
  const router = useRouter()
  const [therapists, setTherapists] = React.useState(initial)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [form, setForm] = React.useState(EMPTY_FORM)

  const toggleDay = (day: string) =>
    setForm((f) => ({
      ...f,
      schedule_days: f.schedule_days.includes(day)
        ? f.schedule_days.filter((d) => d !== day)
        : [...f.schedule_days, day],
    }))

  const [togglingId, setTogglingId] = React.useState<string | null>(null)

  const handleToggleStatus = async (item: Therapist, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!confirm(`¿${item.status === 'active' ? 'Inactivar' : 'Activar'} a ${item.preferred_name || item.full_name}?`)) return
    setTogglingId(item.id)
    try {
      const newStatus = item.status === 'active' ? 'inactive' : 'active'
      const res = await fetch(`/api/therapists/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t(ERROR.updateFail)); return }
      setTherapists((prev) => prev.map((th) => th.id === item.id ? { ...th, status: newStatus } : th))
      toast.success(newStatus === 'active' ? t(SUCCESS.therapistActivated) : t(SUCCESS.therapistDeactivated))
    } catch { toast.error(t('Error de red.'))
    } finally { setTogglingId(null) }
  }

  const handleCreate = async () => {
    if (!form.full_name.trim()) { toast.error(t(ERROR.therapistLegalNameRequired)); return }
    setSaving(true)
    try {
      const res = await fetch('/api/therapists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          preferred_name: form.preferred_name.trim() || null,
          email: form.email.trim() || null,
          whatsapp: form.whatsapp.trim() || null,
          cedula: form.cedula.trim() || null,
          specialties: form.specialties.split(',').map((s) => s.trim()).filter(Boolean),
          schedule_days: form.schedule_days,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t(ERROR.therapistCreateFail)); return }
      setTherapists((prev) => [{ ...json, _patient_count: 0 }, ...prev])
      setCreateOpen(false)
      setForm(EMPTY_FORM)
      toast.success(t(SUCCESS.therapistCreated))
      router.refresh()
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  return (
    <>
      {role === 'superadmin' && (
        <div className="flex justify-end mb-4">
          <Button leftIcon={<Plus size={15} />} onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}>
            {t(ACTION.newTherapist)}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 stagger-list">
        {therapists.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-brand-muted">
              {t('Aún no hay {profesionales} en el registro.')}
            </CardContent>
          </Card>
        ) : (
          therapists.map((item) => (
            <Link key={item.id} href={`/admin/terapeutas/${item.id}`}>
              <Card className="card-spotlight h-full border border-brand-border cursor-pointer">
                <CardContent className="p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={item.photo_url} name={item.preferred_name || item.full_name} size="lg" />
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-1.5">
                        <h3 className="font-titulos text-base font-semibold truncate">
                          {item.preferred_name || item.full_name}
                        </h3>
                        {item.display_id && (
                          <span className="text-[10px] font-mono text-brand-muted/60 shrink-0">{item.display_id}</span>
                        )}
                      </div>
                      <p className="text-xs text-brand-muted truncate">{item.email || '—'}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(item.specialties || []).slice(0, 3).map((s: string) => (
                      <Badge key={s} variant="teal">{s}</Badge>
                    ))}
                    {(item.specialties || []).length > 3 && (
                      <Badge variant="muted">+{item.specialties.length - 3}</Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant={item.status === 'active' ? 'success' : 'muted'}>
                        {item.status === 'active' ? t('Activo') : t('Inactivo')}
                      </Badge>
                      <Badge variant={item.is_public ? 'info' : 'muted'}>
                        {item.is_public ? t('Público') : t('Oculto')}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-brand-muted font-medium">
                        {item._patient_count} {item._patient_count !== 1 ? t('{personas}') : t('{persona}')}
                      </span>
                      {role === 'superadmin' && (
                        <button
                          onClick={(e) => handleToggleStatus(item, e)}
                          disabled={togglingId === item.id}
                          className={`p-1 rounded transition-colors ${
                            item.status === 'active'
                              ? 'text-brand-muted hover:text-brand-red'
                              : 'text-brand-muted hover:text-brand-green'
                          }`}
                          title={item.status === 'active' ? t('Inactivar') : t('Activar')}
                        >
                          {togglingId === item.id
                            ? <Loader2 size={13} className="animate-spin" />
                            : item.status === 'active' ? <PowerOff size={13} /> : <Power size={13} />}
                        </button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>

      <Modal open={createOpen} onOpenChange={(o) => !o && setCreateOpen(false)}>
        <ModalContent className="max-w-lg">
          <ModalHeader><ModalTitle>{t(ACTION.newTherapist)}</ModalTitle></ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Nombre legal *')} value={form.full_name}
                placeholder={t('Nombre completo')}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} />
              <Input label={t('Nombre preferido')} value={form.preferred_name}
                placeholder={t('Nombre de pila / alias')}
                onChange={(e) => setForm((f) => ({ ...f, preferred_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Email')} type="email" value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              <Input label={t('WhatsApp')} value={form.whatsapp}
                placeholder="+52 55 1234 5678"
                onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))} />
            </div>
            <Input label={t('Cédula profesional')} value={form.cedula}
              onChange={(e) => setForm((f) => ({ ...f, cedula: e.target.value }))} />
            <Input label={t('Especialidades (separadas por coma)')} value={form.specialties}
              placeholder={t('ej: Depresión, Ansiedad, Trauma')}
              onChange={(e) => setForm((f) => ({ ...f, specialties: e.target.value }))} />
            <div>
              <p className="text-sm font-medium text-brand-text mb-2">{t('Días de atención')}</p>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => (
                  <button key={day} type="button" onClick={() => toggleDay(day)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      form.schedule_days.includes(day)
                        ? 'bg-brand-teal/15 border-brand-teal text-brand-teal'
                        : 'border-brand-border text-brand-muted hover:border-brand-teal/50'
                    }`}>
                    {day}
                  </button>
                ))}
              </div>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)} disabled={saving}>{t(ACTION.cancel)}</Button>
            <Button
              onClick={handleCreate}
              disabled={saving || !form.full_name.trim()}
              leftIcon={saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            >
              {saving ? t(ACTION.creating) : t(ACTION.createTherapist)}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  )
}
