'use client'

import * as React from 'react'
import { Loader2, FileText, ExternalLink, Save } from 'lucide-react'
import {
  Drawer, DrawerBody, DrawerContent, DrawerFooter,
  DrawerHeader, DrawerTitle, DrawerDescription,
} from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  PatientStatusBadge, SessionStatusBadge,
  ApprovalStatusBadge, ApprovalTypeBadge,
} from '@/components/shared/status-badge'
import { toast } from '@/components/ui/toast'
import { etiquetaFrecuencia, FORM_LABEL, FREQ_LABEL, PATIENT_STATUS_LABEL, SELECT } from '@/lib/labels'
import { useT } from '@/lib/idiomas/cliente'
import { marca, type Texto } from '@/lib/idiomas/nucleo'

interface DrawerData {
  patient: {
    id: string; full_name: string; preferred_name: string; age_range: string | null
    phone: string; email: string | null; emergency_contact_name: string
    emergency_contact_phone: string; reason_for_consultation: string | null
    session_fee: number; is_free_tier: boolean; status: string
    onboarding_completed: boolean; intake_source: string
    coordinator_notes: string | null; ine_url: string | null
    agreement_url: string | null; created_at: string; therapist_id: string
    session_frequency: string | null; frequency_notes: string | null
    referred_by: string | null; is_internal_referral: boolean
    therapist: { id: string; preferred_name?: string; full_name?: string } | null
  }
  sessions: Array<{ id: string; scheduled_at: string; status: string }>
  payments: Array<{ id: string; amount: number; created_at: string; payment_method: string; receipt_verified: boolean }>
  approvals: Array<{ id: string; type: string; status: string; created_at: string }>
}

interface Props {
  patientId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  therapists?: Array<{ id: string; full_name: string; preferred_name: string | null }>
  onUpdated?: (id: string) => void
}

type TabKey = 'info' | 'editar' | 'documents' | 'sessions' | 'payments' | 'approvals'

