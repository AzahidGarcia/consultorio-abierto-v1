'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ChevronRight, Pencil, Upload, Trash2, Loader2, FileText, Download, Repeat2, XCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter,
} from '@/components/ui/modal'
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { PatientStatusBadge, SessionStatusBadge } from '@/components/shared/status-badge'
import { toast } from '@/components/ui/toast'
import { LigaDePago } from '@/components/modules/pagos/liga-de-pago'
import { FREQ_LABEL, PATIENT_STATUS_LABEL, SELECT } from '@/lib/labels'
import { useT } from '@/lib/idiomas/cliente'
import { marca, type Texto, traducirOpciones } from '@/lib/idiomas/nucleo'
import { Trans } from '@/lib/idiomas/trans'

const DOC_TYPE_LABELS: Record<string, Texto> = {
  comprobante_pago: marca('Comprobante de pago'),
  carta_aceptacion: marca('Carta de aceptación'),
  acuerdo_confidencialidad: marca('Acuerdo de confidencialidad'),
  identificacion: marca('Identificación (INE)'),
  otro: marca('Otro'),
}

const DOC_TYPE_OPTIONS = Object.entries(DOC_TYPE_LABELS).map(([value, label]) => ({ value, label }))

const MAX_FILE_BYTES = 4 * 1024 * 1024
const MAX_UPLOAD_TARGET = 3.5 * 1024 * 1024

async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = url
    })
    const MAX_DIM = 2000
    let w = img.naturalWidth; let h = img.naturalHeight
    if (w > MAX_DIM || h > MAX_DIM) {
      const s = Math.min(MAX_DIM / w, MAX_DIM / h)
      w = Math.round(w * s); h = Math.round(h * s)
    }
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
    const name = file.name.replace(/\.[^/.]+$/, '.jpg')
    for (const q of [0.85, 0.75, 0.65, 0.50, 0.40]) {
      const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', q))
      if (blob.size <= MAX_UPLOAD_TARGET) return new File([blob], name, { type: 'image/jpeg' })
    }
    const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', 0.35))
    return new File([blob], name, { type: 'image/jpeg' })
  } finally {
    URL.revokeObjectURL(url)
  }
}

const STATUS_OPTIONS = [
  { value: 'active', label: PATIENT_STATUS_LABEL.active },
  { value: 'paused', label: PATIENT_STATUS_LABEL.paused },
  { value: 'discharged', label: PATIENT_STATUS_LABEL.discharged },
  { value: 'archived', label: PATIENT_STATUS_LABEL.archived },
]

const FREQ_OPTIONS = [
  { value: 'weekly', label: FREQ_LABEL.weekly },
  { value: 'biweekly', label: FREQ_LABEL.biweekly },
]

interface Patient {
  id: string
  full_name: string
  preferred_name: string
  age_range: string | null
  phone: string
  email: string | null
  emergency_contact_name: string
  emergency_contact_phone: string
  reason_for_consultation: string | null
  status: string
  session_fee: number
  is_free_tier: boolean
  onboarding_completed: boolean
  coordinator_notes: string | null
  therapist_notes: string | null
  created_at: string
  session_frequency: string | null
  frequency_notes: string | null
  referred_by: string | null
  is_internal_referral: boolean
  intake_source: string
  therapist_id: string
  therapist: { id: string; full_name: string; preferred_name: string | null } | null
  display_id: string | null
}

interface Session {
  id: string; scheduled_at: string; status: string; duration_minutes: number
  session_notes: string | null; session_notes_author_id: string | null
  session_notes_updated_at: string | null
}
interface Payment {
  id: string; amount: number; created_at: string; payment_method: string; receipt_verified: boolean
}
interface Document {
  id: string; document_type: string; description: string | null; file_name: string
  file_size: number | null; file_path: string; created_at: string
}
interface Therapist { id: string; full_name: string; preferred_name: string | null }
interface ActiveSeries {
  id: string; day_of_week: number; time_of_day: string
  started_at: string; interval_weeks: number; therapist_id: string
}

