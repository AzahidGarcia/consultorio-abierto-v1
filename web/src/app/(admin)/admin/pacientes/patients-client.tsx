'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Search, UserPlus, Loader2 } from 'lucide-react'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter,
} from '@/components/ui/modal'
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { PatientStatusBadge } from '@/components/shared/status-badge'
import { HelpTooltip, PATIENT_STATUS_HELP } from '@/components/ui/tooltip'
import { toast } from '@/components/ui/toast'
import { ACTION, ERROR, FORM_LABEL, SELECT, SUCCESS } from '@/lib/labels'
import type { Patient, Therapist } from '@/types/database'
import { useT } from '@/lib/idiomas/cliente'

interface Props {
  initialPatients: Patient[]
  therapists: Pick<Therapist, 'id' | 'full_name' | 'preferred_name'>[]
}

const EMPTY_FORM = {
  full_name: '', preferred_name: '', phone: '', email: '',
  age_range: '', emergency_contact_name: '', emergency_contact_phone: '',
  reason_for_consultation: '', therapist_id: '', session_fee: '',
  coordinator_notes: '',
}

export function PatientsClient({ initialPatients, therapists }: Props) {
  const { t, formatMxn, enFrase } = useT()
  const router = useRouter()
  const [patients, setPatients] = React.useState(initialPatients)
  const [search, setSearch] = React.useState('')
  const [therapistFilter, setTherapistFilter] = React.useState<string>('all')
  const [statusFilter, setStatusFilter] = React.useState<string>('active_paused')
  const [feeFilter, setFeeFilter] = React.useState<string>('all')
  const [onboardingFilter, setOnboardingFilter] = React.useState<string>('all')
  const [showCreate, setShowCreate] = React.useState(false)
  const [form, setForm] = React.useState(EMPTY_FORM)
  const [creating, setCreating] = React.useState(false)
  const [formError, setFormError] = React.useState<string | null>(null)

  const therapistById = React.useMemo(() => {
    const map = new Map<string, string>()
    therapists.forEach((item) => map.set(item.id, item.preferred_name || item.full_name))
    return map
  }, [therapists])

  const filtered = React.useMemo(() => {
    return patients.filter((p) => {
      if (search) {
        const q = search.toLowerCase()
        const inName = (p.preferred_name || '').toLowerCase().includes(q) || (p.full_name || '').toLowerCase().includes(q) || (p.display_id || '').toLowerCase().includes(q)
        if (!inName) return false
      }
      if (therapistFilter !== 'all' && p.therapist_id !== therapistFilter) return false
      if (statusFilter === 'active_paused' && !['active', 'paused'].includes(p.status)) return false
      else if (statusFilter !== 'all' && statusFilter !== 'active_paused' && p.status !== statusFilter) return false
      if (feeFilter === 'free' && !p.is_free_tier) return false
      if (feeFilter === 'paid' && p.is_free_tier) return false
      if (onboardingFilter === 'complete' && !p.onboarding_completed) return false
      if (onboardingFilter === 'incomplete' && p.onboarding_completed) return false
      return true
    })
  }, [patients, search, therapistFilter, statusFilter, feeFilter, onboardingFilter])

  const handleCreate = async () => {
    setFormError(null)
    if (!form.full_name || !form.preferred_name || !form.phone || !form.therapist_id) {
      setFormError(t(ERROR.patientRequired))
      return
    }
    if (!form.emergency_contact_name || !form.emergency_contact_phone) {
      setFormError(t(ERROR.emergencyRequired))
      return
    }
    setCreating(true)
    try {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name,
          preferred_name: form.preferred_name,
          phone: form.phone,
          email: form.email || null,
          age_range: form.age_range || null,
          emergency_contact_name: form.emergency_contact_name,
          emergency_contact_phone: form.emergency_contact_phone,
          reason_for_consultation: form.reason_for_consultation || null,
          therapist_id: form.therapist_id,
          session_fee: Number(form.session_fee) || 0,
          coordinator_notes: form.coordinator_notes || null,
          intake_source: 'manual',
        }),
      })
      const json = await res.json()
      if (!res.ok) { setFormError(json?.error || t(ERROR.patientCreateFail)); return }
      toast.success(t(SUCCESS.patientCreated))
      setPatients((prev) => [json as Patient, ...prev])
      setShowCreate(false)
      setForm(EMPTY_FORM)
    } catch { setFormError(t('Error de red.'))
    } finally { setCreating(false) }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5 flex-1">
          <div className="md:col-span-2">
            <Input label={t(FORM_LABEL.search)} placeholder={t('Nombre de {persona}')}
              leftIcon={<Search size={16} />} value={search}
              onChange={(e) => setSearch(e.target.value)} />
          </div>
          <SelectField label={t(FORM_LABEL.therapistFilter)} value={therapistFilter} onValueChange={setTherapistFilter}
            options={[{ value: 'all', label: t(SELECT.allInclusive) }, ...therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name }))]} />
          <SelectField label={t(FORM_LABEL.statusFilter)} value={statusFilter} onValueChange={setStatusFilter}
            options={[{ value: 'active_paused', label: t('{estado1} y {estado2}', { estado1: t(SELECT.statusActive), estado2: enFrase(t(SELECT.statusPaused)) }) }, { value: 'all', label: t('{todas} (incluye {estado})', { todas: t(SELECT.allInclusive), estado: enFrase(t(SELECT.statusDischarged)) }) }, { value: 'active', label: t(SELECT.statusActive) }, { value: 'paused', label: t(SELECT.statusPaused) }, { value: 'discharged', label: t(SELECT.statusDischarged) }, { value: 'archived', label: t(SELECT.statusArchived) }]} />
          <div className="grid gap-2 grid-cols-2">
            <SelectField label={t(FORM_LABEL.feeFilter)} value={feeFilter} onValueChange={setFeeFilter}
              options={[{ value: 'all', label: t(SELECT.allFem) }, { value: 'free', label: t(SELECT.feeFree) }, { value: 'paid', label: t(SELECT.feePaid) }]} />
            <SelectField label={t(FORM_LABEL.onboardingFilter)} value={onboardingFilter} onValueChange={setOnboardingFilter}
              options={[{ value: 'all', label: t(SELECT.all) }, { value: 'complete', label: t(SELECT.onboardingComplete) }, { value: 'incomplete', label: t(SELECT.onboardingIncomplete) }]} />
          </div>
        </div>
        <div className="shrink-0 sm:mt-6">
          <Button onClick={() => setShowCreate(true)} leftIcon={<UserPlus size={16} />} className="w-full sm:w-auto">{t(ACTION.newPatient)}</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('{Persona}')}</TableHead>
            <TableHead>{t('{Profesional}')}</TableHead>
            <TableHead>{t('Cuota')}</TableHead>
            <TableHead>
              <span className="inline-flex items-center gap-1">
                {t('Estado')}
                <HelpTooltip title={t('Estados de {persona}')} items={PATIENT_STATUS_HELP} side="top" />
              </span>
            </TableHead>
            <TableHead>{t('Onboarding')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 ? (
            <TableEmpty colSpan={5} message={t('Sin {personas} con esos filtros.')} />
          ) : (
            filtered.map((p) => (
              <TableRow key={p.id} onClick={() => router.push(`/admin/pacientes/${p.id}`)} className="cursor-pointer">
                <TableCell>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-brand-text">{p.preferred_name || p.full_name}</span>
                      {p.display_id && (
                        <span className="text-[10px] font-mono text-brand-muted/70 shrink-0">{p.display_id}</span>
                      )}
                    </div>
                    {p.preferred_name && p.preferred_name !== p.full_name && (
                      <span className="text-xs text-brand-muted">{p.full_name}</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>{therapistById.get(p.therapist_id) || '—'}</TableCell>
                <TableCell>{p.is_free_tier ? <Badge variant="purple">{t('Gratuito')}</Badge> : <span>{formatMxn(p.session_fee)}</span>}</TableCell>
                <TableCell><PatientStatusBadge status={p.status} /></TableCell>
                <TableCell>{p.onboarding_completed ? <Badge variant="success">{t('Completo')}</Badge> : <Badge variant="warning">{t('Incompleto')}</Badge>}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* Create Patient Modal */}
      <Modal open={showCreate} onOpenChange={setShowCreate}>
        <ModalContent className="max-w-2xl">
          <ModalHeader>
            <ModalTitle>{t(ACTION.newPatient)}</ModalTitle>
            <ModalDescription>{t('Registro manual desde coordinación.')}</ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-4">
            {formError && <p className="text-sm text-brand-red bg-brand-red/10 rounded-lg px-3 py-2">{formError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Nombre legal *')} value={form.full_name} onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))} />
              <Input label={t('Nombre preferido *')} value={form.preferred_name} onChange={(e) => setForm((p) => ({ ...p, preferred_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Teléfono *')} value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
              <Input label={t('Email')} type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Edad')} placeholder={t('ej: 32 años')} value={form.age_range} onChange={(e) => setForm((p) => ({ ...p, age_range: e.target.value }))} />
              <Input label={t(FORM_LABEL.sessionFee)} type="number" min={0} value={form.session_fee} onChange={(e) => setForm((p) => ({ ...p, session_fee: e.target.value }))} helper={t('0 = sin costo')} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t('Contacto emergencia (nombre) *')} value={form.emergency_contact_name} onChange={(e) => setForm((p) => ({ ...p, emergency_contact_name: e.target.value }))} />
              <Input label={t('Contacto emergencia (tel) *')} value={form.emergency_contact_phone} onChange={(e) => setForm((p) => ({ ...p, emergency_contact_phone: e.target.value }))} />
            </div>
            <SelectField label={`${FORM_LABEL.therapistAssigned} *`}
              value={form.therapist_id} onValueChange={(v) => setForm((p) => ({ ...p, therapist_id: v }))}
              options={[{ value: '', label: t(SELECT.selectTherapist) }, ...therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name }))]} />
            <Textarea label={t('Motivo de consulta')} value={form.reason_for_consultation}
              onChange={(e) => setForm((p) => ({ ...p, reason_for_consultation: e.target.value }))} />
            <Textarea label={t('Notas de coordinación')} value={form.coordinator_notes}
              onChange={(e) => setForm((p) => ({ ...p, coordinator_notes: e.target.value }))} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => { setShowCreate(false); setForm(EMPTY_FORM); setFormError(null) }}>{t(ACTION.cancel)}</Button>
            <Button onClick={handleCreate} disabled={creating}
              leftIcon={creating ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}>
              {creating ? t(ACTION.creating) : t(ACTION.createPatient)}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}
