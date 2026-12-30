'use client'

import * as React from 'react'
import Link from 'next/link'
import { ArrowLeft, Pencil, Save, Loader2, FileText, ChevronRight, DollarSign, UserX, Download, CalendarDays, Repeat2, Upload, XCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LigaDePago } from '@/components/modules/pagos/liga-de-pago'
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
import { APPROVAL_TYPE_LABEL, etiquetaFrecuencia, FREQ_LABEL, NAV_LABEL, SELECT } from '@/lib/labels'
import { computeShares, porcentajeOrganizacion, type ConfigReparto } from '@/lib/domain/reglas-pago'
import { useT, useTInstalacion } from '@/lib/idiomas/cliente'
import { marca, traducirOpciones } from '@/lib/idiomas/nucleo'
import { Trans } from '@/lib/idiomas/trans'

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
  display_id: string | null
}

interface Session {
  id: string; scheduled_at: string; status: string; duration_minutes: number
}
interface Payment {
  id: string; amount: number; created_at: string; payment_method: string; receipt_verified: boolean
}
interface Document {
  id: string; document_type: string; description: string | null; file_name: string; file_size: number | null; created_at: string
}

interface Room { id: string; name: string }

interface ActiveSeries {
  id: string
  series_status: string
  day_of_week: number
  time_of_day: string
  started_at: string
  interval_weeks: number
  is_active: boolean
}

const DAY_NAMES = [marca('domingo'), marca('lunes'), marca('martes'), marca('miércoles'), marca('jueves'), marca('viernes'), marca('sábado')]

const DURATION_OPTIONS = [
  { value: '50', label: marca('50 min') },
  { value: '60', label: marca('60 min') },
  { value: '90', label: marca('90 min') },
  { value: '120', label: marca('2 horas') },
]

const DOC_TYPE_OPTIONS = [
  { value: 'identificacion', label: marca('Identificación (INE/pasaporte)') },
  { value: 'carta_aceptacion', label: marca('Carta de aceptación / acuerdo') },
  { value: 'acuerdo_confidencialidad', label: marca('Acuerdo de confidencialidad') },
  { value: 'comprobante_pago', label: marca('Comprobante de pago') },
  { value: 'otro', label: marca('Otro') },
]

const MAX_FILE_BYTES = 4 * 1024 * 1024        // hard limit for API body
const MAX_UPLOAD_TARGET = 3.5 * 1024 * 1024   // target after compression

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

interface Therapist { id: string; full_name: string; preferred_name: string | null }

interface Props {
  patient: Patient
  sessions: Session[]
  payments: Payment[]
  documents: Document[]
  rooms: Room[]
  therapistId: string
  activeSeries?: ActiveSeries | null
  allTherapists?: Therapist[]
  requestorUserId?: string
  /** Porcentaje y umbral de reparto vigentes (de getSystemConfig en page.tsx). */
  configReparto: ConfigReparto
}

