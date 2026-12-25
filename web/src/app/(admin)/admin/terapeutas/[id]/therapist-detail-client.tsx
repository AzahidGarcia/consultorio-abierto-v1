'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ChevronRight, Pencil, Loader2, Save, FileText, Upload, Send, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalBody, ModalFooter,
} from '@/components/ui/modal'
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { SessionStatusBadge, PatientStatusBadge } from '@/components/shared/status-badge'
import { Avatar } from '@/components/ui/avatar'
import { toast } from '@/components/ui/toast'
import { ENTITY, FREQ_LABEL, SUCCESS } from '@/lib/labels'
import { useT } from '@/lib/idiomas/cliente'
import { marca } from '@/lib/idiomas/nucleo'
import { Trans } from '@/lib/idiomas/trans'

const DAYS = [marca('Lunes'), marca('Martes'), marca('Miércoles'), marca('Jueves'), marca('Viernes'), marca('Sábado'), marca('Domingo')]

interface Therapist {
  id: string; full_name: string; preferred_name: string | null
  cedula: string | null; photo_url: string | null; specialties: string[] | null
  bio_short: string | null; schedule_days: string[] | null
  whatsapp: string | null; email: string | null
  status: string; is_public: boolean; created_at: string
  balance_policy: 'arrastrar' | 'liquidar' | null
  color_hex: string | null; display_id: string | null
}
interface Patient {
  id: string; full_name: string; preferred_name: string
  status: string; session_fee: number; is_free_tier: boolean
  session_frequency: string | null; created_at: string
}
interface Session {
  id: string; scheduled_at: string; status: string; duration_minutes: number
  session_notes: string | null; session_notes_author_id: string | null
  session_notes_updated_at: string | null
  patient: { preferred_name?: string; full_name?: string } | null
}
interface Payment {
  id: string; amount: number; payment_method: string; receipt_verified: boolean
  therapist_share: number | null; week_label: string; created_at: string
  patient: { preferred_name?: string; full_name?: string } | null
}

interface TherapistDoc {
  id: string; title: string; description: string | null
  file_name: string; file_size: number | null
  file_url: string; signed_url: string | null
  status: string; sent_at: string; signed_at: string | null
}

interface Props {
  therapist: Therapist
  patients: Patient[]
  sessions: Session[]
  payments: Payment[]
  authorsMap: Record<string, string>
  documents: TherapistDoc[]
  therapistId: string
}


