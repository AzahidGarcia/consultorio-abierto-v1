'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Check, X, Clock, AlertTriangle, FileText, ChevronDown, ChevronUp, CalendarDays } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalBody, ModalFooter } from '@/components/ui/modal'
import { SessionStatusBadge } from '@/components/shared/status-badge'
import { toast } from '@/components/ui/toast'
import { useT, useTInstalacion } from '@/lib/idiomas/cliente'

interface Session {
  id: string
  scheduled_at: string
  status: string
  duration_minutes: number
  session_notes: string | null
  late_cancel_charged: boolean
  patient: {
    id: string
    preferred_name?: string
    is_free_tier?: boolean
    session_fee?: number
  } | null
}

type ModalMode = 'attend' | 'noshow' | 'notes'
type ModalStep = 'session' | 'payment'

interface ModalState {
  session: Session
  mode: ModalMode
}

export function ConfirmarClient({
  sessions,
  pendingSessions,
  tomorrowSessions = [],
  noteMin = 100,
}: {
  sessions: Session[]
  pendingSessions: Session[]
  tomorrowSessions?: Session[]
  noteMin?: number
}) {
  const { t, formatMxn, formatDateTime, tn } = useT()
  const instalacion = useTInstalacion()
  const NOTE_MIN = noteMin
  const NOSHOW_NOTE_MIN = 10
  const router = useRouter()
  const [modal, setModal] = React.useState<ModalState | null>(null)
  const [step, setStep] = React.useState<ModalStep>('session')
  const [loading, setLoading] = React.useState<string | null>(null)
  const [showPast, setShowPast] = React.useState(false)
  // Ref avoids stale closure when closeModal is called immediately after setting true
  const needsRefreshRef = React.useRef(false)

  // Step 1 — session form
  const [notes, setNotes] = React.useState('')
  const [lateCancelCharged, setLateCancelCharged] = React.useState(false)

  // Step 2 — payment form
  const [payMethod, setPayMethod] = React.useState<'cash' | 'transfer'>('cash')
  const [payAmount, setPayAmount] = React.useState('')
  const [payNotes, setPayNotes] = React.useState('')
  const [submittingPay, setSubmittingPay] = React.useState(false)

  const openModal = (session: Session, mode: ModalMode) => {
    needsRefreshRef.current = false
    setNotes(session.session_notes || '')
    setLateCancelCharged(session.late_cancel_charged)
    setStep('session')
    setPayMethod('cash')
    setPayAmount('')
    setPayNotes('')
    setModal({ session, mode })
  }

  const closeModal = () => {
    if (needsRefreshRef.current) router.refresh()
    needsRefreshRef.current = false
    setModal(null)
    setStep('session')
  }

  const registerLater = () => {
    toast.success(t('{Sesion} confirmada. Puedes registrar el pago desde Mis Pagos.'))
    closeModal()
  }

  const submitSession = async () => {
    if (!modal) return
    const minChars = modal.mode === 'noshow' ? NOSHOW_NOTE_MIN : NOTE_MIN
    if (modal.mode !== 'notes' && notes.trim().length < minChars) {
      const label = modal.mode === 'noshow' ? t('La nota de motivo') : t('La {nota}')
      toast.error(t('{etiqueta} debe tener al menos {minChars} caracteres (actualmente {n}).', { etiqueta: label, minChars, n: notes.trim().length }))
      return
    }

    setLoading(modal.session.id)
    try {
      const body: Record<string, unknown> = {
        session_notes: notes.trim() || null,
      }
      if (modal.mode === 'attend') {
        body.status = 'attended'
      } else if (modal.mode === 'noshow') {
        body.status = 'no_show'
        body.late_cancel_charged = lateCancelCharged
      }

      const res = await fetch(`/api/sessions/${modal.session.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo actualizar.'))
        return
      }

      needsRefreshRef.current = true

      if (modal.mode === 'attend' && !modal.session.patient?.is_free_tier) {
        // Advance to payment step; session is already confirmed
        setStep('payment')
      } else {
        toast.success(
          modal.mode === 'attend'
            ? t('Asistencia confirmada.')
            : modal.mode === 'noshow'
              ? t('No asistencia registrada.')
              : t('Notas guardadas.'),
        )
        closeModal()
      }
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(null)
    }
  }

  const submitPayment = async () => {
    if (!modal) return
    const amount = Number(payAmount)
    if (!payAmount || amount <= 0) {
      toast.error(t('Ingresa el monto del pago.'))
      return
    }
    if (!modal.session.patient?.id) {
      toast.error(t('No se pudo identificar a {persona}.'))
      return
    }

    const sessionFee = modal.session.patient?.session_fee ?? 0
    const feeMismatch = sessionFee > 0 && Math.abs(amount - sessionFee) > 0.01
    // Se guarda en la base y la lee coordinación: va en el idioma general de la plataforma
    const fecha = instalacion.formatDateTime(modal.session.scheduled_at)
    const autoNote = payMethod === 'cash' ? instalacion.t('Pago efectivo — {fecha}', { fecha }) : instalacion.t('Pago transferencia — {fecha}', { fecha })

    setSubmittingPay(true)
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'payment_request',
          patient_id: modal.session.patient.id,
          session_id: modal.session.id,
          payload_requested: {
            amount,
            payment_method: payMethod,
            ...(feeMismatch ? { fee_mismatch: true, session_fee_expected: sessionFee } : {}),
          },
          requester_notes: payNotes.trim() || autoNote,
        }),
      })

      if (res.status === 409) {
        toast.error(t('Ya existe una solicitud de pago pendiente para esta {sesion}.'))
        return
      }
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo registrar el pago.'))
        return
      }

      toast.success(t('Pago enviado a coordinación para aprobación.'))
      closeModal()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setSubmittingPay(false)
    }
  }

  const todayFinalized = sessions.filter((s) =>
    ['attended', 'no_show', 'cancelled', 'cancelled_free', 'cancelled_billed'].includes(s.status),
  )
  const todayPending = sessions.filter(
    (s) => !['attended', 'no_show', 'cancelled', 'cancelled_free', 'cancelled_billed'].includes(s.status),
  )
  const pendingNotes = pendingSessions.filter(
    (s) => !sessions.find((item) => item.id === s.id),
  )

  const notesOk = (s: Session) =>
    s.session_notes && s.session_notes.trim().length >= NOTE_MIN

  const modalTitle = () => {
    if (!modal) return ''
    if (modal.mode === 'noshow') return t('Registrar no asistencia')
    if (modal.mode === 'notes') return t('{Notas}')
    return step === 'payment' ? t('Registrar pago') : t('Confirmar asistencia')
  }

  const sessionFee = modal?.session.patient?.session_fee ?? 0
  const amountNum = Number(payAmount)
  const feeMismatch = payAmount !== '' && sessionFee > 0 && Math.abs(amountNum - sessionFee) > 0.01

  return (
    <div className="flex flex-col gap-6">
      {/* ── TODAY PENDING ── */}
      {todayPending.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-brand-muted uppercase tracking-wide mb-3">
            {t('Hoy — por confirmar')}
          </h2>
          <div className="flex flex-col gap-3 stagger-list">
            {todayPending.map((s) => {
              const fee = s.patient?.session_fee || 0
              const isFree = s.patient?.is_free_tier
              return (
                <Card key={s.id} className="card-lift border border-brand-border hover:border-brand-teal/30">
                  <CardContent className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <p className="font-medium text-brand-text">{formatDateTime(s.scheduled_at)}</p>
                      <p className="text-sm text-brand-muted">
                        {t('{nombre} · {duration_minutes} min', { nombre: s.patient?.preferred_name || '—', duration_minutes: s.duration_minutes })}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <SessionStatusBadge status={s.status} />
                        {isFree ? (
                          <Badge variant="purple">{t('Gratuito')}</Badge>
                        ) : (
                          <Badge variant="teal">{t('Cuota {monto}', { monto: formatMxn(fee) })}</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="success"
                        leftIcon={<Check size={15} />}
                        onClick={() => openModal(s, 'attend')}
                      >
                        {t('Asistió')}
                      </Button>
                      <Button
                        variant="danger"
                        leftIcon={<X size={15} />}
                        onClick={() => openModal(s, 'noshow')}
                      >
                        {t('No asistió')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>
      )}

      {/* ── PENDING NOTES ── */}
      {pendingNotes.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-brand-orange uppercase tracking-wide mb-1 flex items-center gap-2">
            <AlertTriangle size={14} />{' '}{t('{Notas} pendientes: pago congelado')}
          </h2>
          <p className="text-xs text-brand-muted mb-3">
            {t('Estas {sesiones} tienen asistencia marcada pero les falta {nota} ({NOTE_MIN}+ caracteres). El pago queda congelado hasta el corte del sábado.', { NOTE_MIN })}
          </p>
          <div className="flex flex-col gap-3 stagger-list">
            {pendingNotes.map((s) => (
              <Card key={s.id} className="card-lift border-brand-orange/40 bg-brand-orange/5">
                <CardContent className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <p className="font-medium text-brand-text">{formatDateTime(s.scheduled_at)}</p>
                    <p className="text-sm text-brand-muted">
                      {t('{nombre} · {duration_minutes} min', { nombre: s.patient?.preferred_name || '—', duration_minutes: s.duration_minutes })}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <SessionStatusBadge status={s.status} />
                      {s.late_cancel_charged && <Badge variant="warning">{t('Cobro tardío')}</Badge>}
                      <span className="text-xs text-brand-muted">
                        {t('Notas: {n}/{minimo} chars', { n: s.session_notes ? s.session_notes.trim().length : 0, minimo: NOTE_MIN })}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    leftIcon={<FileText size={14} />}
                    onClick={() => openModal(s, 'notes')}
                  >
                    {t('Completar notas')}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* ── TODAY FINALIZED ── */}
      {todayFinalized.length > 0 && (
        <section>
          <button
            onClick={() => setShowPast((v) => !v)}
            className="flex items-center gap-2 text-sm text-brand-muted hover:text-brand-text transition-colors mb-3"
          >
            {showPast ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {t('Hoy ya registradas ({n})', { n: todayFinalized.length })}
          </button>
          {showPast && (
            <div className="flex flex-col gap-3 stagger-list">
              {todayFinalized.map((s) => (
                <Card key={s.id} className="opacity-70 border border-brand-border">
                  <CardContent className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <p className="font-medium text-brand-text">{formatDateTime(s.scheduled_at)}</p>
                      <p className="text-sm text-brand-muted">
                        {t('{nombre} · {duration_minutes} min', { nombre: s.patient?.preferred_name || '—', duration_minutes: s.duration_minutes })}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <SessionStatusBadge status={s.status} />
                        {notesOk(s) ? (
                          <Badge variant="success">{t('Notas ✓')}</Badge>
                        ) : !['cancelled', 'cancelled_free', 'cancelled_billed'].includes(s.status) ? (
                          <Badge variant="warning">{t('Sin notas')}</Badge>
                        ) : null}
                        {s.late_cancel_charged && <Badge variant="warning">{t('Cobro tardío')}</Badge>}
                      </div>
                    </div>
                    {!['cancelled', 'cancelled_free', 'cancelled_billed'].includes(s.status) && (
                      <Button size="sm" variant="ghost" leftIcon={<FileText size={13} />}
                        onClick={() => openModal(s, 'notes')}>
                        {notesOk(s) ? t('Editar notas') : t('Agregar notas')}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {sessions.length === 0 && pendingNotes.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-brand-muted flex flex-col items-center gap-2">
            <Clock size={32} className="text-brand-muted/50" />
            <p>{t('No tienes {sesiones} pendientes hoy ni notas por completar.')}</p>
          </CardContent>
        </Card>
      )}

      {/* ── TOMORROW PREVIEW ── */}
      {tomorrowSessions.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-brand-muted uppercase tracking-wide mb-3 flex items-center gap-2">
            <CalendarDays size={14} />
            {tn(tomorrowSessions.length, 'Mañana: {n} {sesion}', 'Mañana: {n} {sesiones}')}</h2>
          <div className="flex flex-col gap-2 stagger-list">
            {tomorrowSessions.map((s) => {
              const fee = s.patient?.session_fee || 0
              const isFree = s.patient?.is_free_tier
              return (
                <Card key={s.id} className="border border-brand-border opacity-80">
                  <CardContent className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-brand-text text-sm">{formatDateTime(s.scheduled_at)}</p>
                      <p className="text-xs text-brand-muted">
                        {t('{nombre} · {duration_minutes} min', { nombre: s.patient?.preferred_name || '—', duration_minutes: s.duration_minutes })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isFree ? (
                        <Badge variant="purple">{t('Gratuito')}</Badge>
                      ) : (
                        <Badge variant="teal">{t('Cuota {monto}', { monto: formatMxn(fee) })}</Badge>
                      )}
                      <Badge variant="info">{t('Mañana')}</Badge>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>
      )}

      {/* ── MODAL ── */}
      <Modal open={!!modal} onOpenChange={(o) => { if (!o) closeModal() }}>
        <ModalContent className="max-w-lg">
          <ModalHeader>
            <ModalTitle>{modalTitle()}</ModalTitle>
          </ModalHeader>
          <ModalBody className="flex flex-col gap-4">
            {modal && (
              <>
                <div className="p-3 rounded-xl bg-brand-surface-2 text-sm">
                  <p className="font-medium text-brand-text">{modal.session.patient?.preferred_name || '—'}</p>
                  <p className="text-brand-muted">{t('{fecha} · {duration_minutes} min', { fecha: formatDateTime(modal.session.scheduled_at), duration_minutes: modal.session.duration_minutes })}</p>
                  {step === 'payment' && (
                    <p className="text-xs text-brand-green mt-1 flex items-center gap-1">
                      <Check size={11} />{' '}{t('Asistencia confirmada')}
                    </p>
                  )}
                </div>

                {/* ── STEP 1: session confirmation ── */}
                {step === 'session' && (
                  <>
                    <div>
                      <Textarea
                        label={
                          modal.mode === 'notes'
                            ? t('{Notas}')
                            : modal.mode === 'noshow'
                              ? t('Nota de motivo * (mín. {NOSHOW_NOTE_MIN} caracteres)', { NOSHOW_NOTE_MIN })
                              : t('{Notas} * (mín. {NOTE_MIN} caracteres)', { NOTE_MIN })
                        }
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={modal.mode === 'noshow' ? 3 : 5}
                        placeholder={
                          modal.mode === 'noshow'
                            ? t('Motivo de la inasistencia…')
                            : t('Temas abordados en la {sesion}, avance del {proceso}, observaciones relevantes…')
                        }
                      />
                      {modal.mode !== 'notes' && (
                        <p className={`text-xs mt-1 ${
                          notes.trim().length >= (modal.mode === 'noshow' ? NOSHOW_NOTE_MIN : NOTE_MIN)
                            ? 'text-brand-green'
                            : 'text-brand-muted'
                        }`}>
                          {t('{n} / {minimo} caracteres mínimos', { n: notes.trim().length, minimo: modal.mode === 'noshow' ? NOSHOW_NOTE_MIN : NOTE_MIN })}
                          {notes.trim().length >= (modal.mode === 'noshow' ? NOSHOW_NOTE_MIN : NOTE_MIN) ? ' ✓' : ''}</p>
                      )}
                    </div>

                    {modal.mode === 'noshow' && (
                      <div className="p-3 rounded-xl border border-brand-border">
                        <p className="text-xs text-brand-muted mb-2">
                          {t('Regla: {persona} debe cancelar con mínimo 2 días de anticipación.')}
                        </p>
                        <label className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={lateCancelCharged}
                            onChange={(e) => setLateCancelCharged(e.target.checked)}
                            className="w-4 h-4 rounded border-brand-border accent-brand-teal"
                          />
                          <span className="text-sm text-brand-text">
                            {t('Cobrar el 100% de la {sesion} por cancelación tardía')}
                            {modal.session.patient?.session_fee
                              ? ` (${formatMxn(modal.session.patient.session_fee)})`
                              : ''}
                          </span>
                        </label>
                        {lateCancelCharged && (
                          <p className="text-xs text-brand-muted mt-2">
                            {t('Se marcará la {sesion} para cobro. Coordinación registrará el pago cuando lo reciba.')}
                          </p>
                        )}
                      </div>
                    )}

                    {modal.mode === 'attend' && !modal.session.patient?.is_free_tier && (
                      <p className="text-xs text-brand-muted">
                        {t('El siguiente paso registra el pago. Si ya fue registrado antes, puedes cerrar directamente.')}
                      </p>
                    )}
                  </>
                )}

                {/* ── STEP 2: payment registration ── */}
                {step === 'payment' && (
                  <>
                    {sessionFee > 0 && (
                      <p className="text-sm text-brand-muted">
                        {t('Cuota configurada:')}{' '}<span className="font-medium text-brand-text">{formatMxn(sessionFee)}</span>
                      </p>
                    )}

                    <div className="flex gap-2">
                      {(['cash', 'transfer'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPayMethod(m)}
                          className={`flex-1 py-2 px-3 rounded-xl border text-sm font-medium transition-colors ${
                            payMethod === m
                              ? 'border-brand-teal bg-brand-teal/10 text-brand-teal'
                              : 'border-brand-border text-brand-muted hover:border-brand-teal/50'
                          }`}
                        >
                          {m === 'cash' ? t('Efectivo') : t('Transferencia')}
                        </button>
                      ))}
                    </div>

                    <Input
                      type="number"
                      label={t('Monto (MXN)')}
                      min="0.01"
                      step="0.01"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      placeholder={sessionFee > 0 ? String(sessionFee) : '0.00'}
                    />

                    {feeMismatch && (
                      <div className="p-3 rounded-xl bg-brand-orange/10 border border-brand-orange/30 flex gap-2 text-sm">
                        <AlertTriangle size={14} className="text-brand-orange shrink-0 mt-0.5" />
                        <p className="text-brand-orange">
                          {t('Difiere de la cuota configurada ({monto}). Coordinación lo verá al aprobar.', { monto: formatMxn(sessionFee) })}
                        </p>
                      </div>
                    )}

                    <Textarea
                      label={t('Nota para coordinación (opcional)')}
                      value={payNotes}
                      onChange={(e) => setPayNotes(e.target.value)}
                      rows={2}
                      placeholder={t('Ej. pagó con tarjeta, pendiente comprobante…')}
                    />
                  </>
                )}
              </>
            )}
          </ModalBody>
          <ModalFooter>
            {step === 'session' ? (
              <>
                <Button variant="ghost" onClick={closeModal} disabled={!!loading}>
                  {t('Cancelar')}
                </Button>
                <Button
                  onClick={submitSession}
                  loading={loading === modal?.session.id}
                  leftIcon={
                    modal?.mode === 'attend' ? <Check size={15} /> :
                    modal?.mode === 'noshow' ? <X size={15} /> :
                    <FileText size={15} />
                  }
                  variant={modal?.mode === 'noshow' ? 'danger' : 'default'}
                >
                  {modal?.mode === 'attend'
                    ? (modal.session.patient?.is_free_tier ? t('Confirmar asistencia') : t('Continuar'))
                    : modal?.mode === 'noshow'
                      ? t('Registrar no asistencia')
                      : t('Guardar notas')}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={registerLater} disabled={submittingPay}>
                  {t('Registrar después')}
                </Button>
                <Button
                  onClick={submitPayment}
                  loading={submittingPay}
                  disabled={submittingPay}
                >
                  {t('Registrar pago')}
                </Button>
              </>
            )}
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  )
}
