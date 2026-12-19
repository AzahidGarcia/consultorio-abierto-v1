'use client'

import { ENTITY, FORM_LABEL, SELECT } from '@/lib/labels'
import * as React from 'react'
import { UserPlus, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter,
} from '@/components/ui/modal'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { PatientStatusBadge } from '@/components/shared/status-badge'
import { HelpTooltip, PATIENT_STATUS_HELP } from '@/components/ui/tooltip'
import { toast } from '@/components/ui/toast'
import { formatMxn } from '@/lib/utils'
import Link from 'next/link'

interface Patient {
  id: string
  full_name: string
  preferred_name: string
  status: string
  session_fee: number
  is_free_tier: boolean
  onboarding_completed: boolean
  display_id: string | null
}

interface Props {
  patients: Patient[]
  therapistId: string
}

const EMPTY_FORM = {
  full_name: '',
  preferred_name: '',
  phone: '',
  email: '',
  age_range: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
  reason_for_consultation: '',
  session_fee: '',
  coordinator_notes: '',
  requester_notes: '',
}

const ACTIVE_STATUSES = ['active', 'paused']

export function MisPacientesClient({ patients, therapistId }: Props) {
  const [createOpen, setCreateOpen] = React.useState(false)
  const [form, setForm] = React.useState(EMPTY_FORM)
  const [submitting, setSubmitting] = React.useState(false)
  const [showInactive, setShowInactive] = React.useState(false)

  const visiblePatients = showInactive
    ? patients
    : patients.filter((p) => ACTIVE_STATUSES.includes(p.status))
  const inactiveCount = patients.filter((p) => !ACTIVE_STATUSES.includes(p.status)).length

  const set = (k: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleCreate = async () => {
    if (!form.full_name.trim() || !form.preferred_name.trim() || !form.phone.trim()) {
      toast.error('Nombre legal, nombre preferido y teléfono son obligatorios.')
      return
    }
    if (!form.emergency_contact_name.trim() || !form.emergency_contact_phone.trim()) {
      toast.error('El contacto de emergencia es obligatorio.')
      return
    }
    const fee = Number(form.session_fee)
    if (isNaN(fee) || fee < 0) {
      toast.error('La cuota debe ser un número mayor o igual a 0.')
      return
    }
    if (!form.requester_notes.trim() || form.requester_notes.trim().length < 10) {
      toast.error('Agrega una nota explicando el caso (mín. 10 caracteres).')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'new_patient',
          payload_requested: {
            full_name: form.full_name.trim(),
            preferred_name: form.preferred_name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim() || null,
            age_range: form.age_range.trim() || null,
            emergency_contact_name: form.emergency_contact_name.trim(),
            emergency_contact_phone: form.emergency_contact_phone.trim(),
            reason_for_consultation: form.reason_for_consultation.trim() || null,
            therapist_id: therapistId,
            session_fee: fee,
            coordinator_notes: form.coordinator_notes.trim() || null,
          },
          requester_notes: form.requester_notes.trim(),
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || 'No se pudo enviar la solicitud.'); return }
      toast.success(`Solicitud de registro de ${ENTITY.patient} enviada a coordinación.`)
      setCreateOpen(false)
      setForm(EMPTY_FORM)
    } catch {
      toast.error('Error de red.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <p className="text-xs text-brand-muted">
            {`Haz clic en un registro para ver su ${ENTITY.record}.`}
          </p>
          <HelpTooltip title={`Estados de ${ENTITY.patient}`} items={PATIENT_STATUS_HELP} side="right" />
          {inactiveCount > 0 && (
            <button
              type="button"
              onClick={() => setShowInactive((v) => !v)}
              className="text-xs text-brand-muted hover:text-brand-text underline underline-offset-2 transition-colors"
            >
              {showInactive ? 'Ocultar dados de alta' : `Mostrar dados de alta (${inactiveCount})`}
            </button>
          )}
        </div>
        <Button
          size="sm"
          leftIcon={<UserPlus size={14} />}
          onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
        >
          {`Solicitar registro de ${ENTITY.patient}`}
        </Button>
      </div>

      {visiblePatients.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-brand-muted">
            {`No tienes ${ENTITY.patients} a tu cargo.`}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 stagger-list">
          {visiblePatients.map((p) => (
            // Enlace (no botón): se puede abrir en otra pestaña y lo leen bien los lectores de pantalla
            <Link
              key={p.id}
              href={`/terapeuta/mis-pacientes/${p.id}`}
              className="block text-left w-full"
            >
              <Card className="card-spotlight h-full border border-brand-border cursor-pointer">
                <CardContent className="p-5 flex items-center gap-3">
                  <Avatar name={p.preferred_name || p.full_name} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5">
                      <p className="font-medium text-brand-text truncate">
                        {p.preferred_name || p.full_name}
                      </p>
                      {p.display_id && (
                        <span className="text-[10px] font-mono text-brand-muted/60 shrink-0">{p.display_id}</span>
                      )}
                    </div>
                    <p className="text-xs text-brand-muted">
                      {p.is_free_tier ? SELECT.freeRoom : formatMxn(p.session_fee)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <PatientStatusBadge status={p.status} />
                      {!p.onboarding_completed && (
                        <Badge variant="warning">Onboarding incompleto</Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Modal: solicitar registro de persona atendida */}
      <Modal open={createOpen} onOpenChange={setCreateOpen}>
        <ModalContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <ModalHeader>
            <ModalTitle>{`Solicitar registro de ${ENTITY.patient}`}</ModalTitle>
            <ModalDescription>
              La solicitud pasa a coordinación para aprobación. El registro se crea hasta que coordinación apruebe.
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="grid gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-brand-muted mb-1 block">Nombre legal *</label>
                <Input value={form.full_name} onChange={set('full_name')} placeholder="Nombre completo legal" />
              </div>
              <div>
                <label className="text-xs font-medium text-brand-muted mb-1 block">Nombre preferido *</label>
                <Input value={form.preferred_name} onChange={set('preferred_name')} placeholder="¿Cómo le llaman?" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-brand-muted mb-1 block">Teléfono *</label>
                <Input value={form.phone} onChange={set('phone')} placeholder="10 dígitos" />
              </div>
              <div>
                <label className="text-xs font-medium text-brand-muted mb-1 block">Email</label>
                <Input value={form.email} onChange={set('email')} placeholder="opcional" type="email" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-brand-muted mb-1 block">Rango de edad</label>
                <Input value={form.age_range} onChange={set('age_range')} placeholder="ej. 25–30" />
              </div>
              <div>
                <label className="text-xs font-medium text-brand-muted mb-1 block">{FORM_LABEL.sessionFee} *</label>
                <Input value={form.session_fee} onChange={set('session_fee')} placeholder="0 para gratuito" type="number" min="0" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-brand-muted mb-1 block">Contacto de emergencia (nombre) *</label>
                <Input value={form.emergency_contact_name} onChange={set('emergency_contact_name')} placeholder="Nombre del contacto" />
              </div>
              <div>
                <label className="text-xs font-medium text-brand-muted mb-1 block">Contacto de emergencia (tel) *</label>
                <Input value={form.emergency_contact_phone} onChange={set('emergency_contact_phone')} placeholder="Teléfono del contacto" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-brand-muted mb-1 block">{FORM_LABEL.consultationReason}</label>
              <Textarea value={form.reason_for_consultation} onChange={set('reason_for_consultation')} placeholder={`Describe brevemente: ${FORM_LABEL.consultationReason.toLowerCase()}`} rows={2} />
            </div>
            <div>
              <label className="text-xs font-medium text-brand-muted mb-1 block">Notas para coordinación</label>
              <Textarea value={form.coordinator_notes} onChange={set('coordinator_notes')} placeholder="Información adicional para coordinación" rows={2} />
            </div>
            <div>
              <label className="text-xs font-medium text-brand-muted mb-1 block">Nota de la solicitud * (mín. 10 caracteres)</label>
              <Textarea
                value={form.requester_notes}
                onChange={set('requester_notes')}
                placeholder="¿Por qué solicitas el registro? Contexto del caso..."
                rows={3}
              />
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={submitting}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={submitting}
              leftIcon={submitting ? <Loader2 size={14} className="animate-spin" /> : undefined}>
              {submitting ? 'Enviando…' : 'Enviar solicitud'}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  )
}