const DAY_NAMES = [marca('domingo'), marca('lunes'), marca('martes'), marca('miércoles'), marca('jueves'), marca('viernes'), marca('sábado')]

interface Props {
  patient: Patient
  sessions: Session[]
  payments: Payment[]
  documents: Document[]
  therapists: Therapist[]
  authorsMap: Record<string, string>
  activeSeries: ActiveSeries | null
}

export function AdminPatientDetailClient({ patient: initial, sessions, payments, documents: initialDocs, therapists, authorsMap, activeSeries: initialSeries }: Props) {
  const { t, locale, formatMxn, formatDateTime, formatTimeOfDayMx, formatNumero } = useT()
  const router = useRouter()
  const [patient, setPatient] = React.useState(initial)
  const [docs, setDocs] = React.useState(initialDocs)
  const [currentSeries, setCurrentSeries] = React.useState<ActiveSeries | null>(initialSeries ?? null)
  const [cancellingSeries, setCancellingSeries] = React.useState(false)

  // Edit personal modal
  const [editPersonal, setEditPersonal] = React.useState(false)
  const [formPersonal, setFormPersonal] = React.useState({
    full_name: initial.full_name, preferred_name: initial.preferred_name,
    phone: initial.phone, email: initial.email || '',
    age_range: initial.age_range || '',
    emergency_contact_name: initial.emergency_contact_name,
    emergency_contact_phone: initial.emergency_contact_phone,
  })

  // Edit proceso modal
  const [editProcess, setEditProcess] = React.useState(false)
  const [formProcess, setFormProcess] = React.useState({
    status: initial.status,
    session_fee: String(initial.session_fee),
    onboarding_completed: initial.onboarding_completed,
    therapist_id: initial.therapist_id,
    session_frequency: initial.session_frequency || '',
    frequency_notes: initial.frequency_notes || '',
    reason_for_consultation: initial.reason_for_consultation || '',
    referred_by: initial.referred_by || '',
    coordinator_notes: initial.coordinator_notes || '',
  })

  // Upload modal
  const [showUpload, setShowUpload] = React.useState(false)
  const [uploadFile, setUploadFile] = React.useState<File | null>(null)
  const [uploadType, setUploadType] = React.useState('otro')
  const [uploadDesc, setUploadDesc] = React.useState('')
  const [uploading, setUploading] = React.useState(false)
  const [uploadMsg, setUploadMsg] = React.useState(t('Subiendo…'))

  const [saving, setSaving] = React.useState(false)
  const [deletingDoc, setDeletingDoc] = React.useState<string | null>(null)
  const [downloadingDoc, setDownloadingDoc] = React.useState<string | null>(null)
  const [notesSession, setNotesSession] = React.useState<Session | null>(null)

  const therapistName = patient.therapist?.preferred_name || patient.therapist?.full_name || '—'

  const handleCancelSeries = async () => {
    if (!currentSeries) return
    if (!confirm(t('¿Cancelar la serie recurrente? Esto cancelará todas las {sesiones} futuras pendientes.'))) return
    setCancellingSeries(true)
    try {
      const res = await fetch(`/api/sessions/recurrence/${currentSeries.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo cancelar la serie.')); return }
      toast.success(t('Serie cancelada. Las {sesiones} futuras han sido canceladas.'))
      setCurrentSeries(null)
    } catch { toast.error(t('Error de conexión.'))
    } finally { setCancellingSeries(false) }
  }

  const patch = async (body: Record<string, unknown>) => {
    setSaving(true)
    try {
      const res = await fetch(`/api/patients/${patient.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo guardar.')); return false }
      setPatient((p) => ({ ...p, ...json }))
      router.refresh()
      return true
    } catch {
      toast.error(t('Error de red.'))
      return false
    } finally { setSaving(false) }
  }

  const handleSavePersonal = async () => {
    const ok = await patch({
      full_name: formPersonal.full_name,
      preferred_name: formPersonal.preferred_name,
      phone: formPersonal.phone,
      email: formPersonal.email || null,
      age_range: formPersonal.age_range || null,
      emergency_contact_name: formPersonal.emergency_contact_name,
      emergency_contact_phone: formPersonal.emergency_contact_phone,
    })
    if (ok) { setEditPersonal(false); toast.success(t('Datos personales actualizados.')) }
  }

  const handleSaveProcess = async () => {
    const ok = await patch({
      status: formProcess.status,
      session_fee: Number(formProcess.session_fee),
      onboarding_completed: formProcess.onboarding_completed,
      therapist_id: formProcess.therapist_id,
      session_frequency: formProcess.session_frequency || null,
      frequency_notes: formProcess.frequency_notes || null,
      reason_for_consultation: formProcess.reason_for_consultation || null,
      referred_by: formProcess.referred_by || null,
      coordinator_notes: formProcess.coordinator_notes || null,
    })
    if (ok) { setEditProcess(false); toast.success(t('Proceso actualizado.')) }
  }

  const handleUpload = async () => {
    if (!uploadFile) { toast.error(t('Selecciona un archivo.')); return }
    setUploading(true)
    let fileToUpload = uploadFile
    if (fileToUpload.type.startsWith('image/') && fileToUpload.size > MAX_UPLOAD_TARGET) {
      setUploadMsg(t('Comprimiendo imagen…'))
      try { fileToUpload = await compressImageFile(fileToUpload) } catch { /* usa original */ }
    }
    if (fileToUpload.size > MAX_FILE_BYTES) {
      toast.error(t('El archivo pesa {mb} MB. Usa un archivo de menos de 4 MB.', { mb: formatNumero(fileToUpload.size / 1024 / 1024, 1) }))
      setUploading(false)
      return
    }
    setUploadMsg(t('Subiendo…'))
    try {
      const fd = new FormData()
      fd.append('file', fileToUpload)
      fd.append('document_type', uploadType)
      if (uploadDesc) fd.append('description', uploadDesc)
      const res = await fetch(`/api/patients/${patient.id}/documents`, { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al subir.')); return }
      setDocs((prev) => [json, ...prev])
      toast.success(t('Documento subido correctamente.'))
      setShowUpload(false)
      setUploadFile(null)
      setUploadType('otro')
      setUploadDesc('')
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setUploading(false)
      setUploadMsg(t('Subiendo…'))
    }
  }

  const handleDeleteDoc = async (doc: Document) => {
    if (!confirm(t('¿Eliminar "{archivo}"?', { archivo: doc.file_name }))) return
    setDeletingDoc(doc.id)
    try {
      const res = await fetch(`/api/patients/${patient.id}/documents?doc_id=${doc.id}`, { method: 'DELETE' })
      if (!res.ok) { toast.error(t('No se pudo eliminar.')); return }
      setDocs((prev) => prev.filter((d) => d.id !== doc.id))
      toast.success(t('Documento eliminado.'))
    } catch { toast.error(t('Error de red.'))
    } finally { setDeletingDoc(null) }
  }

  const handleDownloadDoc = async (doc: Document) => {
    setDownloadingDoc(doc.id)
    try {
      const res = await fetch(`/api/patients/${patient.id}/documents?doc_id=${doc.id}`)
      const json = await res.json()
      if (!res.ok || !json.url) { toast.error(t('No se pudo generar el enlace de descarga.')); return }
      window.open(json.url, '_blank', 'noopener,noreferrer')
    } catch { toast.error(t('Error de red.'))
    } finally { setDownloadingDoc(null) }
  }

  return (
    <div className="max-w-5xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-brand-muted mb-5">
        <Link href="/admin/pacientes" className="hover:text-brand-text flex items-center gap-1">
          <ArrowLeft size={13} />
          {t('{Personas}')}
        </Link>
        <ChevronRight size={12} />
        <span className="text-brand-text font-medium truncate max-w-[200px]">
          {patient.preferred_name || patient.full_name}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-titulos text-2xl font-bold text-brand-text">
              {patient.preferred_name || patient.full_name}
            </h1>
            {patient.display_id && (
              <span className="text-xs font-mono text-brand-muted/70 mt-1">{patient.display_id}</span>
            )}
          </div>
          <p className="text-sm text-brand-muted mt-0.5">
            {t('Alta {fecha} · {Profesional}: {therapistName}', { fecha: formatDateTime(patient.created_at), therapistName }, 'registro')}</p>
        </div>
        <div className="flex items-center gap-2">
          <PatientStatusBadge status={patient.status} />
          {patient.is_free_tier ? (
            <Badge variant="purple">{t('Gratuito')}</Badge>
          ) : (
            <Badge variant="teal">{formatMxn(patient.session_fee)}</Badge>
          )}
        </div>
      </div>

      {/* Active series banner */}
      {currentSeries && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-brand-teal/30 bg-brand-teal/5 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Repeat2 size={16} className="text-brand-teal shrink-0" />
            <div className="text-sm text-brand-text">
              <span className="font-medium">{t('Serie semanal activa')}</span>
              <span className="text-brand-muted mx-1.5">·</span>
              <span>{t('Cada {dia} a las {hora}', { dia: t(DAY_NAMES[currentSeries.day_of_week]), hora: formatTimeOfDayMx(currentSeries.time_of_day) })}</span>
              <span className="text-brand-muted mx-1.5">·</span>
              <span className="text-brand-muted text-xs">
                {t('desde {fecha}', { fecha: new Date(currentSeries.started_at + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) })}
              </span>
            </div>
          </div>
          <Button
            size="sm"
            variant="ghost"
            leftIcon={cancellingSeries ? <Loader2 size={13} className="animate-spin" /> : <XCircle size={13} />}
            disabled={cancellingSeries}
            onClick={handleCancelSeries}
            className="text-brand-red hover:bg-brand-red/10 shrink-0"
          >
            {t('Cancelar serie')}
          </Button>
        </div>
      )}

      {/* Top cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 mb-4 stagger-list">
        {/* Datos personales */}
        <Card className="card-lift border border-brand-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between gap-2 flex-wrap text-sm">
              {t('Datos personales')}
              <Button size="sm" variant="ghost" leftIcon={<Pencil size={13} />}
                onClick={() => { setFormPersonal({ full_name: patient.full_name, preferred_name: patient.preferred_name, phone: patient.phone, email: patient.email || '', age_range: patient.age_range || '', emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone }); setEditPersonal(true) }}>
                {t('Editar')}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-2">
              <Row label={t('Nombre legal')} value={patient.full_name} />
              <Row label={t('Teléfono')} value={patient.phone} />
              <Row label={t('Email')} value={patient.email || '—'} />
              <Row label={t('Edad')} value={patient.age_range || '—'} />
              <Row label={t('Emergencia')} value={`${patient.emergency_contact_name} · ${patient.emergency_contact_phone}`} />
            </dl>
          </CardContent>
        </Card>

        {/* Proceso */}
        <Card className="card-lift border border-brand-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between gap-2 flex-wrap text-sm">
              {t('Proceso')}
              <Button size="sm" variant="ghost" leftIcon={<Pencil size={13} />}
                onClick={() => { setFormProcess({ status: patient.status, session_fee: String(patient.session_fee), onboarding_completed: patient.onboarding_completed, therapist_id: patient.therapist_id, session_frequency: patient.session_frequency || '', frequency_notes: patient.frequency_notes || '', reason_for_consultation: patient.reason_for_consultation || '', referred_by: patient.referred_by || '', coordinator_notes: patient.coordinator_notes || '' }); setEditProcess(true) }}>
                {t('Editar')}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-2">
              <div className="grid grid-cols-3 gap-3 text-sm">
                <dt className="text-xs uppercase tracking-wide text-brand-muted col-span-1">{t('Estado')}</dt>
                <dd className="col-span-2"><PatientStatusBadge status={patient.status} /></dd>
              </div>
              <Row
                label={t('Cuota')}
                value={patient.is_free_tier ? t(SELECT.freeRoom) : formatMxn(patient.session_fee)}
              />
              <Row label={t('Motivo')} value={patient.reason_for_consultation || '—'} />
              <Row label={t('{Profesional}')} value={therapistName} />
              <div className="grid grid-cols-3 gap-3 text-sm">
                <dt className="text-xs uppercase tracking-wide text-brand-muted col-span-1">{t('Onboarding')}</dt>
                <dd className="col-span-2">
                  {patient.onboarding_completed
                    ? <Badge variant="success">{t('Completo')}</Badge>
                    : <Badge variant="warning">{t('Incompleto')}</Badge>}
                </dd>
              </div>
              <Row label={t('Fuente')} value={patient.intake_source || '—'} />
              {patient.session_frequency && (
                <Row label={t('Frecuencia')} value={patient.session_frequency in FREQ_LABEL ? t(FREQ_LABEL[patient.session_frequency as keyof typeof FREQ_LABEL]) : patient.session_frequency} />
              )}
              {patient.referred_by && (
                <Row label={t('Referido por')} value={patient.referred_by} />
              )}
              <Row label={t('Notas')} value={patient.coordinator_notes || '—'} />
            </dl>
          </CardContent>
        </Card>

        {/* Documentos */}
        <Card className="card-lift border border-brand-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between gap-2 flex-wrap text-sm">
              {t('Documentos')}
              <Button size="sm" variant="ghost" leftIcon={<Upload size={13} />}
                onClick={() => setShowUpload(true)}>
                {t('Subir')}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* INE / Acuerdo legacy fields */}
            <ul className="text-sm flex flex-col gap-2 mb-3">
              <li className="flex items-center justify-between">
                <span className="text-xs text-brand-muted uppercase tracking-wide">{t('INE')}</span>
                {(patient as never as Record<string, unknown>).ine_url ? <Badge variant="success">{t('Cargado')}</Badge> : <Badge variant="warning">{t('Falta')}</Badge>}
              </li>
              <li className="flex items-center justify-between">
                <span className="text-xs text-brand-muted uppercase tracking-wide">{t('Carta de acuerdo')}</span>
                {(patient as never as Record<string, unknown>).agreement_url ? <Badge variant="success">{t('Cargado')}</Badge> : <Badge variant="warning">{t('Falta')}</Badge>}
              </li>
            </ul>
            {docs.length > 0 && (
              <>
                <div className="border-t border-brand-border pt-2 mt-1">
                  <p className="text-xs text-brand-muted uppercase tracking-wide mb-2">{t('Archivos adjuntos')}</p>
                  <ul className="flex flex-col gap-1.5">
                    {docs.map((doc) => (
                      <li key={doc.id} className="flex items-center gap-2 group">
                        <FileText size={13} className="text-brand-teal shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-brand-text truncate">{doc.file_name}</p>
                          <p className="text-xs text-brand-muted">{t(DOC_TYPE_LABELS[doc.document_type] ?? doc.document_type)}</p>
                        </div>
                        <button
                          onClick={() => handleDownloadDoc(doc)}
                          disabled={downloadingDoc === doc.id}
                          className="p-1 rounded text-brand-muted hover:text-brand-teal opacity-0 group-hover:opacity-100 transition-all shrink-0"
                          title={t('Descargar')}
                        >
                          {downloadingDoc === doc.id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                        </button>
                        <button
                          onClick={() => handleDeleteDoc(doc)}
                          disabled={deletingDoc === doc.id}
                          className="p-1 rounded text-brand-muted hover:text-brand-red opacity-0 group-hover:opacity-100 transition-all shrink-0"
                          title={t('Eliminar')}
                        >
                          {deletingDoc === doc.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Clinical notes history */}
      {(() => {
        const noted = sessions.filter((s) => s.session_notes && s.session_notes.trim().length > 0)
        return (
          <Card className="card-lift border border-brand-border mb-4">
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <FileText size={14} className="text-brand-teal" />
                {t('Historial: {notas} ({n})', { n: noted.length })}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {noted.length === 0 ? (
                <p className="text-sm text-brand-muted py-2">{t('Sin {notas} registradas.')}</p>
              ) : (
                <div className="flex flex-col gap-4">
                  {noted.map((s) => (
                    <div key={s.id} className="rounded-xl border border-brand-border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <SessionStatusBadge status={s.status} />
                          <span className="text-xs text-brand-muted">{t('{fecha} · {duration_minutes} min', { fecha: formatDateTime(s.scheduled_at), duration_minutes: s.duration_minutes })}</span>
                        </div>
                        {s.session_notes_author_id && (
                          <span className="text-xs text-brand-muted">
                            <Trans texto={t('Escrita por <1>{nombre}</1>', { nombre: authorsMap[s.session_notes_author_id] || t('{Profesional}') })} partes={[<span className="font-medium text-brand-text" />]} />
                            {s.session_notes_updated_at && <> · {formatDateTime(s.session_notes_updated_at)}</>}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-brand-text leading-relaxed whitespace-pre-wrap">
                        {s.session_notes}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )
      })()}

      {/* Sessions + Payments */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 stagger-list">
        <Card className="card-lift border border-brand-border">
          <CardHeader><CardTitle className="text-sm">{t('{Sesiones} recientes ({n})', { n: sessions.length })}</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('Fecha')}</TableHead>
                  <TableHead>{t('Estado')}</TableHead>
                  <TableHead>{t('{Nota}')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.length === 0 ? (
                  <TableEmpty colSpan={3} message={t('Sin {sesiones}.')} />
                ) : sessions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-xs">{formatDateTime(s.scheduled_at)}</TableCell>
                    <TableCell><SessionStatusBadge status={s.status} /></TableCell>
                    <TableCell>
                      {s.session_notes && s.session_notes.trim().length > 0 ? (
                        <button
                          onClick={() => setNotesSession(s)}
                          className="text-brand-teal hover:underline text-xs flex items-center gap-1"
                        >
                          <FileText size={12} />{' '}{t('Ver nota')}
                        </button>
                      ) : s.status === 'cancelled' ? (
                        <span className="text-xs text-brand-muted">—</span>
                      ) : (
                        <span className="text-xs text-brand-muted">{t('Sin nota')}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="card-lift border border-brand-border">
          <CardHeader><CardTitle className="text-sm">{t('Pagos recientes')}</CardTitle></CardHeader>
          {/* Liga de pago en línea: solo aparece si PAGOS_EN_LINEA está activo */}
          <LigaDePago patientId={patient.id} cuota={Number(patient.session_fee) || 0} />
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('Fecha')}</TableHead>
                  <TableHead>{t('Monto')}</TableHead>
                  <TableHead>{t('Método')}</TableHead>
                  <TableHead>{t('Verificado')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.length === 0 ? (
                  <TableEmpty colSpan={4} message={t('Sin pagos.')} />
                ) : payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{formatDateTime(p.created_at)}</TableCell>
                    <TableCell>{formatMxn(p.amount)}</TableCell>
                    <TableCell>{p.payment_method === 'transfer' ? t('Transferencia') : t('Efectivo')}</TableCell>
                    <TableCell>
                      {p.receipt_verified ? <Badge variant="success">{t('Sí')}</Badge> : <Badge variant="warning">{t('Pendiente')}</Badge>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Edit personal */}
      <Modal open={editPersonal} onOpenChange={(o) => !o && setEditPersonal(false)}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Editar datos personales')}</ModalTitle>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Nombre legal')} value={formPersonal.full_name} onChange={(e) => setFormPersonal((p) => ({ ...p, full_name: e.target.value }))} />
              <Input label={t('¿Cómo le llaman?')} value={formPersonal.preferred_name} onChange={(e) => setFormPersonal((p) => ({ ...p, preferred_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Teléfono')} value={formPersonal.phone} onChange={(e) => setFormPersonal((p) => ({ ...p, phone: e.target.value }))} />
              <Input label={t('Email')} type="email" value={formPersonal.email} onChange={(e) => setFormPersonal((p) => ({ ...p, email: e.target.value }))} />
            </div>
            <Input label={t('Edad')} value={formPersonal.age_range} placeholder={t('ej: 32 años')} onChange={(e) => setFormPersonal((p) => ({ ...p, age_range: e.target.value }))} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Contacto emergencia')} value={formPersonal.emergency_contact_name} onChange={(e) => setFormPersonal((p) => ({ ...p, emergency_contact_name: e.target.value }))} />
              <Input label={t('Tel. emergencia')} value={formPersonal.emergency_contact_phone} onChange={(e) => setFormPersonal((p) => ({ ...p, emergency_contact_phone: e.target.value }))} />
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setEditPersonal(false)} disabled={saving}>{t('Cancelar')}</Button>
            <Button onClick={handleSavePersonal} loading={saving}>{t('Guardar cambios')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Edit proceso */}
      <Modal open={editProcess} onOpenChange={(o) => !o && setEditProcess(false)}>
        <ModalContent className="max-w-lg">
          <ModalHeader>
            <ModalTitle>{t('Editar: {proceso}')}</ModalTitle>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SelectField
                label={t('Estado')}
                value={formProcess.status}
                onValueChange={(v) => setFormProcess((p) => ({ ...p, status: v }))}
                options={traducirOpciones(t, STATUS_OPTIONS)}
              />
              <Input
                label={t('Cuota (MXN)')}
                type="number"
                min={0}
                value={formProcess.session_fee}
                onChange={(e) => setFormProcess((p) => ({ ...p, session_fee: e.target.value }))}
                helper={t('0 = sin costo')}
              />
            </div>
            <SelectField
              label={t('{Profesional}')}
              value={formProcess.therapist_id}
              onValueChange={(v) => setFormProcess((p) => ({ ...p, therapist_id: v }))}
              options={therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name }))}
            />
            <SelectField
              label={t('Frecuencia de {sesiones}')}
              value={formProcess.session_frequency}
              onValueChange={(v) => setFormProcess((p) => ({ ...p, session_frequency: v }))}
              options={traducirOpciones(t, FREQ_OPTIONS)}
            />
            <Input
              label={t('Notas de frecuencia')}
              value={formProcess.frequency_notes}
              placeholder={t('ej: Lunes y jueves 11:00')}
              onChange={(e) => setFormProcess((p) => ({ ...p, frequency_notes: e.target.value }))}
            />
            <Textarea
              label={t('Motivo de consulta')}
              value={formProcess.reason_for_consultation}
              rows={2}
              onChange={(e) => setFormProcess((p) => ({ ...p, reason_for_consultation: e.target.value }))}
            />
            <Input
              label={t('Referido por')}
              value={formProcess.referred_by}
              onChange={(e) => setFormProcess((p) => ({ ...p, referred_by: e.target.value }))}
            />
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="onboarding"
                checked={formProcess.onboarding_completed}
                onChange={(e) => setFormProcess((p) => ({ ...p, onboarding_completed: e.target.checked }))}
                className="rounded border-brand-border"
              />
              <label htmlFor="onboarding" className="text-sm cursor-pointer">{t('Onboarding completado')}</label>
            </div>
            <Textarea
              label={t('Notas de coordinación')}
              value={formProcess.coordinator_notes}
              rows={2}
              onChange={(e) => setFormProcess((p) => ({ ...p, coordinator_notes: e.target.value }))}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setEditProcess(false)} disabled={saving}>{t('Cancelar')}</Button>
            <Button onClick={handleSaveProcess} loading={saving}>{t('Guardar cambios')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Upload document */}
      <Modal open={showUpload} onOpenChange={(o) => !o && setShowUpload(false)}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Subir documento')}</ModalTitle>
            <ModalDescription>{t('PDF, imagen (JPG/PNG) o Word. Máx. 10 MB.')}</ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-4">
            <SelectField
              label={t('Tipo de documento')}
              value={uploadType}
              onValueChange={setUploadType}
              options={traducirOpciones(t, DOC_TYPE_OPTIONS)}
            />
            <div>
              <label className="text-sm font-medium text-brand-text block mb-1.5">{t('Archivo *')}</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-brand-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:bg-brand-teal/10 file:text-brand-teal hover:file:bg-brand-teal/20 cursor-pointer"
              />
              {uploadFile && (() => {
                const isImg = uploadFile.type.startsWith('image/')
                const willCompress = isImg && uploadFile.size > MAX_UPLOAD_TARGET
                const tooBig = !isImg && uploadFile.size > MAX_FILE_BYTES
                return (
                  <p className={`text-xs mt-1 ${tooBig ? 'text-brand-red' : willCompress ? 'text-brand-teal' : 'text-brand-muted'}`}>
                    {t('{nombre} · {kb} KB', { nombre: uploadFile.name, kb: (uploadFile.size / 1024).toFixed(0) })}
                    {tooBig && <> {t('— demasiado grande')}</>}
                    {willCompress && <> {t('— se comprimirá automáticamente')}</>}
                  </p>
                )
              })()}
            </div>
            <Input
              label={t('Descripción (opcional)')}
              value={uploadDesc}
              placeholder={t('ej: INE escaneado, frente y reverso')}
              onChange={(e) => setUploadDesc(e.target.value)}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setShowUpload(false)} disabled={uploading}>{t('Cancelar')}</Button>
            <Button
              onClick={handleUpload}
              disabled={uploading || !uploadFile}
              leftIcon={uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
            >
              {uploading ? uploadMsg : t('Subir documento')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Clinical notes viewer */}
      <Modal open={!!notesSession} onOpenChange={(o) => !o && setNotesSession(null)}>
        <ModalContent className="max-w-lg">
          <ModalHeader>
            <ModalTitle>{t('{Nota}')}</ModalTitle>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            {notesSession && (
              <>
                <div className="p-3 rounded-xl bg-brand-surface-2 text-sm">
                  <p className="font-medium">{therapistName}</p>
                  <p className="text-brand-muted">{t('{fecha} · {duration_minutes} min', { fecha: formatDateTime(notesSession.scheduled_at), duration_minutes: notesSession.duration_minutes })}</p>
                  {notesSession.session_notes_author_id && (
                    <p className="text-xs text-brand-muted mt-1">
                      <Trans texto={t('Escrita por: <1>{nombre}</1>', { nombre: authorsMap[notesSession.session_notes_author_id] || t('{Profesional}') })} partes={[<span className="font-medium text-brand-text" />]} />
                      {notesSession.session_notes_updated_at && (
                        <> · {formatDateTime(notesSession.session_notes_updated_at)}</>
                      )}
                    </p>
                  )}
                </div>
                <p className="text-sm text-brand-text leading-relaxed whitespace-pre-wrap bg-brand-surface rounded-xl p-4">
                  {notesSession.session_notes}
                </p>
              </>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setNotesSession(null)}>{t('Cerrar')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3 text-sm">
      <dt className="text-xs uppercase tracking-wide text-brand-muted col-span-1">{label}</dt>
      <dd className="text-sm text-brand-text col-span-2 break-words">{value}</dd>
    </div>
  )
}
