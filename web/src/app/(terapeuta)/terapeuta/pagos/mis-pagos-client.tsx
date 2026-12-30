'use client'

import * as React from 'react'
import { DollarSign, Loader2, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter,
} from '@/components/ui/modal'
import { PatientStatusBadge } from '@/components/shared/status-badge'
import { BalancePolicyCard } from '@/components/shared/balance-policy-card'
import { toast } from '@/components/ui/toast'
import { createBrowserClient } from '@/lib/supabase/browser'
import { useT } from '@/lib/idiomas/cliente'
import { LISTA_NOTAS_AUTOMATICAS } from '@/lib/labels'
import { traducirSiEsDeFabrica } from '@/lib/idiomas/nucleo'
import type { Idiomas } from '@/lib/idiomas/catalogos'
import { Trans } from '@/lib/idiomas/trans'

interface PaymentRequest {
  id: string
  status: string
  created_at: string
  reviewed_at: string | null
  requester_notes: string | null
  reviewer_notes: string | null
  payload_requested: Record<string, unknown>
  patient: { preferred_name?: string; full_name?: string } | null
}

interface MyPatient {
  id: string
  full_name: string
  preferred_name: string
  status: string
  session_fee: number
  is_free_tier: boolean
}

interface Props {
  userId: string
  therapistId: string
  paymentRequests: PaymentRequest[]
  myPatients: MyPatient[]
  balancePolicy: 'arrastrar' | 'liquidar'
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'approved') return <CheckCircle2 size={14} className="text-brand-teal shrink-0" />
  if (status === 'rejected') return <XCircle size={14} className="text-brand-red shrink-0" />
  return <Clock size={14} className="text-brand-yellow shrink-0" />
}

function statusLabel(s: string, t: Idiomas['t']) {
  if (s === 'approved') return t('Aprobado')
  if (s === 'rejected') return t('Rechazado')
  return t('Pendiente de aprobación')
}

function statusVariant(s: string): 'success' | 'danger' | 'warning' {
  if (s === 'approved') return 'success'
  if (s === 'rejected') return 'danger'
  return 'warning'
}

interface SessionOption { id: string; scheduled_at: string; status: string }

