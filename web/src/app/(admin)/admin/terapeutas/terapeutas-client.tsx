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
import { ACTION, ENTITY, ERROR, SUCCESS } from '@/lib/labels'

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

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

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

  const handleToggleStatus = async (t: Therapist, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!confirm(`¿${t.status === 'active' ? 'Inactivar' : 'Activar'} a ${t.preferred_name || t.full_name}?`)) return
    setTogglingId(t.id)
    try {
      const newStatus = t.status === 'active' ? 'inactive' : 'active'
      const res = await fetch(`/api/therapists/${t.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || ERROR.updateFail); return }
      setTherapists((prev) => prev.map((th) => th.id === t.id ? { ...th, status: newStatus } : th))
      toast.success(newStatus === 'active' ? SUCCESS.therapistActivated : SUCCESS.therapistDeactivated)
    } catch { toast.error('Error de red.')
    } finally { setTogglingId(null) }
  }

  const handleCreate = async () => {
    if (!form.full_name.trim()) { toast.error(ERROR.therapistLegalNameRequired); return }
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
      if (!res.ok) { toast.error(json?.error || ERROR.therapistCreateFail); return }
      setTherapists((prev) => [{ ...json, _patient_count: 0 }, ...prev])
      setCreateOpen(false)
      setForm(EMPTY_FORM)
      toast.success(SUCCESS.therapistCreated)
      router.refresh()
    } catch { toast.error('Error de red.')
    } finally { setSaving(false) }
  }

  return (
    <>
      {role === 'superadmin' && (
        <div className="flex justify-end mb-4">
          <Button leftIcon={<Plus size={15} />} onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}>
            {ACTION.newTherapist}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 stagger-list">
        {therapists.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-brand-muted">
              {`Aún no hay ${ENTITY.therapists} en el registro.`}
            </CardContent>
          </Card>
        ) : (
          therapists.map((t) => (
            <Link key={t.id} href={`/admin/terapeutas/${t.id}`}>
              <Card className="card-spotlight h-full border border-brand-border cursor-pointer">
                <CardContent className="p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={t.photo_url} name={t.preferred_name || t.full_name} size="lg" />
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-1.5">
                        <h3 className="font-titulos text-base font-semibold truncate">
                          {t.preferred_name || t.full_name}
                        </h3>
                        {t.display_id && (
                          <span className="text-[10px] font-mono text-brand-muted/60 shrink-0">{t.display_id}</span>
                        )}
                      </div>
                      <p className="text-xs text-brand-muted truncate">{t.email || '—'}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(t.specialties || []).slice(0, 3).map((s: string) => (
                      <Badge key={s} variant="teal">{s}</Badge>
                    ))}
                    {(t.specialties || []).length > 3 && (
                      <Badge variant="muted">+{t.specialties.length - 3}</Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant={t.status === 'active' ? 'success' : 'muted'}>
                        {t.status === 'active' ? 'Activo' : 'Inactivo'}
                      </Badge>
                      <Badge variant={t.is_public ? 'info' : 'muted'}>
                        {t.is_public ? 'Público' : 'Oculto'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-brand-muted font-medium">
                        {t._patient_count} {t._patient_count !== 1 ? ENTITY.patients : ENTITY.patient}
                      </span>
                      {role === 'superadmin' && (
                        <button
                          onClick={(e) => handleToggleStatus(t, e)}
                          disabled={togglingId === t.id}
                          className={`p-1 rounded transition-colors ${
                            t.status === 'active'
                              ? 'text-brand-muted hover:text-brand-red'
                              : 'text-brand-muted hover:text-brand-green'
                          }`}
                          title={t.status === 'active' ? 'Inactivar' : 'Activar'}
                        >
                          {togglingId === t.id
                            ? <Loader2 size={13} className="animate-spin" />
                            : t.status === 'active' ? <PowerOff size={13} /> : <Power size={13} />}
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
          <ModalHeader><ModalTitle>{ACTION.newTherapist}</ModalTitle></ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Nombre legal *" value={form.full_name}
                placeholder="Nombre completo"
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} />
              <Input label="Nombre preferido" value={form.preferred_name}
                placeholder="Nombre de pila / alias"
                onChange={(e) => setForm((f) => ({ ...f, preferred_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Email" type="email" value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              <Input label="WhatsApp" value={form.whatsapp}
                placeholder="+52 55 1234 5678"
                onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))} />
            </div>
            <Input label="Cédula profesional" value={form.cedula}
              onChange={(e) => setForm((f) => ({ ...f, cedula: e.target.value }))} />
            <Input label="Especialidades (separadas por coma)" value={form.specialties}
              placeholder="ej: Depresión, Ansiedad, Trauma"
              onChange={(e) => setForm((f) => ({ ...f, specialties: e.target.value }))} />
            <div>
              <p className="text-sm font-medium text-brand-text mb-2">Días de atención</p>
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
            <Button variant="ghost" onClick={() => setCreateOpen(false)} disabled={saving}>{ACTION.cancel}</Button>
            <Button
              onClick={handleCreate}
              disabled={saving || !form.full_name.trim()}
              leftIcon={saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            >
              {saving ? ACTION.creating : ACTION.createTherapist}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  )
}