export function PatientDetailClient({ patient: initial, sessions, payments, documents, rooms, therapistId, activeSeries: initialSeries, allTherapists = [], requestorUserId, configReparto }: Props) {
  const { t, locale, formatMxn, formatDateTime, formatTimeOfDayMx, formatNumero } = useT()
  // Para lo que se guarda y lee otra persona
  const instalacion = useTInstalacion()
  const [patient, setPatient] = React.useState(initial)
  const [notes, setNotes] = React.useState(initial.therapist_notes || '')
  const [notesDirty, setNotesDirty] = React.useState(false)
  const [savingNotes, setSavingNotes] = React.useState(false)

  const [editPersonal, setEditPersonal] = React.useState(false)
  const [editProcess, setEditProcess] = React.useState(false)
  const [formPersonal, setFormPersonal] = React.useState({
    preferred_name: initial.preferred_name,
    full_name: initial.full_name,
    phone: initial.phone,
    email: initial.email || '',
    age_range: initial.age_range || '',
    emergency_contact_name: initial.emergency_contact_name,
    emergency_contact_phone: initial.emergency_contact_phone,
  })
  const [formProcess, setFormProcess] = React.useState({
    session_frequency: initial.session_frequency || '',
    frequency_notes: initial.frequency_notes || '',
    reason_for_consultation: initial.reason_for_consultation || '',
  })
  const [proposalNotes, setProposalNotes] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)
  const [markingOnboarding, setMarkingOnboarding] = React.useState(false)

  const [feeChangeOpen, setFeeChangeOpen] = React.useState(false)
  const [feeChangeValue, setFeeChangeValue] = React.useState(String(initial.session_fee))
  const [feeChangeNotes, setFeeChangeNotes] = React.useState('')
  const [submittingFee, setSubmittingFee] = React.useState(false)

  const [dischargeOpen, setDischargeOpen] = React.useState(false)
  const [dischargeNotes, setDischargeNotes] = React.useState('')
  const [submittingDischarge, setSubmittingDischarge] = React.useState(false)
  const [downloadingDoc, setDownloadingDoc] = React.useState<string | null>(null)

  // P3: payment_request
  const [paymentOpen, setPaymentOpen] = React.useState(false)
  const [paymentForm, setPaymentForm] = React.useState({
    amount: '', method: 'transfer' as 'transfer' | 'cash',
    is_advance: false, session_id: '', notes: '',
  })
  const [submittingPayment, setSubmittingPayment] = React.useState(false)

  // Adeudo estimado de un pago en efectivo: la parte de la organización,
  // calculada con la misma regla que usa el servidor (lib/domain/reglas-pago.ts).
  const montoPago = Number(paymentForm.amount)
  const adeudoEstimado = montoPago > 0
    ? computeShares(montoPago, 'cash', configReparto, Number(patient.session_fee)).association_share
    : 0

  // Session request
  const [showSessionReq, setShowSessionReq] = React.useState(false)
  const [sessionReqForm, setSessionReqForm] = React.useState({ date: '', time: '', duration: '50', room_id: '', notes: '' })
  const [sessionSlots, setSessionSlots] = React.useState<string[]>([])
  const [loadingSessionSlots, setLoadingSessionSlots] = React.useState(false)
  const [savingSession, setSavingSession] = React.useState(false)

  // Recurrence request
  const [showRecurrenceReq, setShowRecurrenceReq] = React.useState(false)
  const [recurrenceReqForm, setRecurrenceReqForm] = React.useState({ first_date: '', first_time: '', duration: '50', room_id: '', notes: '' })
  const [recurrenceSlots, setRecurrenceSlots] = React.useState<string[]>([])
  const [loadingRecurrenceSlots, setLoadingRecurrenceSlots] = React.useState(false)
  const [savingRecurrence, setSavingRecurrence] = React.useState(false)

  // Document upload
  const [uploadOpen, setUploadOpen] = React.useState(false)
  const [uploadForm, setUploadForm] = React.useState({ doc_type: '', file: null as File | null })
  const [uploading, setUploading] = React.useState(false)
  const [uploadMsg, setUploadMsg] = React.useState(t('Subiendo…'))
  const [localDocs, setLocalDocs] = React.useState(documents)

  // Active series
  const [currentSeries, setCurrentSeries] = React.useState<ActiveSeries | null>(initialSeries ?? null)
  const [cancellingSeries, setCancellingeries] = React.useState(false)

  // Therapist change request
  const [reassignOpen, setReassignOpen] = React.useState(false)
  const [reassignForm, setReassignForm] = React.useState({ new_therapist_id: '', notes: '' })
  const [submittingReassign, setSubmittingReassign] = React.useState(false)

  const markOnboardingComplete = async () => {
    setMarkingOnboarding(true)
    try {
      const res = await fetch(`/api/patients/${patient.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ onboarding_completed: true }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo actualizar.'))
        return
      }
      setPatient((p) => ({ ...p, onboarding_completed: true }))
      toast.success(t('Onboarding marcado como completo.'))
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setMarkingOnboarding(false)
    }
  }

  const handleSubmitFeeChange = async () => {
    const newFee = Number(feeChangeValue)
    if (isNaN(newFee) || newFee < 0) { toast.error(t('Monto inválido.')); return }
    if (newFee === patient.session_fee) { toast.error(t('La cuota no cambió.')); return }
    if (!feeChangeNotes.trim() || feeChangeNotes.trim().length < 5) {
      toast.error(t('Agrega una nota explicando el motivo (mín. 5 caracteres).'))
      return
    }
    setSubmittingFee(true)
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'fee_change',
          patient_id: patient.id,
          payload_before: { session_fee: patient.session_fee },
          payload_requested: { session_fee: newFee },
          requester_notes: feeChangeNotes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo enviar la solicitud.')); return }
      toast.success(t('Solicitud de cambio de cuota enviada a coordinación.'))
      setFeeChangeOpen(false)
      setFeeChangeNotes('')
    } catch { toast.error(t('Error de red.'))
    } finally { setSubmittingFee(false) }
  }

  const handleSubmitDischarge = async () => {
    if (!dischargeNotes.trim() || dischargeNotes.trim().length < 5) {
      toast.error(t('Agrega una nota explicando el motivo (mín. 5 caracteres).'))
      return
    }
    setSubmittingDischarge(true)
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'patient_discharge',
          patient_id: patient.id,
          payload_before: { status: patient.status },
          payload_requested: { status: 'discharged' },
          requester_notes: dischargeNotes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo enviar la solicitud.')); return }
      toast.success(t('Solicitud de {accionAlta} enviada a coordinación.'))
      setDischargeOpen(false)
      setDischargeNotes('')
    } catch { toast.error(t('Error de red.'))
    } finally { setSubmittingDischarge(false) }
  }

  const handleSubmitReassign = async () => {
    if (!reassignForm.new_therapist_id) { toast.error(t('Selecciona {profesional}.')); return }
    if (reassignForm.notes.trim().length < 10) { toast.error(t('Agrega una nota explicando el motivo (mín. 10 caracteres).')); return }
    const newTh = allTherapists.find(item => item.id === reassignForm.new_therapist_id)
    setSubmittingReassign(true)
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'therapist_change',
          patient_id: patient.id,
          payload_before: { old_therapist_name: instalacion.t('{Profesional} actual') },
          payload_requested: {
            patient_id: patient.id,
            new_therapist_id: reassignForm.new_therapist_id,
            new_therapist_name: newTh ? (newTh.preferred_name || newTh.full_name) : reassignForm.new_therapist_id,
          },
          requester_notes: reassignForm.notes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo enviar la solicitud.')); return }
      toast.success(t('Solicitud de reasignación enviada a coordinación.'))
      setReassignOpen(false)
      setReassignForm({ new_therapist_id: '', notes: '' })
    } catch { toast.error(t('Error de red.'))
    } finally { setSubmittingReassign(false) }
  }

  const handleSubmitPayment = async () => {
    const amount = Number(paymentForm.amount)
    if (!amount || amount <= 0) { toast.error(t('Ingresa un monto válido.')); return }
    if (paymentForm.notes.trim().length < 10) {
      toast.error(t('Agrega una nota explicando el pago (mín. 10 caracteres).')); return
    }
    setSubmittingPayment(true)
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'payment_request',
          patient_id: patient.id,
          session_id: paymentForm.session_id || null,
          payload_requested: {
            patient_id: patient.id,
            session_id: paymentForm.session_id || null,
            amount,
            payment_method: paymentForm.method,
            is_advance: paymentForm.is_advance,
          },
          requester_notes: paymentForm.notes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo enviar la solicitud.')); return }
      toast.success(t('Solicitud de pago enviada a coordinación.'))
      setPaymentOpen(false)
      setPaymentForm({ amount: '', method: 'transfer', is_advance: false, session_id: '', notes: '' })
    } catch { toast.error(t('Error de red.'))
    } finally { setSubmittingPayment(false) }
  }

  // Fetch availability slots for session request
  React.useEffect(() => {
    const { date, duration, room_id } = sessionReqForm
    if (!date) { setSessionSlots([]); return }
    setLoadingSessionSlots(true)
    const params = new URLSearchParams({ date, duration, therapist_id: therapistId })
    if (room_id) params.set('room_id', room_id)
    fetch(`/api/availability?${params}`)
      .then((r) => r.json())
      .then((j) => setSessionSlots(Array.isArray(j.available) ? j.available : []))
      .catch(() => setSessionSlots([]))
      .finally(() => setLoadingSessionSlots(false))
  }, [sessionReqForm.date, sessionReqForm.duration, sessionReqForm.room_id, therapistId])

  // Fetch availability slots for recurrence request
  React.useEffect(() => {
    const { first_date, duration, room_id } = recurrenceReqForm
    if (!first_date) { setRecurrenceSlots([]); return }
    setLoadingRecurrenceSlots(true)
    const params = new URLSearchParams({ date: first_date, duration, therapist_id: therapistId })
    if (room_id) params.set('room_id', room_id)
    fetch(`/api/availability?${params}`)
      .then((r) => r.json())
      .then((j) => setRecurrenceSlots(Array.isArray(j.available) ? j.available : []))
      .catch(() => setRecurrenceSlots([]))
      .finally(() => setLoadingRecurrenceSlots(false))
  }, [recurrenceReqForm.first_date, recurrenceReqForm.duration, recurrenceReqForm.room_id, therapistId])

  const handleSubmitSessionReq = async () => {
    const { date, time, duration, room_id, notes } = sessionReqForm
    if (!date || !time) { toast.error(t('Fecha y hora son obligatorias.')); return }
    if (notes.trim().length < 10) { toast.error(t('El motivo debe tener al menos 10 caracteres.')); return }
    setSavingSession(true)
    try {
      const scheduled_at = new Date(`${date}T${time}:00`).toISOString()
      const res = await fetch('/api/approvals', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'session_request',
          patient_id: patient.id,
          payload_requested: {
            patient_id: patient.id, therapist_id: therapistId, scheduled_at,
            duration_minutes: Number(duration), room_id: room_id || null,
          },
          requester_notes: notes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al enviar.')); return }
      toast.success(t('Solicitud de {sesion} enviada a coordinación.'))
      setSessionReqForm({ date: '', time: '', duration: '50', room_id: '', notes: '' })
      setShowSessionReq(false)
    } catch { toast.error(t('Error de conexión.'))
    } finally { setSavingSession(false) }
  }

  const handleSubmitRecurrenceReq = async () => {
    const { first_date, first_time, duration, room_id, notes } = recurrenceReqForm
    if (!first_date || !first_time) { toast.error(t('Fecha y hora son obligatorias.')); return }
    if (notes.trim().length < 10) { toast.error(t('El motivo debe tener al menos 10 caracteres.')); return }
    setSavingRecurrence(true)
    try {
      const first_session_at = new Date(`${first_date}T${first_time}:00`).toISOString()
      const res = await fetch('/api/approvals', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'recurrence_request',
          patient_id: patient.id,
          payload_requested: {
            patient_id: patient.id, therapist_id: therapistId, first_session_at,
            interval_weeks: 1, duration_minutes: Number(duration), room_id: room_id || null,
          },
          requester_notes: notes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al enviar.')); return }
      toast.success(t('Solicitud de serie semanal enviada a coordinación.'))
      setRecurrenceReqForm({ first_date: '', first_time: '', duration: '50', room_id: '', notes: '' })
      setShowRecurrenceReq(false)
    } catch { toast.error(t('Error de conexión.'))
    } finally { setSavingRecurrence(false) }
  }

  const handleCancelSeries = async () => {
    if (!currentSeries) return
    if (!confirm(t('¿Cancelar la serie recurrente? Esto cancelará todas las {sesiones} futuras pendientes.'))) return
    setCancellingeries(true)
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
    } finally { setCancellingeries(false) }
  }

  const handleUploadDoc = async () => {
    if (!uploadForm.doc_type) { toast.error(t('Selecciona el tipo de documento.')); return }
    if (!uploadForm.file) { toast.error(t('Selecciona un archivo.')); return }

    setUploading(true)
    let fileToUpload = uploadForm.file

    // Auto-compress images (INE, fotos de celular, etc.) antes de verificar tamaño
    if (fileToUpload.type.startsWith('image/') && fileToUpload.size > MAX_UPLOAD_TARGET) {
      setUploadMsg(t('Comprimiendo imagen…'))
      try {
        fileToUpload = await compressImageFile(fileToUpload)
      } catch {
        // si falla la compresión, intenta con el original
      }
    }

    if (fileToUpload.size > MAX_FILE_BYTES) {
      toast.error(t('El archivo pesa {peso} MB. Usa un PDF o una imagen más pequeña.', { peso: formatNumero(fileToUpload.size / 1024 / 1024, 1) }))
      setUploading(false)
      return
    }

    setUploadMsg(t('Subiendo…'))
    try {
      const fd = new FormData()
      fd.append('file', fileToUpload)
      fd.append('document_type', uploadForm.doc_type)
      const res = await fetch(`/api/patients/${patient.id}/documents`, { method: 'POST', body: fd })
      if (res.status === 413) { toast.error(t('Archivo demasiado grande para el servidor. Usa archivos de menos de 4 MB.')); return }
      if (res.status === 408 || res.status === 504) { toast.error(t('El servidor tardó demasiado. Intenta con un archivo más pequeño.')); return }
      const json = await res.json().catch(() => null)
      if (!res.ok) { toast.error(json?.error || t('Error al subir ({status}).', { status: res.status })); return }
      toast.success(t('Documento subido correctamente.'))
      setLocalDocs((prev) => [json, ...prev])
      setUploadForm({ doc_type: '', file: null })
      setUploadOpen(false)
    } catch (err) {
      if (err instanceof TypeError && String(err).includes('network')) {
        toast.error(t('Error de red o tiempo de espera agotado. Verifica tu conexión.'))
      } else {
        toast.error(t('Error inesperado al subir el archivo.'))
      }
    } finally {
      setUploading(false)
      setUploadMsg(t('Subiendo…'))
    }
  }

  const handleDownloadDoc = async (doc: Document) => {
    setDownloadingDoc(doc.id)
    try {
      const res = await fetch(`/api/patients/${patient.id}/documents?doc_id=${doc.id}`)
      const json = await res.json()
      if (!res.ok || !json.url) { toast.error(t('No se pudo generar el enlace.')); return }
      window.open(json.url, '_blank', 'noopener,noreferrer')
    } catch { toast.error(t('Error de red.'))
    } finally { setDownloadingDoc(null) }
  }

  const saveNotes = async () => {
    setSavingNotes(true)
    try {
      const res = await fetch(`/api/patients/${patient.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ therapist_notes: notes }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudieron guardar las notas.'))
        return
      }
      toast.success(t('{Notas}: cambios guardados.'))
      setNotesDirty(false)
    } catch {
      toast.error(t('Error de red.'))
    } finally { setSavingNotes(false) }
  }

  const submitProposal = async (
    section: 'personal' | 'process',
    payloadRequested: Record<string, unknown>,
    payloadBefore: Record<string, unknown>,
  ) => {
    if (!proposalNotes.trim() || proposalNotes.trim().length < 5) {
      toast.error(t('Agrega una nota explicando el motivo del cambio (mín. 5 caracteres).'))
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'patient_edit',
          patient_id: patient.id,
          payload_before: payloadBefore,
          payload_requested: payloadRequested,
          requester_notes: proposalNotes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo enviar la propuesta.')); return }
      toast.success(t('Propuesta de cambio enviada a coordinación para aprobación.'))
      if (section === 'personal') setEditPersonal(false)
      else setEditProcess(false)
      setProposalNotes('')
    } catch {
      toast.error(t('Error de red.'))
    } finally { setSubmitting(false) }
  }

  const handleSubmitPersonal = () => {
    const payloadBefore: Record<string, unknown> = {
      preferred_name: patient.preferred_name, full_name: patient.full_name,
      phone: patient.phone, email: patient.email, age_range: patient.age_range,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
    }
    const payloadRequested: Record<string, unknown> = {}
    if (formPersonal.preferred_name !== patient.preferred_name) payloadRequested.preferred_name = formPersonal.preferred_name
    if (formPersonal.full_name !== patient.full_name) payloadRequested.full_name = formPersonal.full_name
    if (formPersonal.phone !== patient.phone) payloadRequested.phone = formPersonal.phone
    if ((formPersonal.email || null) !== patient.email) payloadRequested.email = formPersonal.email || null
    if ((formPersonal.age_range || null) !== patient.age_range) payloadRequested.age_range = formPersonal.age_range || null
    if (formPersonal.emergency_contact_name !== patient.emergency_contact_name) payloadRequested.emergency_contact_name = formPersonal.emergency_contact_name
    if (formPersonal.emergency_contact_phone !== patient.emergency_contact_phone) payloadRequested.emergency_contact_phone = formPersonal.emergency_contact_phone
    if (Object.keys(payloadRequested).length === 0) { toast.error(t('No hay cambios para proponer.')); return }
    submitProposal('personal', payloadRequested, payloadBefore)
  }

  const handleSubmitProcess = () => {
    const freq = formProcess.session_frequency || null
    const payloadBefore: Record<string, unknown> = {
      session_frequency: patient.session_frequency,
      frequency_notes: patient.frequency_notes,
      reason_for_consultation: patient.reason_for_consultation,
    }
    const payloadRequested: Record<string, unknown> = {}
    if (freq !== patient.session_frequency) payloadRequested.session_frequency = freq
    if ((formProcess.frequency_notes || null) !== patient.frequency_notes) payloadRequested.frequency_notes = formProcess.frequency_notes || null
    if ((formProcess.reason_for_consultation || null) !== patient.reason_for_consultation) payloadRequested.reason_for_consultation = formProcess.reason_for_consultation || null
    if (Object.keys(payloadRequested).length === 0) { toast.error(t('No hay cambios para proponer.')); return }
    submitProposal('process', payloadRequested, payloadBefore)
  }

  return (
    <div className="max-w-5xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-brand-muted mb-5">
        <Link href="/terapeuta/mis-pacientes" className="hover:text-brand-text flex items-center gap-1">
          <ArrowLeft size={13} />
          {t(NAV_LABEL.myPatients)}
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
          {patient.preferred_name && patient.preferred_name !== patient.full_name && (
            <p className="text-sm text-brand-muted mt-0.5">{patient.full_name}</p>
          )}
          <p className="text-sm text-brand-muted mt-0.5">{t('Alta {fecha}', { fecha: formatDateTime(patient.created_at) }, 'registro')}</p>
        </div>
        <div className="flex flex-col gap-2 items-end">
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <PatientStatusBadge status={patient.status} />
            {patient.is_free_tier ? (
              <Badge variant="purple">{t('Gratuito')}</Badge>
            ) : (
              <Badge variant="teal">{formatMxn(patient.session_fee)}</Badge>
            )}
            {!patient.onboarding_completed && <Badge variant="warning">{t('Onboarding incompleto')}</Badge>}
            {patient.is_internal_referral && <Badge variant="info">{t('Referido interno')}</Badge>}
          </div>
          <div className="flex gap-2 flex-wrap justify-end">
            <Button size="sm" variant="outline" leftIcon={<CalendarDays size={14} />} onClick={() => setShowSessionReq(true)}>
              {t('Nueva {sesion}')}</Button>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Repeat2 size={14} />}
              onClick={() => {
                if (currentSeries) {
                  toast.error(t('Ya tiene una serie semanal activa. Cancélala primero desde el banner superior.'))
                  return
                }
                setShowRecurrenceReq(true)
              }}
            >
              {t('Nueva serie')}
            </Button>
          </div>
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
              <span className="text-brand-muted text-xs">{t('desde {fecha}', { fecha: new Date(currentSeries.started_at + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) })}</span>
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

      {/* Top cards grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 mb-4 stagger-list">
        {/* Datos personales */}
        <Card className="card-lift border border-brand-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between gap-2 flex-wrap text-sm">
              {t('Datos personales')}
              <Button size="sm" variant="ghost" leftIcon={<Pencil size={13} />}
                onClick={() => {
                  setFormPersonal({
                    preferred_name: patient.preferred_name, full_name: patient.full_name,
                    phone: patient.phone, email: patient.email || '',
                    age_range: patient.age_range || '',
                    emergency_contact_name: patient.emergency_contact_name,
                    emergency_contact_phone: patient.emergency_contact_phone,
                  })
                  setProposalNotes('')
                  setEditPersonal(true)
                }}>
                {t('Proponer cambio')}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-2">
              <Row label={t('¿Cómo le llaman?')} value={patient.preferred_name} />
              <Row label={t('Nombre legal')} value={patient.full_name} />
              <Row label={t('Edad')} value={patient.age_range || '—'} />
              <Row label={t('Teléfono')} value={patient.phone} />
              <Row label={t('Email')} value={patient.email || '—'} />
              <Row label={t('Emergencia')} value={`${patient.emergency_contact_name} · ${patient.emergency_contact_phone}`} />
            </dl>
          </CardContent>
        </Card>

        {/* Proceso terapéutico */}
        <Card className="card-lift border border-brand-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between gap-2 flex-wrap text-sm">
              {t('{Proceso}')}
              <div className="flex items-center gap-1 flex-wrap">
                <Button size="sm" variant="ghost" leftIcon={<DollarSign size={13} />}
                  onClick={() => { setFeeChangeValue(String(patient.session_fee)); setFeeChangeNotes(''); setFeeChangeOpen(true) }}>
                  {t('Cuota')}
                </Button>
                <Button size="sm" variant="ghost" leftIcon={<UserX size={13} />}
                  onClick={() => { setDischargeNotes(''); setDischargeOpen(true) }}>
                  {t('{AccionAlta}')}
                </Button>
                {allTherapists.length > 1 && (
                  <Button size="sm" variant="ghost"
                    onClick={() => { setReassignForm({ new_therapist_id: '', notes: '' }); setReassignOpen(true) }}>
                    {t('Reasignar')}
                  </Button>
                )}
                <Button size="sm" variant="ghost" leftIcon={<Pencil size={13} />}
                  onClick={() => {
                    setFormProcess({
                      session_frequency: patient.session_frequency || '',
                      frequency_notes: patient.frequency_notes || '',
                      reason_for_consultation: patient.reason_for_consultation || '',
                    })
                    setProposalNotes('')
                    setEditProcess(true)
                  }}>
                  {t('Editar')}
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-2">
              <Row label={t('Cuota')} value={patient.is_free_tier ? t(SELECT.freeRoom) : formatMxn(patient.session_fee)} />
              <Row label={t('Motivo')} value={patient.reason_for_consultation || '—'} />
              <Row label={t('Frecuencia')} value={patient.session_frequency ? etiquetaFrecuencia(t, patient.session_frequency) : '—'} />
              {patient.frequency_notes && <Row label={t('Notas freq.')} value={patient.frequency_notes} />}
              {patient.referred_by && <Row label={t('Referido por')} value={patient.referred_by} />}
              <div className="grid grid-cols-3 gap-3 text-sm items-center">
                <dt className="text-xs uppercase tracking-wide text-brand-muted col-span-1">{t('Onboarding')}</dt>
                <dd className="col-span-2 flex items-center gap-2 flex-wrap">
                  {patient.onboarding_completed ? (
                    <Badge variant="success">{t('Completo')}</Badge>
                  ) : (
                    <>
                      <Badge variant="warning">{t('Incompleto')}</Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={markOnboardingComplete}
                        disabled={markingOnboarding}
                        loading={markingOnboarding}
                      >
                        {t('Marcar completo')}
                      </Button>
                    </>
                  )}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Documentos */}
        <Card className="card-lift border border-brand-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between gap-2 flex-wrap text-sm">
              {t('Documentos')}
              <Button size="sm" variant="ghost" leftIcon={<Upload size={13} />} onClick={() => setUploadOpen(true)}>
                {t('Subir')}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {localDocs.length === 0 ? (
              <p className="text-xs text-brand-muted">{t('Sin documentos adjuntos.')}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {localDocs.map((doc) => (
                  <li key={doc.id} className="flex items-center gap-2 group">
                    <FileText size={14} className="text-brand-teal shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-brand-text truncate">{doc.file_name}</p>
                      <p className="text-xs text-brand-muted">{doc.document_type}</p>
                    </div>
                    <button
                      onClick={() => handleDownloadDoc(doc)}
                      disabled={downloadingDoc === doc.id}
                      className="p-1 rounded text-brand-muted hover:text-brand-teal opacity-0 group-hover:opacity-100 transition-all shrink-0"
                      title={t('Descargar')}
                    >
                      {downloadingDoc === doc.id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sessions + Payments tables */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-4 stagger-list">
        <Card className="card-lift border border-brand-border">
          <CardHeader><CardTitle className="text-sm">{t('{Sesiones} recientes')}</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('Fecha')}</TableHead>
                  <TableHead>{t('Duración')}</TableHead>
                  <TableHead>{t('Estado')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.length === 0
                  ? <TableEmpty colSpan={3} message={t('Sin {sesiones} registradas.')} />
                  : sessions.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>{formatDateTime(s.scheduled_at)}</TableCell>
                      <TableCell>{t('{duration_minutes} min', { duration_minutes: s.duration_minutes })}</TableCell>
                      <TableCell><SessionStatusBadge status={s.status} /></TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="card-lift border border-brand-border">
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2 flex-wrap text-sm">
              {t('Pagos recientes')}
              <Button size="sm" variant="ghost" leftIcon={<DollarSign size={13} />}
                onClick={() => { setPaymentForm({ amount: '', method: 'transfer', is_advance: false, session_id: '', notes: '' }); setPaymentOpen(true) }}>
                {t('Registrar pago')}
              </Button>
            </CardTitle>
          </CardHeader>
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
                {payments.length === 0
                  ? <TableEmpty colSpan={4} message={t('Sin pagos registrados.')} />
                  : payments.map((p) => (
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

      {/* Notas de seguimiento (nota clínica, de avance... según el nicho) */}
      <Card className="card-lift border border-brand-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{t('{Notas}')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-xs text-brand-muted">
            {t('Solo visibles para ti. No se comparten con coordinación ni con {persona}.')}
          </p>
          <Textarea
            value={notes}
            onChange={(e) => { setNotes(e.target.value); setNotesDirty(true) }}
            rows={6}
            placeholder={t('Observaciones, avance del {proceso}, temas tratados en {sesion}…')}
          />
          <div className="flex justify-end">
            <Button
              onClick={saveNotes}
              disabled={savingNotes || !notesDirty}
              leftIcon={savingNotes ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            >
              {savingNotes ? t('Guardando…') : t('Guardar notas')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Edit datos personales modal */}
      <Modal open={editPersonal} onOpenChange={(o) => !o && setEditPersonal(false)}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Proponer cambio — Datos personales')}</ModalTitle>
            <ModalDescription>{t('Esta solicitud será revisada por coordinación antes de aplicarse.')}</ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <p className="text-xs text-brand-muted bg-brand-surface-2 rounded-lg px-3 py-2">
              <Trans texto={t('La cuota no se edita aquí. Usa el botón <1>Cuota</1> en la sección "{Proceso}".')} partes={[<strong />]} />
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('¿Cómo le llaman?')} value={formPersonal.preferred_name}
                onChange={(e) => setFormPersonal((p) => ({ ...p, preferred_name: e.target.value }))} />
              <Input label={t('Nombre legal')} value={formPersonal.full_name}
                onChange={(e) => setFormPersonal((p) => ({ ...p, full_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Teléfono')} value={formPersonal.phone}
                onChange={(e) => setFormPersonal((p) => ({ ...p, phone: e.target.value }))} />
              <Input label={t('Email')} type="email" value={formPersonal.email}
                onChange={(e) => setFormPersonal((p) => ({ ...p, email: e.target.value }))} />
            </div>
            <Input label={t('Edad')} value={formPersonal.age_range} placeholder={t('ej: 32 años')}
              onChange={(e) => setFormPersonal((p) => ({ ...p, age_range: e.target.value }))} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Contacto emergencia')} value={formPersonal.emergency_contact_name}
                onChange={(e) => setFormPersonal((p) => ({ ...p, emergency_contact_name: e.target.value }))} />
              <Input label={t('Tel. emergencia')} value={formPersonal.emergency_contact_phone}
                onChange={(e) => setFormPersonal((p) => ({ ...p, emergency_contact_phone: e.target.value }))} />
            </div>
            <Textarea label={t('Motivo del cambio *')} value={proposalNotes}
              onChange={(e) => setProposalNotes(e.target.value)}
              rows={2} placeholder={t('Ej: Actualizó su número de teléfono.')} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setEditPersonal(false)} disabled={submitting}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitPersonal} loading={submitting}>{t('Enviar propuesta')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Fee change modal */}
      <Modal open={feeChangeOpen} onOpenChange={(o) => !o && setFeeChangeOpen(false)}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar cambio de cuota')}</ModalTitle>
            <ModalDescription>{t('Esta solicitud será revisada por coordinación antes de aplicarse.')}</ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <Input
              label={t('Nueva cuota (MXN)')}
              type="number"
              min={0}
              value={feeChangeValue}
              onChange={(e) => setFeeChangeValue(e.target.value)}
              helper={t('0 = sin costo')}
            />
            <Textarea label={t('Motivo del cambio *')} value={feeChangeNotes}
              onChange={(e) => setFeeChangeNotes(e.target.value)}
              rows={2} placeholder={t('Ej: Solicitó reducción por cambio en su situación económica.')} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setFeeChangeOpen(false)} disabled={submittingFee}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitFeeChange} loading={submittingFee}>{t('Enviar solicitud')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Discharge modal */}
      <Modal open={dischargeOpen} onOpenChange={(o) => !o && setDischargeOpen(false)}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar: {patient_discharge}', { patient_discharge: t(APPROVAL_TYPE_LABEL.patient_discharge) })}</ModalTitle>
            <ModalDescription>{t('Esta solicitud será revisada por coordinación antes de aplicarse.')}</ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div className="p-3 rounded-lg bg-brand-surface-2 text-sm text-brand-muted">
              {t('{Persona}')}: <span className="font-medium text-brand-text">{patient.preferred_name || patient.full_name}</span>
            </div>
            <Textarea label={t('Motivo del cierre *')} value={dischargeNotes}
              onChange={(e) => setDischargeNotes(e.target.value)}
              rows={3} placeholder={t('Ej: Alcanzó los objetivos acordados. Se concluye el {proceso} de forma planificada.')} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setDischargeOpen(false)} disabled={submittingDischarge}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitDischarge} loading={submittingDischarge}>{t('Enviar solicitud')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Therapist reassignment request modal */}
      <Modal open={reassignOpen} onOpenChange={(o) => !o && setReassignOpen(false)}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar cambio de {profesional}')}</ModalTitle>
            <ModalDescription>{t('Coordinación revisará esta solicitud antes de aplicar el cambio.')}</ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div className="p-3 rounded-lg bg-brand-surface-2 text-sm text-brand-muted">
              {t('{Persona}')}: <span className="font-medium text-brand-text">{patient.preferred_name || patient.full_name}</span>
            </div>
            <SelectField
              label={t('Nuevo registro de {profesional} *')}
              value={reassignForm.new_therapist_id}
              onValueChange={(v) => setReassignForm((f) => ({ ...f, new_therapist_id: v }))}
              options={[
                { value: '', label: t(SELECT.selectTherapist) },
                ...allTherapists
                  .filter(item => item.id !== therapistId)
                  .map(item => ({ value: item.id, label: item.preferred_name || item.full_name })),
              ]}
            />
            <Textarea label={t('Motivo de la reasignación *')} value={reassignForm.notes}
              onChange={(e) => setReassignForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3} placeholder={t('Ej. Conflicto de horario permanente. Se solicita transferir a {profesional} con disponibilidad los martes.')} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setReassignOpen(false)} disabled={submittingReassign}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitReassign} loading={submittingReassign}>{t('Enviar solicitud')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Edit proceso modal */}
      <Modal open={editProcess} onOpenChange={(o) => !o && setEditProcess(false)}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Proponer cambio: {Proceso}')}</ModalTitle>
            <ModalDescription>{t('Esta solicitud será revisada por coordinación antes de aplicarse.')}</ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <SelectField
              label={t('Frecuencia de {sesiones}')}
              value={formProcess.session_frequency}
              onValueChange={(v) => setFormProcess((p) => ({ ...p, session_frequency: v }))}
              options={traducirOpciones(t, FREQ_OPTIONS)}
            />
            <Input label={t('Notas de frecuencia')} value={formProcess.frequency_notes}
              placeholder={t('ej: Lunes y jueves a las 11:00')}
              onChange={(e) => setFormProcess((p) => ({ ...p, frequency_notes: e.target.value }))} />
            <Textarea label={t('Motivo de consulta')} value={formProcess.reason_for_consultation}
              rows={3} onChange={(e) => setFormProcess((p) => ({ ...p, reason_for_consultation: e.target.value }))} />
            <Textarea label={t('Motivo del cambio *')} value={proposalNotes}
              onChange={(e) => setProposalNotes(e.target.value)}
              rows={2} placeholder={t('Ej: Solicitó cambiar a frecuencia quincenal por situación económica.')} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setEditProcess(false)} disabled={submitting}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitProcess} loading={submitting}>{t('Enviar propuesta')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* P3: Registrar pago modal */}
      <Modal open={paymentOpen} onOpenChange={(o) => !o && setPaymentOpen(false)}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar registro de pago')}</ModalTitle>
            <ModalDescription>
              {t('Coordinación revisará y creará el registro. El reparto (80/20) se aplica al aprobar.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Input
                label={t('Monto (MXN) *')}
                type="number"
                min="0"
                step="10"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder="180"
              />
              <SelectField
                label={t('Método *')}
                value={paymentForm.method}
                onValueChange={(v) => setPaymentForm((f) => ({ ...f, method: v as 'transfer' | 'cash' }))}
                options={[
                  { value: 'transfer', label: t('Transferencia') },
                  { value: 'cash', label: t('Efectivo') },
                ]}
              />
            </div>
            {sessions.length > 0 && (() => {
              const now = Date.now()
              const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'America/Mexico_City' })
              const paymentSessions = sessions
                .filter((s) => ['attended', 'scheduled', 'confirmed'].includes(s.status))
                .sort((a, b) => Math.abs(new Date(a.scheduled_at).getTime() - now) - Math.abs(new Date(b.scheduled_at).getTime() - now))
              return (
                <>
                  <SelectField
                    label={t('{Sesion} asociada (opcional)')}
                    value={paymentForm.session_id}
                    onValueChange={(v) => setPaymentForm((f) => ({ ...f, session_id: v }))}
                    options={[
                      { value: '', label: t('Sin {sesion} específica') },
                      ...paymentSessions.map((s) => ({
                        value: s.id,
                        label: fmt.format(new Date(s.scheduled_at)),
                      })),
                    ]}
                  />
                  {!paymentForm.session_id && (
                    <p className="text-xs text-brand-orange bg-brand-orange/5 rounded-md px-3 py-2">
                      {t('Sin {sesion} asociada: el pago se atribuye a {persona} pero no queda ligado a ninguna {sesion}. Esto puede generar discrepancias en el corte semanal de coordinación.')}
                    </p>
                  )}
                </>
              )
            })()}
            <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
              <input
                type="checkbox"
                checked={paymentForm.is_advance}
                onChange={(e) => setPaymentForm((f) => ({ ...f, is_advance: e.target.checked }))}
                className="rounded border-brand-border"
              />
              <span>{t('Pago adelantado (entra y sale en la misma semana)')}</span>
            </label>
            {paymentForm.method === 'cash' && (
              <p className="text-xs text-brand-orange bg-brand-orange/5 rounded-md px-3 py-2">
                {t('Efectivo: {profesional} retiene el monto completo y adeuda el {porcentaje}% a la {organizacion} (solo si la cuota es de {umbral} o más).', { porcentaje: porcentajeOrganizacion(configReparto), umbral: formatMxn(configReparto.fee_threshold) })}
                {adeudoEstimado > 0 && <> {t('Adeudo estimado: {monto}.', { monto: formatMxn(adeudoEstimado) })}</>}
              </p>
            )}
            <Textarea
              label={t('Contexto / notas *')}
              value={paymentForm.notes}
              onChange={(e) => setPaymentForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3}
              placeholder={t('Ej. Pago de {sesion} del martes 12. / Abono adelantado por las próximas 4 {sesiones}.')}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setPaymentOpen(false)} disabled={submittingPayment}>
              {t('Cancelar')}
            </Button>
            <Button
              onClick={handleSubmitPayment}
              loading={submittingPayment}
              leftIcon={<DollarSign size={15} />}
            >
              {t('Enviar solicitud')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Modal: solicitar sesión individual */}
      <Modal open={showSessionReq} onOpenChange={(o) => { if (!o) { setSessionReqForm({ date: '', time: '', duration: '50', room_id: '', notes: '' }); setShowSessionReq(false) } }}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar {sesion} individual')}</ModalTitle>
            <ModalDescription>
              {t('Coordinación revisará y creará la {sesion} si hay disponibilidad. La solicitud quedará pendiente de aprobación.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div className="rounded-lg bg-brand-surface-2 px-3 py-2 text-sm">
              <span className="text-brand-muted">{t('{Persona}')}: </span>
              <span className="font-medium">{patient.preferred_name || patient.full_name}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label={t('Fecha *')} type="date"
                value={sessionReqForm.date}
                onChange={(e) => setSessionReqForm((f) => ({ ...f, date: e.target.value, time: '' }))}
              />
              {loadingSessionSlots ? (
                <div className="flex items-end pb-2"><Loader2 size={16} className="animate-spin text-brand-muted" /><span className="text-xs text-brand-muted ml-2">{t('Cargando…')}</span></div>
              ) : sessionSlots.length > 0 ? (
                <SelectField label={t('Hora disponible *')} value={sessionReqForm.time}
                  onValueChange={(v) => setSessionReqForm((f) => ({ ...f, time: v }))}
                  options={sessionSlots.map((s) => ({ value: s, label: s }))}
                  placeholder={t('Selecciona horario…')}
                />
              ) : sessionReqForm.date ? (
                <div className="flex items-end pb-2"><p className="text-xs text-brand-orange">{t('Sin horarios libres ese día.')}</p></div>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SelectField label={t('Duración')} value={sessionReqForm.duration}
                onValueChange={(v) => setSessionReqForm((f) => ({ ...f, duration: v }))}
                options={traducirOpciones(t, DURATION_OPTIONS)}
              />
              <SelectField label={t('{Sala} (opcional)')} value={sessionReqForm.room_id}
                onValueChange={(v) => setSessionReqForm((f) => ({ ...f, room_id: v }))}
                options={[{ value: '', label: t('Sin preferencia') }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]}
              />
            </div>
            <Textarea label={t('Motivo / contexto *')} value={sessionReqForm.notes}
              onChange={(e) => setSessionReqForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3} placeholder={t('Explica brevemente por qué necesitas esta {sesion}.')} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setShowSessionReq(false)} disabled={savingSession}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitSessionReq} loading={savingSession} leftIcon={<CalendarDays size={16} />}>
              {t('Enviar solicitud')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Modal: Solicitar serie semanal */}
      <Modal open={showRecurrenceReq} onOpenChange={(o) => { if (!o) { setRecurrenceReqForm({ first_date: '', first_time: '', duration: '50', room_id: '', notes: '' }); setShowRecurrenceReq(false) } }}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar serie semanal')}</ModalTitle>
            <ModalDescription>
              {t('Coordinación creará {sesiones} semanales a partir de la primera fecha. Quedará pendiente de aprobación.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <div className="rounded-lg bg-brand-surface-2 px-3 py-2 text-sm">
              <span className="text-brand-muted">{t('{Persona}')}: </span>
              <span className="font-medium">{patient.preferred_name || patient.full_name}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label={t('Primera {sesion} *')} type="date"
                value={recurrenceReqForm.first_date}
                onChange={(e) => setRecurrenceReqForm((f) => ({ ...f, first_date: e.target.value, first_time: '' }))}
              />
              {loadingRecurrenceSlots ? (
                <div className="flex items-end pb-2"><Loader2 size={16} className="animate-spin text-brand-muted" /><span className="text-xs text-brand-muted ml-2">{t('Cargando…')}</span></div>
              ) : recurrenceSlots.length > 0 ? (
                <SelectField label={t('Hora disponible *')} value={recurrenceReqForm.first_time}
                  onValueChange={(v) => setRecurrenceReqForm((f) => ({ ...f, first_time: v }))}
                  options={recurrenceSlots.map((s) => ({ value: s, label: s }))}
                  placeholder={t('Selecciona horario…')}
                />
              ) : recurrenceReqForm.first_date ? (
                <div className="flex items-end pb-2"><p className="text-xs text-brand-orange">{t('Sin horarios libres ese día.')}</p></div>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SelectField label={t('Duración')} value={recurrenceReqForm.duration}
                onValueChange={(v) => setRecurrenceReqForm((f) => ({ ...f, duration: v }))}
                options={traducirOpciones(t, DURATION_OPTIONS)}
              />
              <SelectField label={t('{Sala} (opcional)')} value={recurrenceReqForm.room_id}
                onValueChange={(v) => setRecurrenceReqForm((f) => ({ ...f, room_id: v }))}
                options={[{ value: '', label: t('Sin preferencia') }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]}
              />
            </div>
            <Textarea label={t('Motivo / contexto *')} value={recurrenceReqForm.notes}
              onChange={(e) => setRecurrenceReqForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3} placeholder={t('Describe el motivo: inicio de proceso, cambio de horario, etc.')} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setShowRecurrenceReq(false)} disabled={savingRecurrence}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmitRecurrenceReq} loading={savingRecurrence} leftIcon={<Repeat2 size={16} />}>
              {t('Enviar solicitud')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Modal: Subir documento */}
      <Modal open={uploadOpen} onOpenChange={(o) => { if (!o) { setUploadForm({ doc_type: '', file: null }); setUploadOpen(false) } }}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Subir documento')}</ModalTitle>
            <ModalDescription>
              {t('Sube INE, carta de acuerdo u otro documento de {persona}. El archivo quedará en su {expediente}.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-4">
            <SelectField
              label={t('Tipo de documento *')}
              value={uploadForm.doc_type}
              onValueChange={(v) => setUploadForm((f) => ({ ...f, doc_type: v }))}
              options={traducirOpciones(t, DOC_TYPE_OPTIONS)}
              placeholder={t('Selecciona el tipo…')}
            />
            <div>
              <p className="text-sm font-medium text-brand-text mb-2">{t('Archivo *')}</p>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => setUploadForm((f) => ({ ...f, file: e.target.files?.[0] ?? null }))}
                className="text-sm text-brand-text file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-brand-surface-2 file:text-brand-text hover:file:bg-brand-teal/10"
              />
              {uploadForm.file && (() => {
                const f = uploadForm.file
                const mb = formatNumero(f.size / 1024 / 1024, 2)
                const isImg = f.type.startsWith('image/')
                const willCompress = isImg && f.size > MAX_UPLOAD_TARGET
                const tooBig = !isImg && f.size > MAX_FILE_BYTES
                return (
                  <p className={`text-xs mt-1 ${tooBig ? 'text-brand-red' : willCompress ? 'text-brand-teal' : 'text-brand-muted'}`}>
                    {t('{mb} MB', { mb })}
                    {tooBig && <> {t('— demasiado grande')}</>}
                    {willCompress && <> {t('— se comprimirá automáticamente')}</>}
                  </p>
                )
              })()}
              <p className="text-xs text-brand-muted mt-1">{t('PDF, JPG o PNG · Fotos de celular (INE) se comprimen automáticamente.')}</p>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setUploadOpen(false)} disabled={uploading}>{t('Cancelar')}</Button>
            <Button onClick={handleUploadDoc} loading={uploading} leftIcon={<Upload size={15} />}>
              {uploading ? uploadMsg : t('Subir documento')}
            </Button>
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
