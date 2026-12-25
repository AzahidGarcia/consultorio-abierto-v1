'use client'

import { ENTITY, FORM_LABEL } from '@/lib/labels'
import * as React from 'react'
import { Loader2, Save, ExternalLink } from 'lucide-react'
import {
  Drawer, DrawerBody, DrawerContent, DrawerFooter,
  DrawerHeader, DrawerTitle, DrawerDescription,
} from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import { Avatar } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { PatientStatusBadge } from '@/components/shared/status-badge'
import { toast } from '@/components/ui/toast'
import { useT } from '@/lib/idiomas/cliente'
import { marca } from '@/lib/idiomas/nucleo'

interface TherapistData {
  therapist: {
    id: string; full_name: string; preferred_name: string | null
    cedula: string | null; photo_url: string | null; specialties: string[]
    bio_short: string | null; schedule_days: string[]; whatsapp: string | null
    email: string | null; status: string; is_public: boolean
    user_id: string | null; created_at: string
  }
  patients: Array<{
    id: string; preferred_name: string; full_name: string
    status: string; session_fee: number; is_free_tier: boolean
  }>
}

interface Props {
  therapistId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdated?: () => void
  role?: 'superadmin' | 'readonly'
}

type TabKey = 'info' | 'pacientes' | 'editar'

const DAYS = [marca('Lunes'), marca('Martes'), marca('Miércoles'), marca('Jueves'), marca('Viernes'), marca('Sábado'), marca('Domingo')]