export function MisPagosClient({ userId, therapistId, paymentRequests: initial, myPatients, balancePolicy }: Props) {
  const { t, locale, formatMxn, formatDateTime, relativeTime, tn } = useT()
  const [items, setItems] = React.useState(initial)
  const [paymentOpen, setPaymentOpen] = React.useState(false)
  const [paymentForm, setPaymentForm] = React.useState({
    patient_id: '', session_id: '', amount: '', method: 'transfer' as 'transfer' | 'cash',
    is_advance: false, notes: '',
  })
  const [sessionOptions, setSessionOptions] = React.useState<SessionOption[]>([])
  const [loadingSessions, setLoadingSessions] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)

  const selectedPatient = myPatients.find((p) => p.id === paymentForm.patient_id) ?? null

  // Load sessions when patient changes
  React.useEffect(() => {
    if (!paymentForm.patient_id) { setSessionOptions([]); return }
    setLoadingSessions(true)
    const yearAgo = new Date(Date.now() - 365 * 86400_000).toISOString()
    const params = new URLSearchParams({
      patient_id: paymentForm.patient_id,
      status: 'attended,scheduled,confirmed',
      from: yearAgo,
    })
    fetch(`/api/sessions?${params}`)
      .then((r) => r.json())
      .then((data) => {
        if (!Array.isArray(data)) { setSessionOptions([]); return }
        const now = Date.now()
        const sorted = (data as SessionOption[])
          .filter((s) => ['attended', 'scheduled', 'confirmed'].includes(s.status))
          .sort((a, b) => Math.abs(new Date(a.scheduled_at).getTime() - now) - Math.abs(new Date(b.scheduled_at).getTime() - now))
        setSessionOptions(sorted)
      })
      .catch(() => setSessionOptions([]))
      .finally(() => setLoadingSessions(false))
    setPaymentForm((f) => ({ ...f, session_id: '' }))
  }, [paymentForm.patient_id])

  // realtime: watch for updates to our payment_request approvals
  React.useEffect(() => {
    const supabase = createBrowserClient()
    const channel = supabase
      .channel(`mis-pagos-${userId}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'pending_approvals',
        filter: `requested_by_user_id=eq.${userId}`,
      }, async (payload) => {
        if (payload.eventType === 'INSERT') {
          const { data } = await supabase
            .from('pending_approvals')
            .select('id, status, created_at, reviewed_at, requester_notes, reviewer_notes, payload_requested, patient:patients(preferred_name, full_name)')
            .eq('id', (payload.new as { id: string }).id)
            .single()
          if (data && (data as unknown as PaymentRequest & { type: string }).type === 'payment_request') {
            setItems((prev) => [data as unknown as PaymentRequest, ...prev])
          }
        } else if (payload.eventType === 'UPDATE') {
          setItems((prev) =>
            prev.map((a) =>
              a.id === (payload.new as { id: string }).id
                ? { ...a, ...(payload.new as PaymentRequest) }
                : a,
            ),
          )
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [userId])

  const resetForm = () => {
    setPaymentForm({ patient_id: '', session_id: '', amount: '', method: 'transfer', is_advance: false, notes: '' })
    setSessionOptions([])
    setPaymentOpen(false)
  }

  const handleSubmit = async () => {
    if (!paymentForm.patient_id) { toast.error(t('Selecciona {persona}.')); return }
    const amount = Number(paymentForm.amount)
    if (!amount || amount <= 0) { toast.error(t('Ingresa un monto válido.')); return }
    if (paymentForm.notes.trim().length < 10) {
      toast.error(t('Agrega una nota explicando el pago (mín. 10 caracteres).'))
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'payment_request',
          patient_id: paymentForm.patient_id,
          payload_requested: {
            patient_id: paymentForm.patient_id,
            session_id: paymentForm.session_id || null,
            amount,
            payment_method: paymentForm.method,
            is_advance: paymentForm.is_advance,
          },
          requester_notes: paymentForm.notes,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('Error al enviar.')); return }
      toast.success(t('Solicitud de pago enviada a coordinación. Quedará pendiente de aprobación.'))
      resetForm()
    } catch { toast.error(t('Error de conexión.'))
    } finally { setSubmitting(false) }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header row */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="text-sm text-brand-muted">
          {items.length === 0
            ? t('No has enviado solicitudes de pago aún.')
            : tn(items.length, '{n} solicitud enviada', '{n} solicitudes enviadas')}
        </p>
        <Button
          leftIcon={<DollarSign size={15} />}
          onClick={() => setPaymentOpen(true)}
          disabled={myPatients.length === 0}
        >
          {t('Registrar pago')}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Payment requests list */}
        <div className="lg:col-span-2 flex flex-col gap-3 stagger-list">
          {items.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-brand-muted text-sm">
                {t('Aquí aparecerán tus solicitudes de pago y su estado.')}
              </CardContent>
            </Card>
          ) : (
            items.map((item) => {
              const payload = item.payload_requested
              const amount = typeof payload.amount === 'number' ? payload.amount : null
              const method = payload.payment_method === 'cash' ? t('Efectivo') : t('Transferencia')
              const isAdvance = !!payload.is_advance
              return (
                <Card key={item.id} className="card-lift border border-brand-border">
                  <CardContent className="p-5">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <StatusIcon status={item.status} />
                      <Badge variant={statusVariant(item.status)}>{statusLabel(item.status, t)}</Badge>
                      {isAdvance && <Badge variant="teal">{t('Adelantado')}</Badge>}
                      <span className="text-xs text-brand-muted ml-auto"><span suppressHydrationWarning>{relativeTime(item.created_at)}</span></span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm mb-2">
                      {item.patient && (
                        <span>
                          <span className="text-brand-muted">{t('{Persona}')}: </span>
                          <span className="font-medium">{item.patient.preferred_name || item.patient.full_name}</span>
                        </span>
                      )}
                      {amount !== null && (
                        <span>
                          <span className="text-brand-muted">{t('Monto:')}</span>
                          <span className="font-medium">{formatMxn(amount)}</span>
                        </span>
                      )}
                      <span>
                        <span className="text-brand-muted">{t('Método:')}</span>
                        <span>{method}</span>
                      </span>
                    </div>
                    {item.requester_notes && (
                      <div className="rounded-lg bg-brand-surface-2 p-3 text-sm mt-2">
                        <p className="text-xs uppercase tracking-wide text-brand-muted mb-1">{t('Tu nota')}</p>
                        <p>{item.requester_notes}</p>
                      </div>
                    )}
                    {item.reviewer_notes && (
                      <div className="rounded-lg border border-brand-border bg-brand-bg p-3 text-sm mt-2">
                        <p className="text-xs uppercase tracking-wide text-brand-muted mb-1">{t('Respuesta de coordinación')}</p>
                        <p>{traducirSiEsDeFabrica(t, item.reviewer_notes, LISTA_NOTAS_AUTOMATICAS)}</p>
                        {item.reviewed_at && (
                          <p className="text-xs text-brand-muted mt-1">{formatDateTime(item.reviewed_at)}</p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>

        {/* Sidebar: policy + info */}
        <div className="flex flex-col gap-4">
          <BalancePolicyCard therapistId={therapistId} initialPolicy={balancePolicy} />
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{t('Cómo funciona')}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-brand-muted flex flex-col gap-2 leading-relaxed">
              <p>{t('1. Registras el pago desde aquí o desde la ficha de {persona}.')}</p>
              <p><Trans texto={t('2. Coordinación lo revisa y aprueba — aparecerá como <1>Aprobado</1>.')} partes={[<strong />]} /></p>
              <p>{t('3. El reparto (transferencia: 80 % tuyo / 20 % organización; efectivo: 100 % tuyo con adeudo semanal) se aplica al aprobar.')}</p>
              <p>{t('4. Si coordinación rechaza, te aparecerá aquí con su nota.')}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal registrar pago */}
      <Modal open={paymentOpen} onOpenChange={(o) => !o && resetForm()}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{t('Solicitar registro de pago')}</ModalTitle>
            <ModalDescription>
              {t('Coordinación revisará y aprobará el registro. El reparto se aplica al momento de aprobar.')}
            </ModalDescription>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-4">
            {/* Patient selector */}
            <div>
              <p className="text-sm font-medium text-brand-text mb-2">{t('{Persona}')} *</p>
              <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1">
                {myPatients.map((p) => (
                  <button
                    key={p.id} type="button"
                    onClick={() => setPaymentForm((f) => ({ ...f, patient_id: p.id }))}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg border text-left transition-colors ${
                      paymentForm.patient_id === p.id
                        ? 'border-brand-teal bg-brand-teal/10'
                        : 'border-brand-border hover:border-brand-teal/50 hover:bg-brand-surface-2'
                    }`}
                  >
                    <span className="text-sm font-medium text-brand-text truncate flex-1">
                      {p.preferred_name || p.full_name}
                    </span>
                    <PatientStatusBadge status={p.status} />
                    <Badge variant="muted">{p.is_free_tier ? t('Libre') : formatMxn(p.session_fee)}</Badge>
                  </button>
                ))}
              </div>
            </div>

            {/* Session selector — loads after patient is picked */}
            {paymentForm.patient_id && (
              <div>
                {loadingSessions ? (
                  <p className="text-xs text-brand-muted">{t('Cargando {sesiones}…')}</p>
                ) : (
                  <SelectField
                    label={t('{Sesion} (recomendado)')}
                    value={paymentForm.session_id}
                    onValueChange={(v) => setPaymentForm((f) => ({ ...f, session_id: v }))}
                    options={[
                      { value: '', label: t('Sin {sesion} específica') },
                      ...sessionOptions.map((s) => ({
                        value: s.id,
                        label: new Intl.DateTimeFormat(locale, {
                          weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                          timeZone: 'America/Mexico_City',
                        }).format(new Date(s.scheduled_at)),
                      })),
                    ]}
                  />
                )}
                {!paymentForm.session_id && (
                  <p className="text-xs text-brand-orange bg-brand-orange/5 rounded-md px-3 py-2 mt-1">
                    {t('Sin {sesion}: el pago queda sin ligar y puede crear discrepancias en el corte de coordinación.')}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Input
                label={t('Monto (MXN) *')}
                type="number" min="0" step="10"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder={selectedPatient ? String(selectedPatient.session_fee) : '0'}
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
                {t('Efectivo: retiene el monto completo y adeuda el 20 % a la organización en el corte semanal.')}
              </p>
            )}

            <Textarea
              label={t('Notas *')}
              value={paymentForm.notes}
              onChange={(e) => setPaymentForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3}
              placeholder={t('Indica a qué {sesion} corresponde (fecha) para que coordinación pueda ligarlo.')}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={resetForm} disabled={submitting}>{t('Cancelar')}</Button>
            <Button onClick={handleSubmit} loading={submitting} leftIcon={<DollarSign size={15} />}>
              {t('Enviar solicitud')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}