export function TherapistDetailClient({ therapist: initial, patients, sessions, payments, authorsMap, documents: initialDocs, therapistId }: Props) {
  const { t, formatMxn, formatDateTime } = useT()
  const router = useRouter()
  const [therapist, setTherapist] = React.useState(initial)
  const [editOpen, setEditOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [notesSession, setNotesSession] = React.useState<Session | null>(null)
  const [docs, setDocs] = React.useState(initialDocs)
  const [sendDocOpen, setSendDocOpen] = React.useState(false)
  const [deletingDoc, setDeletingDoc] = React.useState<string | null>(null)

  const [form, setForm] = React.useState({
    full_name: initial.full_name,
    preferred_name: initial.preferred_name || '',
    cedula: initial.cedula || '',
    bio_short: initial.bio_short || '',
    whatsapp: initial.whatsapp || '',
    email: initial.email || '',
    status: initial.status,
    is_public: initial.is_public,
    specialties: (initial.specialties || []).join(', '),
    schedule_days: initial.schedule_days || [],
    balance_policy: (initial.balance_policy ?? 'arrastrar') as 'arrastrar' | 'liquidar',
    color_hex: initial.color_hex ?? '#64B5F6',
  })

  const toggleDay = (day: string) =>
    setForm((f) => ({
      ...f,
      schedule_days: f.schedule_days.includes(day)
        ? f.schedule_days.filter((d) => d !== day)
        : [...f.schedule_days, day],
    }))

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/therapists/${therapist.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name,
          preferred_name: form.preferred_name || null,
          cedula: form.cedula || null,
          bio_short: form.bio_short || null,
          whatsapp: form.whatsapp || null,
          email: form.email || null,
          status: form.status,
          is_public: form.is_public,
          specialties: form.specialties.split(',').map((s) => s.trim()).filter(Boolean),
          schedule_days: form.schedule_days,
          balance_policy: form.balance_policy,
          color_hex: form.color_hex,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo guardar.')); return }
      setTherapist((item) => ({ ...item, ...json }))
      setEditOpen(false)
      toast.success(t(SUCCESS.therapistUpdated))
      router.refresh()
    } catch { toast.error(t('Error de red.'))
    } finally { setSaving(false) }
  }

  const activeCount = patients.filter((p) => p.status === 'active').length
  const totalIncome = payments.reduce((sum, p) => sum + Number(p.therapist_share ?? p.amount), 0)

  return (
    <div className="max-w-5xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-brand-muted mb-5">
        <Link href="/admin/terapeutas" className="hover:text-brand-text flex items-center gap-1">
          <ArrowLeft size={13} />
          {t(ENTITY.Therapists)}
        </Link>
        <ChevronRight size={12} />
        <span className="text-brand-text font-medium truncate max-w-[200px]">
          {therapist.preferred_name || therapist.full_name}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Avatar src={therapist.photo_url} name={therapist.preferred_name || therapist.full_name} size="lg" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-titulos text-2xl font-bold text-brand-text">
                {therapist.preferred_name || therapist.full_name}
              </h1>
              {therapist.display_id && (
                <span className="text-xs font-mono text-brand-muted/70 mt-1">{therapist.display_id}</span>
              )}
            </div>
            <p className="text-sm text-brand-muted mt-0.5">
              {t('Alta {fecha} · {activeCount} {valor} en atención', { fecha: formatDateTime(therapist.created_at), activeCount, valor: activeCount !== 1 ? ENTITY.patients : ENTITY.patient })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={therapist.status === 'active' ? 'success' : 'muted'}>
            {therapist.status === 'active' ? t('Activo') : t('Inactivo')}
          </Badge>
          <Badge variant={therapist.is_public ? 'info' : 'muted'}>
            {therapist.is_public ? t('Público') : t('Oculto')}
          </Badge>
          <Badge variant="muted">
            {therapist.balance_policy === 'liquidar' ? t('Liquida semanal') : t('Arrastra saldo')}
          </Badge>
        </div>
      </div>

      {/* Top cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 mb-4 stagger-list">

        {/* Datos profesionales */}
        <Card className="card-lift border border-brand-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between gap-2 flex-wrap text-sm">
              {t('Datos profesionales')}
              <Button size="sm" variant="ghost" leftIcon={<Pencil size={13} />}
                onClick={() => setEditOpen(true)}>
                {t('Editar')}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-2">
              <Row label={t('Nombre legal')} value={therapist.full_name} />
              <Row label={t('Cédula')} value={therapist.cedula || '—'} />
              <Row label={t('Email')} value={therapist.email || '—'} />
              <Row label={t('WhatsApp')} value={therapist.whatsapp || '—'} />
            </dl>
          </CardContent>
        </Card>

        {/* Perfil público */}
        <Card className="card-lift border border-brand-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{t('Perfil público')}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-2">
              <Row label={t('Especialidades')} value={
                therapist.specialties && therapist.specialties.length > 0
                  ? <div className="flex flex-wrap gap-1">{therapist.specialties.map((s) => <Badge key={s} variant="teal">{s}</Badge>)}</div>
                  : '—'
              } />
              <Row label={t('Días')} value={therapist.schedule_days?.join(', ') || '—'} />
              <Row label={t('Presentación')} value={therapist.bio_short || '—'} />
            </dl>
          </CardContent>
        </Card>

        {/* Estadísticas */}
        <Card className="card-lift border border-brand-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{t('Actividad reciente')}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-2">
              <Row label={t('{Personas}')} value={t('{n} total · {activeCount} en atención', { n: patients.length, activeCount })} />
              <Row label={t('{Sesiones}')} value={t('{n} registradas (últimas 20)', { n: sessions.length })} />
              <Row label={t('Ingresos de {profesional}')} value={<span className="text-brand-green font-medium">{formatMxn(totalIncome)}</span>} />
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* Patients + Sessions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-4 stagger-list">
        {/* Pacientes */}
        <Card className="card-lift border border-brand-border">
          <CardHeader>
            <CardTitle className="text-sm">{t('{Personas} a cargo ({n})', { n: patients.length })}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('{Persona}')}</TableHead>
                  <TableHead>{t('Frecuencia')}</TableHead>
                  <TableHead>{t('Estado')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.length === 0 ? (
                  <TableEmpty colSpan={3} message={t('Sin {personas} a cargo.')} />
                ) : patients.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link href={`/admin/pacientes/${p.id}`} className="font-medium text-brand-text hover:text-brand-teal transition-colors">
                        {p.preferred_name || p.full_name}
                      </Link>
                      <p className="text-xs text-brand-muted">
                        {p.is_free_tier ? t('Gratuito') : formatMxn(p.session_fee)}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs text-brand-muted">
                      {p.session_frequency ? (FREQ_LABEL as Record<string, string>)[p.session_frequency] ?? p.session_frequency : '—'}
                    </TableCell>
                    <TableCell><PatientStatusBadge status={p.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Sesiones recientes */}
        <Card className="card-lift border border-brand-border">
          <CardHeader>
            <CardTitle className="text-sm">{t('{Sesiones} recientes')}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('Fecha')}</TableHead>
                  <TableHead>{t('{Persona}')}</TableHead>
                  <TableHead>{t('Estado')}</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.length === 0 ? (
                  <TableEmpty colSpan={4} message={t('Sin {sesiones}.')} />
                ) : sessions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-xs">{formatDateTime(s.scheduled_at)}</TableCell>
                    <TableCell>{s.patient?.preferred_name || s.patient?.full_name || '—'}</TableCell>
                    <TableCell><SessionStatusBadge status={s.status} /></TableCell>
                    <TableCell>
                      {s.session_notes && s.session_notes.trim().length > 0 ? (
                        <button
                          onClick={() => setNotesSession(s)}
                          className="text-brand-teal hover:underline text-xs flex items-center gap-1"
                        >
                          <FileText size={12} />{' '}{t('Ver nota')}
                        </button>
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
      </div>

      {/* Payments */}
      <Card className="card-lift border border-brand-border">
        <CardHeader>
          <CardTitle className="text-sm">{t('Pagos recientes')}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Fecha')}</TableHead>
                <TableHead>{t('{Persona}')}</TableHead>
                <TableHead>{t('Monto total')}</TableHead>
                <TableHead>{t('{Profesional} (su parte)')}</TableHead>
                <TableHead>{t('Método')}</TableHead>
                <TableHead>{t('Semana')}</TableHead>
                <TableHead>{t('Verificado')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.length === 0 ? (
                <TableEmpty colSpan={7} message={t('Sin pagos registrados.')} />
              ) : payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="text-xs">{formatDateTime(p.created_at)}</TableCell>
                  <TableCell>{p.patient?.preferred_name || p.patient?.full_name || '—'}</TableCell>
                  <TableCell>{formatMxn(p.amount)}</TableCell>
                  <TableCell className="text-brand-green font-medium">
                    {formatMxn(p.therapist_share ?? p.amount)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={p.payment_method === 'transfer' ? 'info' : 'teal'}>
                      {p.payment_method === 'transfer' ? t('Transferencia') : t('Efectivo')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-brand-muted">{p.week_label}</TableCell>
                  <TableCell>
                    {p.receipt_verified
                      ? <Badge variant="success">{t('Sí')}</Badge>
                      : <Badge variant="warning">{t('Pendiente')}</Badge>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Documents */}
      <Card className="card-lift border border-brand-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center justify-between">
            <span className="flex items-center gap-2"><FileText size={14} className="text-brand-teal" />{' '}{t('Documentos enviados ({n})', { n: docs.length })}</span>
            <Button size="sm" variant="outline" leftIcon={<Send size={13} />} onClick={() => setSendDocOpen(true)}>
              {t('Enviar documento')}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Documento')}</TableHead>
                <TableHead>{t('Estado')}</TableHead>
                <TableHead>{t('Enviado')}</TableHead>
                <TableHead>{t('Firmado')}</TableHead>
                <TableHead>{t('Archivos')}</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {docs.length === 0 ? (
                <TableEmpty colSpan={6} message={t('Sin documentos enviados.')} />
              ) : docs.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <p className="text-sm font-medium">{doc.title}</p>
                    {doc.description && <p className="text-xs text-brand-muted">{doc.description}</p>}
                  </TableCell>
                  <TableCell>
                    {doc.status === 'signed'
                      ? <Badge variant="success">{t('Firmado')}</Badge>
                      : <Badge variant="warning">{t('Pendiente')}</Badge>}
                  </TableCell>
                  <TableCell className="text-xs text-brand-muted">{formatDateTime(doc.sent_at)}</TableCell>
                  <TableCell className="text-xs text-brand-muted">
                    {doc.signed_at ? formatDateTime(doc.signed_at) : '—'}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <a href={doc.file_url} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-brand-teal hover:underline">{t('Original')}</a>
                      {doc.signed_url && (
                        <a href={doc.signed_url} target="_blank" rel="noopener noreferrer"
                          className="text-xs text-brand-green hover:underline">{t('Firmado')}</a>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={async () => {
                        if (!confirm(t('¿Eliminar "{titulo}"?', { titulo: doc.title }))) return
                        setDeletingDoc(doc.id)
                        try {
                          const res = await fetch(`/api/therapist-documents/${doc.id}`, { method: 'DELETE' })
                          if (!res.ok) { toast.error(t('No se pudo eliminar.')); return }
                          setDocs((prev) => prev.filter((d) => d.id !== doc.id))
                          toast.success(t('Documento eliminado.'))
                        } catch { toast.error(t('Error de red.'))
                        } finally { setDeletingDoc(null) }
                      }}
                      disabled={deletingDoc === doc.id}
                      className="p-1 text-brand-muted hover:text-brand-red transition-colors"
                    >
                      {deletingDoc === doc.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Send document modal */}
      <SendDocumentModal
        open={sendDocOpen}
        therapistId={therapistId}
        onClose={() => setSendDocOpen(false)}
        onSent={(doc) => { setDocs((prev) => [doc as TherapistDoc, ...prev]); router.refresh() }}
      />

      {/* Edit modal */}
      <Modal open={editOpen} onOpenChange={(o) => !o && setEditOpen(false)}>
        <ModalContent className="max-w-lg">
          <ModalHeader><ModalTitle>{t('Editar {profesional}')}</ModalTitle></ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Nombre legal')} value={form.full_name}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} />
              <Input label={t('Nombre preferido')} value={form.preferred_name}
                onChange={(e) => setForm((f) => ({ ...f, preferred_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Cédula profesional')} value={form.cedula}
                onChange={(e) => setForm((f) => ({ ...f, cedula: e.target.value }))} />
              <Input label={t('WhatsApp')} value={form.whatsapp}
                onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))} />
            </div>
            <Input label={t('Email')} type="email" value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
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
            <Textarea label={t('Presentación pública (máx. 200 chars)')} value={form.bio_short}
              maxLength={200}
              onChange={(e) => setForm((f) => ({ ...f, bio_short: e.target.value }))} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SelectField label={t('Estado')} value={form.status}
                onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}
                options={[{ value: 'active', label: t('Activo') }, { value: 'inactive', label: t('Inactivo') }]} />
              <SelectField label={t('Visibilidad pública')} value={form.is_public ? 'true' : 'false'}
                onValueChange={(v) => setForm((f) => ({ ...f, is_public: v === 'true' }))}
                options={[{ value: 'true', label: t('Visible') }, { value: 'false', label: t('Oculto') }]} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SelectField label={t('Política de saldo')} value={form.balance_policy}
                onValueChange={(v) => setForm((f) => ({ ...f, balance_policy: v as 'arrastrar' | 'liquidar' }))}
                options={[
                  { value: 'arrastrar', label: t('Arrastrar saldo') },
                  { value: 'liquidar',  label: t('Liquidar semanalmente') },
                ]} />
              <div>
                <label className="block text-xs uppercase tracking-wide text-brand-muted mb-1.5">{t('Color en calendario')}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.color_hex}
                    onChange={(e) => setForm((f) => ({ ...f, color_hex: e.target.value }))}
                    className="h-9 w-14 rounded border border-brand-border cursor-pointer bg-brand-surface"
                  />
                  <span className="text-xs font-mono text-brand-muted">{form.color_hex}</span>
                </div>
              </div>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setEditOpen(false)} disabled={saving}>{t('Cancelar')}</Button>
            <Button onClick={handleSave} loading={saving} leftIcon={<Save size={15} />}>
              {t('Guardar cambios')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Notes viewer modal */}
      <Modal open={!!notesSession} onOpenChange={(o) => !o && setNotesSession(null)}>
        <ModalContent className="max-w-lg">
          <ModalHeader>
            <ModalTitle>{t('{Nota}')}</ModalTitle>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            {notesSession && (
              <>
                <div className="p-3 rounded-xl bg-brand-surface-2 text-sm">
                  <p className="font-medium">{notesSession.patient?.preferred_name || notesSession.patient?.full_name || '—'}</p>
                  <p className="text-brand-muted">{t('{fecha} · {duration_minutes} min', { fecha: formatDateTime(notesSession.scheduled_at), duration_minutes: notesSession.duration_minutes })}</p>
                  {notesSession.session_notes_author_id && (
                    <p className="text-xs text-brand-muted mt-1">
                      <Trans texto={t('Escrita por: <1>{valor}</1>', { valor: authorsMap[notesSession.session_notes_author_id] || notesSession.session_notes_author_id })} partes={[<span className="font-medium text-brand-text" />]} />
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

function SendDocumentModal({
  open, therapistId, onClose, onSent,
}: {
  open: boolean; therapistId: string
  onClose: () => void; onSent: (doc: unknown) => void
}) {
  const { t } = useT()
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [file, setFile] = React.useState<File | null>(null)
  const [uploading, setUploading] = React.useState(false)

  React.useEffect(() => {
    if (open) { setTitle(''); setDescription(''); setFile(null) }
  }, [open])

  const submit = async () => {
    if (!title.trim() || !file) { toast.error(t('Título y archivo son requeridos.')); return }
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('therapist_id', therapistId)
      fd.append('title', title.trim())
      if (description.trim()) fd.append('description', description.trim())
      fd.append('file', file)
      const res = await fetch('/api/therapist-documents', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo enviar.')); return }
      toast.success(t('Documento enviado a {profesional}.'))
      onSent(json)
      onClose()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader><ModalTitle>{t('Enviar documento para firma')}</ModalTitle></ModalHeader>
        <ModalBody className="flex flex-col gap-3">
          <Input
            label={t('Título del documento *')}
            value={title}
            placeholder={t('ej: Contrato de prestación de servicios')}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input
            label={t('Descripción (opcional)')}
            value={description}
            placeholder={t('ej: Favor firmar y devolver antes del viernes')}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div>
            <label className="text-sm font-medium text-brand-text block mb-1.5">{t('Archivo PDF *')}</label>
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-brand-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:bg-brand-teal/10 file:text-brand-teal hover:file:bg-brand-teal/20 cursor-pointer"
            />
            {file && (
              <p className="text-xs text-brand-muted mt-1">{t('{nombre} · {valor} KB', { nombre: file.name, valor: (file.size / 1024).toFixed(0) })}</p>
            )}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={uploading}>{t('Cancelar')}</Button>
          <Button
            onClick={submit}
            disabled={uploading || !title.trim() || !file}
            leftIcon={uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
          >
            {uploading ? t('Enviando…') : t('Enviar documento')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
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