export function TherapistDrawer({ therapistId, open, onOpenChange, onUpdated, role = 'superadmin' }: Props) {
  const { t, formatMxn } = useT()
  const [data, setData] = React.useState<TherapistData | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [tab, setTab] = React.useState<TabKey>('info')
  const [saving, setSaving] = React.useState(false)
  const [edit, setEdit] = React.useState<Record<string, unknown>>({})

  React.useEffect(() => {
    if (!therapistId || !open) return
    let cancelled = false
    setLoading(true)
    setTab('info')
    fetch(`/api/therapists/${therapistId}`)
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return
        if (res?.error) { toast.error(res.error); return }
        setData(res)
        const t = res.therapist
        setEdit({
          full_name: t.full_name,
          preferred_name: t.preferred_name || '',
          cedula: t.cedula || '',
          bio_short: t.bio_short || '',
          whatsapp: t.whatsapp || '',
          email: t.email || '',
          status: t.status,
          is_public: t.is_public,
          specialties: (t.specialties || []).join(', '),
          schedule_days: t.schedule_days || [],
        })
      })
      .catch(() => toast.error(t('No se pudo cargar el registro.')))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [therapistId, open])

  const handleSave = async () => {
    if (!therapistId) return
    setSaving(true)
    try {
      const payload = {
        full_name: edit.full_name,
        preferred_name: edit.preferred_name || null,
        cedula: edit.cedula || null,
        bio_short: edit.bio_short || null,
        whatsapp: edit.whatsapp || null,
        email: edit.email || null,
        status: edit.status,
        is_public: edit.is_public,
        specialties: String(edit.specialties || '').split(',').map((s) => s.trim()).filter(Boolean),
        schedule_days: edit.schedule_days,
      }
      const res = await fetch(`/api/therapists/${therapistId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo guardar.')); return }
      toast.success(t('Datos actualizados.'))
      onUpdated?.()
      setData((prev) => prev ? { ...prev, therapist: { ...prev.therapist, ...json } } : prev)
      setTab('info')
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  const toggleDay = (day: string) => {
    const days = (edit.schedule_days as string[]) || []
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day]
    setEdit((p) => ({ ...p, schedule_days: next }))
  }

  const TABS: [TabKey, string][] = role === 'superadmin'
    ? [['info', t('Info')], ['pacientes', `${ENTITY.Patients} (${data?.patients?.length ?? '…'})`], ['editar', t('Editar')]]
    : [['info', t('Info')], ['pacientes', `${ENTITY.Patients} (${data?.patients?.length ?? '…'})`]]

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <div className="flex items-center gap-3">
            {data?.therapist && (
              <Avatar src={data.therapist.photo_url} name={data.therapist.preferred_name || data.therapist.full_name} size="lg" />
            )}
            <div>
              <DrawerTitle>{data?.therapist?.preferred_name || data?.therapist?.full_name || t('{Profesional}')}</DrawerTitle>
              <DrawerDescription>
                {data?.therapist ? (
                  <span className="flex items-center gap-2 mt-1">
                    <Badge variant={data.therapist.status === 'active' ? 'success' : 'muted'}>
                      {data.therapist.status === 'active' ? t('Activo') : t('Inactivo')}
                    </Badge>
                    <Badge variant={data.therapist.is_public ? 'info' : 'muted'}>
                      {data.therapist.is_public ? t('Visible público') : t('Oculto')}
                    </Badge>
                  </span>
                ) : t('Cargando…')}
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>
        <DrawerBody>
          {loading || !data ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : (
            <>
              <div className="flex gap-1 border-b border-brand-border mb-4 overflow-x-auto">
                {TABS.map(([key, label]) => (
                  <button key={key} onClick={() => setTab(key)}
                    className={'px-3 py-2 text-sm whitespace-nowrap border-b-2 transition-colors ' +
                      (tab === key ? 'border-brand-teal text-brand-teal' : 'border-transparent text-brand-muted hover:text-brand-text')}>
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'info' && (
                <dl className="grid gap-3">
                  <Row label={t('Nombre legal')} value={data.therapist.full_name} />
                  <Row label={t(FORM_LABEL.cedula)} value={data.therapist.cedula || '—'} />
                  <Row label={t('WhatsApp')} value={data.therapist.whatsapp || '—'} />
                  <Row label={t('Email')} value={data.therapist.email || '—'} />
                  <Row label={t('Especialidades')} value={
                    data.therapist.specialties?.length > 0
                      ? <div className="flex flex-wrap gap-1">{data.therapist.specialties.map((s) => <Badge key={s} variant="teal">{s}</Badge>)}</div>
                      : '—'
                  } />
                  <Row label={t('Días de atención')} value={
                    data.therapist.schedule_days?.length > 0
                      ? data.therapist.schedule_days.join(', ')
                      : '—'
                  } />
                  <Row label={t('Presentación')} value={data.therapist.bio_short || '—'} />
                </dl>
              )}

              {tab === 'pacientes' && (
                <div className="flex flex-col gap-2">
                  {data.patients.length === 0 ? (
                    <p className="py-8 text-center text-sm text-brand-muted">{t('Sin {personas} a cargo.')}</p>
                  ) : data.patients.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-brand-border px-3 py-2.5">
                      <div>
                        <p className="text-sm font-medium">{p.preferred_name || p.full_name}</p>
                        <p className="text-xs text-brand-muted">
                          {p.is_free_tier ? t('Gratuito') : formatMxn(p.session_fee)}
                        </p>
                      </div>
                      <PatientStatusBadge status={p.status} />
                    </div>
                  ))}
                </div>
              )}

              {tab === 'editar' && role === 'superadmin' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label={t('Nombre legal *')} value={String(edit.full_name || '')}
                      onChange={(e) => setEdit((p) => ({ ...p, full_name: e.target.value }))} />
                    <Input label={t('Nombre preferido')} value={String(edit.preferred_name || '')}
                      onChange={(e) => setEdit((p) => ({ ...p, preferred_name: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label={t(FORM_LABEL.cedula)} value={String(edit.cedula || '')}
                      onChange={(e) => setEdit((p) => ({ ...p, cedula: e.target.value }))} />
                    <Input label={t('WhatsApp')} value={String(edit.whatsapp || '')}
                      onChange={(e) => setEdit((p) => ({ ...p, whatsapp: e.target.value }))} />
                  </div>
                  <Input label={t('Email')} type="email" value={String(edit.email || '')}
                    onChange={(e) => setEdit((p) => ({ ...p, email: e.target.value }))} />
                  <Input label={t('Especialidades (separadas por coma)')} value={String(edit.specialties || '')}
                    placeholder={t('ej: Depresión, Ansiedad, Trauma')}
                    onChange={(e) => setEdit((p) => ({ ...p, specialties: e.target.value }))} />
                  <div>
                    <p className="text-sm font-medium text-brand-text mb-2">{t('Días de atención')}</p>
                    <div className="flex flex-wrap gap-2">
                      {DAYS.map((day) => {
                        const active = ((edit.schedule_days as string[]) || []).includes(day)
                        return (
                          <button key={day} type="button" onClick={() => toggleDay(day)}
                            className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${active ? 'bg-brand-teal/15 border-brand-teal text-brand-teal' : 'border-brand-border text-brand-muted hover:border-brand-teal/50'}`}>
                            {day}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  <Textarea label={t('Presentación pública (máx. 200 chars)')} value={String(edit.bio_short || '')}
                    maxLength={200} onChange={(e) => setEdit((p) => ({ ...p, bio_short: e.target.value }))} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <SelectField label={t('Estado')} value={String(edit.status || 'active')}
                      onValueChange={(v) => setEdit((p) => ({ ...p, status: v }))}
                      options={[{ value: 'active', label: t('Activo') }, { value: 'inactive', label: t('Inactivo') }]} />
                    <SelectField label={t('Visibilidad pública')} value={edit.is_public ? 'true' : 'false'}
                      onValueChange={(v) => setEdit((p) => ({ ...p, is_public: v === 'true' }))}
                      options={[{ value: 'true', label: t('Visible') }, { value: 'false', label: t('Oculto') }]} />
                  </div>
                  <Button onClick={handleSave} disabled={saving}
                    leftIcon={saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}>
                    {saving ? t('Guardando…') : t('Guardar cambios')}
                  </Button>
                </div>
              )}
            </>
          )}
        </DrawerBody>
        {data?.therapist.email && tab === 'info' && (
          <DrawerFooter>
            <a
              href={`mailto:${data.therapist.email}`}
              className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg border border-brand-border text-brand-text hover:bg-brand-surface-2 transition-colors"
            >
              {t('Enviar email')}
              <ExternalLink size={14} />
            </a>
          </DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <dt className="text-xs uppercase tracking-wide text-brand-muted col-span-1">{label}</dt>
      <dd className="text-sm text-brand-text col-span-2 break-words">{value}</dd>
    </div>
  )
}