export function PatientDrawer({ patientId, open, onOpenChange, therapists = [], onUpdated }: Props) {
  const { t, formatMxn, formatDateTime } = useT()
  const [data, setData] = React.useState<DrawerData | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [tab, setTab] = React.useState<TabKey>('info')
  const [saving, setSaving] = React.useState(false)
  const [edit, setEdit] = React.useState<Record<string, unknown>>({})

  React.useEffect(() => {
    if (!patientId || !open) return
    let cancelled = false
    setLoading(true)
    setTab('info')
    fetch(`/api/patients/${patientId}`)
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return
        if (res?.error) { toast.error(res.error); return }
        setData(res)
        setEdit({
          preferred_name: res.patient.preferred_name,
          full_name: res.patient.full_name,
          phone: res.patient.phone,
          email: res.patient.email || '',
          age_range: res.patient.age_range || '',
          emergency_contact_name: res.patient.emergency_contact_name,
          emergency_contact_phone: res.patient.emergency_contact_phone,
          reason_for_consultation: res.patient.reason_for_consultation || '',
          therapist_id: res.patient.therapist_id,
          session_fee: res.patient.session_fee,
          coordinator_notes: res.patient.coordinator_notes || '',
          status: res.patient.status,
          onboarding_completed: res.patient.onboarding_completed,
          session_frequency: res.patient.session_frequency || '',
          frequency_notes: res.patient.frequency_notes || '',
          referred_by: res.patient.referred_by || '',
          is_internal_referral: res.patient.is_internal_referral || false,
        })
      })
      .catch(() => toast.error(t('No se pudo cargar el registro.')))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [patientId, open])

  const handleSignedUrl = async (path: string, label: string) => {
    try {
      const res = await fetch(`/api/patients/${patientId}/signed-url?path=${encodeURIComponent(path)}`)
      const json = await res.json()
      if (json?.url) window.open(json.url, '_blank', 'noopener,noreferrer')
      else toast.error(t('No se pudo generar enlace para {etiqueta}.', { etiqueta: label }))
    } catch { toast.error(t('Error generando enlace.')) }
  }

  const handleStatusChange = async (status: 'paused' | 'discharged' | 'archived') => {
    if (!patientId) return
    // Pregunta con la etiqueta del estado (cambia según el nicho)
    if (!confirm(t('¿Confirmas cambiar el estado a "{estado}"?', { estado: t(PATIENT_STATUS_LABEL[status]) }))) return
    try {
      const res = await fetch(`/api/patients/${patientId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) { const j = await res.json().catch(() => ({})); toast.error(j?.error || t('No se pudo actualizar.')); return }
      toast.success(t('Actualizado.'))
      onUpdated?.(patientId)
      onOpenChange(false)
    } catch { toast.error(t('Error de red.')) }
  }

  const handleSaveEdit = async () => {
    if (!patientId) return
    setSaving(true)
    try {
      const payload = {
        preferred_name: edit.preferred_name,
        phone: edit.phone,
        email: edit.email || null,
        age_range: edit.age_range || null,
        emergency_contact_name: edit.emergency_contact_name,
        emergency_contact_phone: edit.emergency_contact_phone,
        reason_for_consultation: edit.reason_for_consultation || null,
        therapist_id: edit.therapist_id,
        session_fee: Number(edit.session_fee),
        coordinator_notes: edit.coordinator_notes || null,
        status: edit.status,
        onboarding_completed: edit.onboarding_completed,
        session_frequency: edit.session_frequency || null,
        frequency_notes: edit.frequency_notes || null,
        referred_by: edit.referred_by || null,
        is_internal_referral: Boolean(edit.is_internal_referral),
      }
      const res = await fetch(`/api/patients/${patientId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo guardar.')); return }
      toast.success(t('Cambios guardados.'))
      onUpdated?.(patientId)
      setData((prev) => prev ? { ...prev, patient: { ...prev.patient, ...payload, ...json } } : prev)
      setTab('info')
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  const TABS: [TabKey, string][] = [
    ['info', t('Info')], ['editar', t('Editar')], ['documents', t('Documentos')],
    ['sessions', t('{Sesiones}')], ['payments', t('Pagos')], ['approvals', t('Aprobaciones')],
  ]

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{data?.patient?.preferred_name || t('{Persona}')}</DrawerTitle>
          <DrawerDescription>
            {data?.patient ? (
              <span className="flex items-center gap-2">
                <PatientStatusBadge status={data.patient.status} />
                {data.patient.is_free_tier && <Badge variant="purple">{t('Gratuito')}</Badge>}
              </span>
            ) : t('Cargando…')}
          </DrawerDescription>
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
                  <Row label={t('Nombre legal')} value={data.patient.full_name} />
                  <Row label={t('Nombre preferido')} value={data.patient.preferred_name} />
                  <Row label={t('Edad')} value={data.patient.age_range || '—'} />
                  <Row label={t('Teléfono')} value={data.patient.phone} />
                  <Row label={t('Email')} value={data.patient.email || '—'} />
                  <Row label={t('Contacto de emergencia')} value={`${data.patient.emergency_contact_name} · ${data.patient.emergency_contact_phone}`} />
                  <Row label={t('Motivo de consulta')} value={data.patient.reason_for_consultation || '—'} />
                  <Row label={t('{Profesional}')} value={data.patient.therapist?.preferred_name || data.patient.therapist?.full_name || '—'} />
                  <Row label={t('Cuota de {sesion}')} value={data.patient.is_free_tier ? t(SELECT.freeRoom) : formatMxn(data.patient.session_fee)} />
                  <Row label={t('Frecuencia de {sesiones}')} value={etiquetaFrecuencia(t, data.patient.session_frequency)} />
                  {data.patient.frequency_notes && (
                    <Row label={t('Nota de frecuencia')} value={data.patient.frequency_notes} />
                  )}
                  <Row label={t('Referido por')} value={data.patient.referred_by || '—'} />
                  {data.patient.referred_by && (
                    <Row label={t('Referido interno')} value={data.patient.is_internal_referral ? t('Sí (de la {organizacion})') : t('No')} />
                  )}
                  <Row label={t('Fuente de alta', undefined, 'registro')} value={data.patient.intake_source} />
                  <Row label={t('Notas de coordinación')} value={data.patient.coordinator_notes || '—'} />
                  <Row label={t('Alta', undefined, 'registro')} value={formatDateTime(data.patient.created_at)} />
                </dl>
              )}

              {tab === 'editar' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label={t('Nombre preferido *')} value={String(edit.preferred_name || '')}
                      onChange={(e) => setEdit((p) => ({ ...p, preferred_name: e.target.value }))} />
                    <Input label={t('Nombre legal *')} value={String(edit.full_name || '')}
                      onChange={(e) => setEdit((p) => ({ ...p, full_name: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label={t('Teléfono *')} value={String(edit.phone || '')}
                      onChange={(e) => setEdit((p) => ({ ...p, phone: e.target.value }))} />
                    <Input label={t('Email')} type="email" value={String(edit.email || '')}
                      onChange={(e) => setEdit((p) => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label={t('Edad')} value={String(edit.age_range || '')}
                      placeholder={t('ej: 32 años')}
                      onChange={(e) => setEdit((p) => ({ ...p, age_range: e.target.value }))} />
                    <Input label={t(FORM_LABEL.sessionFee)} type="number" min={0} value={String(edit.session_fee ?? '')}
                      onChange={(e) => setEdit((p) => ({ ...p, session_fee: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label={t('Contacto emergencia (nombre)')} value={String(edit.emergency_contact_name || '')}
                      onChange={(e) => setEdit((p) => ({ ...p, emergency_contact_name: e.target.value }))} />
                    <Input label={t('Contacto emergencia (tel)')} value={String(edit.emergency_contact_phone || '')}
                      onChange={(e) => setEdit((p) => ({ ...p, emergency_contact_phone: e.target.value }))} />
                  </div>
                  {therapists.length > 0 && (
                    <SelectField label={t(FORM_LABEL.therapistAssigned)}
                      value={String(edit.therapist_id || '')}
                      onValueChange={(v) => setEdit((p) => ({ ...p, therapist_id: v }))}
                      options={therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name }))} />
                  )}
                  <SelectField label={t('Estado')}
                    value={String(edit.status || 'active')}
                    onValueChange={(v) => setEdit((p) => ({ ...p, status: v }))}
                    options={[
                      { value: 'active', label: t(PATIENT_STATUS_LABEL.active) },
                      { value: 'paused', label: t(PATIENT_STATUS_LABEL.paused) },
                      { value: 'discharged', label: t(PATIENT_STATUS_LABEL.discharged) },
                      { value: 'archived', label: t(PATIENT_STATUS_LABEL.archived) },
                    ]} />
                  <SelectField label={t('Onboarding')}
                    value={edit.onboarding_completed ? 'true' : 'false'}
                    onValueChange={(v) => setEdit((p) => ({ ...p, onboarding_completed: v === 'true' }))}
                    options={[{ value: 'true', label: t('Completo') }, { value: 'false', label: t('Incompleto') }]} />
                  <Textarea label={t('Motivo de consulta')} value={String(edit.reason_for_consultation || '')}
                    onChange={(e) => setEdit((p) => ({ ...p, reason_for_consultation: e.target.value }))} />
                  <SelectField label={t('Frecuencia de {sesiones}')}
                    value={String(edit.session_frequency || '')}
                    onValueChange={(v) => setEdit((p) => ({ ...p, session_frequency: v || null }))}
                    options={[
                      { value: 'weekly', label: t(FREQ_LABEL.weekly) },
                      { value: 'biweekly', label: t(FREQ_LABEL.biweekly) },
                    ]} />
                  <Input label={t('Referido por (nombre)')} value={String(edit.referred_by || '')}
                    placeholder={t('Nombre de quien lo refirió')}
                    onChange={(e) => setEdit((p) => ({ ...p, referred_by: e.target.value }))} />
                  {Boolean(edit.referred_by) && (
                    <SelectField label={t('¿Referido desde dentro de la {organizacion}?')}
                      value={edit.is_internal_referral ? 'true' : 'false'}
                      onValueChange={(v) => setEdit((p) => ({ ...p, is_internal_referral: v === 'true' }))}
                      options={[{ value: 'false', label: t('No (externo)') }, { value: 'true', label: t('Sí (de la {organizacion})') }]} />
                  )}
                  <Textarea label={t('Notas de coordinación')} value={String(edit.coordinator_notes || '')}
                    onChange={(e) => setEdit((p) => ({ ...p, coordinator_notes: e.target.value }))} />
                  <Button onClick={handleSaveEdit} disabled={saving} leftIcon={saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}>
                    {saving ? t('Guardando…') : t('Guardar cambios')}
                  </Button>
                </div>
              )}

              {tab === 'documents' && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <p className="text-xs uppercase tracking-wide text-brand-muted font-medium">{t('Documentos de alta', undefined, 'registro')}</p>
                    <DocumentRow label={t('INE / Identificación')} url={data.patient.ine_url} onView={(p) => handleSignedUrl(p, 'INE')} />
                    <DocumentRow label={t('Carta de acuerdo')} url={data.patient.agreement_url} onView={(p) => handleSignedUrl(p, t('Carta de acuerdo'))} />
                  </div>
                  <DocumentsSection patientId={patientId!} />
                </div>
              )}

              {tab === 'sessions' && (
                <ul className="divide-y divide-brand-border">
                  {data.sessions.length === 0 ? (
                    <li className="py-8 text-center text-sm text-brand-muted">{t('Sin {sesiones} registradas.')}</li>
                  ) : data.sessions.map((s) => (
                    <li key={s.id} className="py-3 flex items-center justify-between gap-3">
                      <span className="text-sm text-brand-text">{formatDateTime(s.scheduled_at)}</span>
                      <SessionStatusBadge status={s.status} />
                    </li>
                  ))}
                </ul>
              )}

              {tab === 'payments' && (
                <ul className="divide-y divide-brand-border">
                  {data.payments.length === 0 ? (
                    <li className="py-8 text-center text-sm text-brand-muted">{t('Sin pagos registrados.')}</li>
                  ) : data.payments.map((p) => (
                    <li key={p.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">{formatMxn(p.amount)}</p>
                        <p className="text-xs text-brand-muted">{formatDateTime(p.created_at)} · {p.payment_method === 'transfer' ? t('Transferencia') : t('Efectivo')}</p>
                      </div>
                      {p.receipt_verified ? <Badge variant="success">{t('Verificado')}</Badge> : <Badge variant="warning">{t('Pendiente')}</Badge>}
                    </li>
                  ))}
                </ul>
              )}

              {tab === 'approvals' && (
                <ul className="divide-y divide-brand-border">
                  {data.approvals.length === 0 ? (
                    <li className="py-8 text-center text-sm text-brand-muted">{t('Sin solicitudes asociadas.')}</li>
                  ) : data.approvals.map((a) => (
                    <li key={a.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <ApprovalTypeBadge type={a.type} />
                        <span className="text-xs text-brand-muted">{formatDateTime(a.created_at)}</span>
                      </div>
                      <ApprovalStatusBadge status={a.status} />
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </DrawerBody>
        <DrawerFooter>
          {data?.patient.status === 'active' && tab !== 'editar' && (
            <>
              <Button variant="ghost" onClick={() => handleStatusChange('paused')}>{t('Pausar')}</Button>
              <Button variant="subtle" onClick={() => handleStatusChange('discharged')}>{t('Dar de alta', undefined, 'cierre')}</Button>
            </>
          )}
          {tab !== 'editar' && (
            <Button variant="danger" onClick={() => handleStatusChange('archived')}
              disabled={!data || data.patient.status === 'archived'}>{t('Archivar')}</Button>
          )}
        </DrawerFooter>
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

const DOC_TYPE_LABELS: Record<string, Texto> = {
  comprobante_pago: marca('Comprobante de pago'),
  carta_aceptacion: marca('Carta de aceptación'),
  acuerdo_confidencialidad: marca('Acuerdo de confidencialidad'),
  identificacion: marca('Identificación'),
  otro: marca('Otro'),
}

function DocumentsSection({ patientId }: { patientId: string }) {
  const { t, locale } = useT()
  const [docs, setDocs] = React.useState<Array<{ id: string; document_type: string; description: string | null; file_name: string; created_at: string }>>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    setLoading(true)
    fetch(`/api/patients/${patientId}/documents`)
      .then((r) => r.json())
      .then((data) => setDocs(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [patientId])

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs uppercase tracking-wide text-brand-muted font-medium">{t('Documentos adicionales')}</p>
      {loading ? (
        <p className="text-xs text-brand-muted py-2">{t('Cargando…')}</p>
      ) : docs.length === 0 ? (
        <p className="text-xs text-brand-muted py-2">{t('Sin documentos adjuntos aún.')}</p>
      ) : (
        docs.map((d) => (
          <div key={d.id} className="flex items-center justify-between gap-3 rounded-lg border border-brand-border bg-brand-surface-2 px-3 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <FileText size={14} className="text-brand-muted shrink-0" />
              <div className="min-w-0">
                <p className="text-sm truncate">{d.description || d.file_name}</p>
                <p className="text-xs text-brand-muted">{DOC_TYPE_LABELS[d.document_type] ? t(DOC_TYPE_LABELS[d.document_type]) : d.document_type} · {new Date(d.created_at).toLocaleDateString(locale, { timeZone: 'America/Mexico_City' })}</p>
              </div>
            </div>
          </div>
        ))
      )}
      <p className="text-xs text-brand-muted italic mt-1">
        {t('Para subir documentos, configura Supabase Storage (bucket: patient-documents).')}
      </p>
    </div>
  )
}

function DocumentRow({ label, url, onView }: { label: string; url: string | null; onView: (path: string) => void }) {
  const { t } = useT()
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-brand-border bg-brand-surface-2 px-3 py-2.5">
      <div className="flex items-center gap-2 min-w-0">
        <FileText size={16} className="text-brand-muted shrink-0" />
        <span className="text-sm truncate">{label}</span>
      </div>
      {url ? (
        <Button size="sm" variant="outline" onClick={() => onView(url)} rightIcon={<ExternalLink size={14} />}>{t('Ver')}</Button>
      ) : (
        <Badge variant="warning">{t('Falta')}</Badge>
      )}
    </div>
  )
}
