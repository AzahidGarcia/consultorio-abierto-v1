'use client'

import { SELECT } from '@/lib/labels'
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Download, ChevronLeft, ChevronRight, Upload, Loader2, Heart, AlertCircle, DollarSign } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalBody,
  ModalFooter,
} from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { weekLabel } from '@/lib/utils'
import { siteConfig } from '@/config/site'
import { toCsv } from '@/lib/csv'
import { useT } from '@/lib/idiomas/cliente'
import { marca, type Texto } from '@/lib/idiomas/nucleo'

interface Payment {
  id: string
  amount: number
  payment_method: 'transfer' | 'cash'
  receipt_url: string | null
  receipt_verified: boolean
  verification_notes: string | null
  therapist_share: number
  association_share: number
  week_label: string
  created_at: string
  patient: { id: string; preferred_name?: string; full_name?: string } | null
  therapist: { id: string; preferred_name?: string; full_name?: string } | null
  session: { id: string; scheduled_at: string } | null
}

type Period = 'week' | 'biweekly' | 'month' | 'quarter' | 'semester' | 'year'

const PERIOD_OPTIONS: Array<{ value: Period; label: Texto }> = [
  { value: 'week',     label: marca('Semanal') },
  { value: 'biweekly', label: marca('Quincenal') },
  { value: 'month',    label: marca('Mensual') },
  { value: 'quarter',  label: marca('Trimestral') },
  { value: 'semester', label: marca('Semestral') },
  { value: 'year',     label: marca('Anual') },
]

// Returns "lun. 2 jun. − sáb. 7 jun." for an ISO week label
function weekToRange(label: string, locale: string): string {
  const m = label.match(/^(\d{4})-W(\d{1,2})$/)
  if (!m) return ''
  const year = parseInt(m[1])
  const week = parseInt(m[2])
  const jan4 = new Date(Date.UTC(year, 0, 4))
  const jan4Day = jan4.getUTCDay() || 7
  const mon = new Date(jan4)
  mon.setUTCDate(jan4.getUTCDate() - (jan4Day - 1) + (week - 1) * 7)
  const sat = new Date(mon)
  sat.setUTCDate(mon.getUTCDate() + 5)
  const fmt = (d: Date) =>
    d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
  return `${fmt(mon)} − ${fmt(sat)}`
}

interface Session {
  id: string
  patient_id: string
  scheduled_at: string
}

interface Props {
  initialPayments: Payment[]
  therapists: Array<{ id: string; full_name: string; preferred_name?: string }>
  patients: Array<{ id: string; full_name: string; preferred_name?: string; therapist_id: string }>
  sessions: Session[]
  currentWeek: string
  currentPeriod?: Period
  currentTherapistId?: string
}

export function PaymentsClient({
  initialPayments,
  therapists,
  patients,
  sessions,
  currentWeek,
  currentPeriod = 'week',
  currentTherapistId = '',
}: Props) {
  const { t, locale, formatMxn, formatDateTime } = useT()
  const [payments, setPayments] = React.useState(initialPayments)
  const router = useRouter()
  const [registerOpen, setRegisterOpen] = React.useState(false)
  const [donationOpen, setDonationOpen] = React.useState(false)
  const [uploadTarget, setUploadTarget] = React.useState<Payment | null>(null)
  const [dueSessions, setDueSessions] = React.useState<Array<{ id: string; scheduled_at: string; status: string; patient: { id: string; preferred_name?: string; full_name?: string; session_fee?: number; is_free_tier?: boolean } | null }>>([])

  // §F: fetch sessions with payment_due=true to surface as "pending payment" candidates.
  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/sessions?payment_due=true')
        if (!res.ok || cancelled) return
        const json = await res.json()
        if (!cancelled) setDueSessions(json || [])
      } catch { /* noop */ }
    })()
    return () => { cancelled = true }
  }, [initialPayments])

  const [chargeTarget, setChargeTarget] = React.useState<typeof dueSessions[number] | null>(null)

  // Preserve the last visited week key so changing therapist/period doesn't reset it
  const [lastWeekKey, setLastWeekKey] = React.useState(() =>
    currentPeriod === 'week' ? currentWeek : weekLabel()
  )
  React.useEffect(() => {
    if (currentPeriod === 'week' && currentWeek) setLastWeekKey(currentWeek)
  }, [currentPeriod, currentWeek])

  React.useEffect(() => setPayments(initialPayments), [initialPayments])

  const applyFilters = (period: Period, therapistId: string, week?: string) => {
    const params = new URLSearchParams()
    params.set('period', period)
    if (therapistId) params.set('therapist_id', therapistId)
    if (period === 'week') params.set('week', week ?? lastWeekKey)
    router.push(`/admin/pagos?${params.toString()}`)
  }

  const therapistTotals = React.useMemo(() => {
    const map = new Map<string, { name: string; total: number }>()
    payments.forEach((p) => {
      const id = p.therapist?.id || 'sin'
      const name = p.therapist?.preferred_name || p.therapist?.full_name || t('Sin asignar')
      const cur = map.get(id) || { name, total: 0 }
      cur.total += Number(p.therapist_share || 0)
      map.set(id, cur)
    })
    return Array.from(map.values()).sort((a, b) => b.total - a.total)
  }, [payments])

  const grandTotal = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0)
  const cashTotal = payments.filter((p) => p.payment_method === 'cash').reduce((sum, p) => sum + Number(p.amount || 0), 0)
  const transferTotal = payments.filter((p) => p.payment_method === 'transfer').reduce((sum, p) => sum + Number(p.amount || 0), 0)
  const associationDue = payments.reduce((sum, p) => sum + Number(p.association_share || 0), 0)
  const therapistDue = payments.reduce((sum, p) => sum + Number(p.therapist_share || 0), 0)
  // D1 netting: what the organization must deposit = transfer therapist_shares minus cash owed to the organization
  const transferTherapistShare = payments
    .filter((p) => p.payment_method === 'transfer')
    .reduce((sum, p) => sum + Number(p.therapist_share || 0), 0)
  const cashOrgOwed = payments
    .filter((p) => p.payment_method === 'cash')
    .reduce((sum, p) => sum + Number(p.association_share || 0), 0)
  const therapistNetTransfer = transferTherapistShare - cashOrgOwed
  const associationTotal = associationDue

  const toggleVerified = async (id: string, value: boolean) => {
    try {
      const res = await fetch(`/api/payments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receipt_verified: value }),
      })
      if (!res.ok) { toast.error(t('No se pudo actualizar.')); return }
      setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, receipt_verified: value } : p)))
      toast.success(t('Recibo actualizado.'))
    } catch {
      toast.error(t('Error de red.'))
    }
  }

  // Exporta los pagos visibles a CSV (se abre en Excel/Sheets).
  // Antes usaba la librería xlsx, que tiene vulnerabilidades sin parche.
  // El CSV se arma aquí, en el navegador, con los filtros de la pantalla; pero
  // primero se avisa al servidor para que la exportación quede en la bitácora,
  // igual que las demás. Si el servidor no la registra, no se descarga.
  const exportCsv = async () => {
    try {
      const registro = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'payments',
          filas: payments.length,
          periodo: currentPeriod,
          semana: currentWeek || null,
          terapeuta: currentTherapistId || null,
        }),
      })
      if (!registro.ok) {
        toast.error(t('No se pudo exportar.'))
        return
      }
      const rows = payments.map((p) => ({
        fecha: formatDateTime(p.created_at),
        paciente: p.patient?.preferred_name || p.patient?.full_name || '',
        terapeuta: p.therapist?.preferred_name || p.therapist?.full_name || '',
        monto: p.amount,
        metodo: p.payment_method === 'transfer' ? t('Transferencia') : t('Efectivo'),
        verificado: p.receipt_verified ? t('Sí') : t('No'),
        parte_terapeuta: p.therapist_share,
        parte_organizacion: p.association_share,
        notas: p.verification_notes || '',
      }))
      const csv = toCsv(rows, [
        { key: 'fecha', label: t('Fecha') },
        { key: 'paciente', label: t('{Persona}') },
        { key: 'terapeuta', label: t('{Profesional}') },
        { key: 'monto', label: t('Monto') },
        { key: 'metodo', label: t('Método') },
        { key: 'verificado', label: t('Verificado') },
        { key: 'parte_terapeuta', label: t('Parte de {profesional}') },
        { key: 'parte_organizacion', label: t('Parte organización') },
        { key: 'notas', label: t('Notas') },
      ])
      // Descarga en el navegador con un enlace temporal
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pagos-${currentWeek}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error(e)
      toast.error(t('No se pudo exportar.'))
    }
  }

  const goToWeek = (delta: number) => {
    const m = lastWeekKey.match(/^(\d{4})-W(\d{1,2})$/)
    if (!m) return
    const year = parseInt(m[1], 10)
    const week = parseInt(m[2], 10)
    // Compute the Monday of the target week, then derive the label
    const jan4 = new Date(Date.UTC(year, 0, 4))
    const jan4Day = jan4.getUTCDay() || 7
    const mon = new Date(jan4)
    mon.setUTCDate(jan4.getUTCDate() - (jan4Day - 1) + (week - 1) * 7 + delta * 7)
    applyFilters('week', currentTherapistId, weekLabel(mon))
  }

  const therapistOptions = [
    { value: '', label: t('{allInclusive} ({profesionales})', { allInclusive: t(SELECT.allInclusive) }) },
    ...therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name })),
  ]

  const weekRange = currentPeriod === 'week' ? weekToRange(currentWeek, locale) : ''

  return (
    <div className="flex flex-col gap-4">
      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-brand-surface border border-brand-border rounded-xl">
        <div className="flex flex-col gap-1 min-w-[140px]">
          <label className="text-xs text-brand-muted">{t('Período')}</label>
          <select
            value={currentPeriod}
            onChange={(e) => applyFilters(e.target.value as Period, currentTherapistId)}
            className="h-9 rounded-lg border border-brand-border bg-brand-bg px-3 text-sm text-brand-text focus:outline-none focus:ring-1 focus:ring-brand-teal"
          >
            {PERIOD_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{t(o.label)}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1 min-w-[180px]">
          <label className="text-xs text-brand-muted">{t('{Profesional}')}</label>
          <select
            value={currentTherapistId}
            onChange={(e) => applyFilters(currentPeriod, e.target.value)}
            className="h-9 rounded-lg border border-brand-border bg-brand-bg px-3 text-sm text-brand-text focus:outline-none focus:ring-1 focus:ring-brand-teal"
          >
            {therapistOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        {currentPeriod === 'week' ? (
          <div className="flex items-center gap-2 ml-auto">
            <Button variant="outline" size="icon" onClick={() => goToWeek(-1)} aria-label={t('Semana anterior')}>
              <ChevronLeft size={16} />
            </Button>
            <div className="text-center min-w-[200px]">
              <p className="text-sm font-medium text-brand-text whitespace-nowrap">
                {t('Semana {currentWeek}', { currentWeek })}</p>
              {weekRange && (
                <p className="text-xs text-brand-muted mt-0.5">{weekRange}</p>
              )}
            </div>
            <Button variant="outline" size="icon" onClick={() => goToWeek(1)} aria-label={t('Semana siguiente')}>
              <ChevronRight size={16} />
            </Button>
          </div>
        ) : (
          <p className="text-sm font-medium text-brand-text ml-auto">{currentWeek}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 justify-end">
        <Button variant="outline" leftIcon={<Download size={16} />} onClick={exportCsv}>
          {t('Exportar')}
        </Button>
        <Button variant="subtle" onClick={() => setDonationOpen(true)} leftIcon={<Heart size={16} />}>
          {t('Registrar donación')}
        </Button>
        <Button onClick={() => setRegisterOpen(true)} leftIcon={<Plus size={16} />}>
          {t('Registrar pago')}
        </Button>
      </div>

      {/* §F: sesiones attended sin pago (notas pendientes o paciente pidió pago después) */}
      {dueSessions.length > 0 && (
        <div className="rounded-xl border border-brand-orange/40 bg-brand-orange/5 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-orange flex items-center gap-2">
              <AlertCircle size={14} />
              {t('Pagos pendientes por cobrar ({n})', { n: dueSessions.length })}
            </p>
            <p className="text-xs text-brand-muted">
              {t('{Sesiones} con asistencia registrada pero sin pago aún.')}
            </p>
          </div>
          <ul className="divide-y divide-brand-border/60">
            {dueSessions.map((s) => {
              const name = s.patient?.preferred_name || s.patient?.full_name || '—'
              const fee = s.patient?.session_fee ?? 0
              return (
                <li key={s.id} className="py-2 flex items-center justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-brand-text">{name}</p>
                    <p className="text-xs text-brand-muted">
                      {formatDateTime(s.scheduled_at)} · {s.status === 'attended' ? t('Asistió') : s.status}
                      {fee > 0 && <>{t('· sugerido {monto}', { monto: formatMxn(fee) })}</>}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" leftIcon={<DollarSign size={14} />}
                    onClick={() => setChargeTarget(s)}>
                    {t('Cobrar')}
                  </Button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Weekly distribution summary */}
      {grandTotal > 0 && (
        <div className="rounded-xl border border-brand-border bg-brand-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-3">
            {t('Resumen de distribución — {currentWeek}', { currentWeek })}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-brand-muted">{t('Total recaudado')}</p>
              <p className="font-titulos text-lg font-bold text-brand-text">{formatMxn(grandTotal)}</p>
              <p className="text-xs text-brand-muted mt-0.5">{t('Efectivo: {monto} · Transferencia: {monto2}', { monto: formatMxn(cashTotal), monto2: formatMxn(transferTotal) })}</p>
            </div>
            <div>
              <p className="text-xs text-brand-muted">{t('Organización (total)')}</p>
              <p className="font-titulos text-lg font-bold text-brand-green">{formatMxn(associationDue)}</p>
              <p className="text-xs text-brand-muted mt-0.5">
                {t('Transferencias: {monto}', { monto: formatMxn(payments.filter(p=>p.payment_method==='transfer').reduce((s,p)=>s+Number(p.association_share||0),0)) })}{cashOrgOwed > 0 && <>{t('· Adeudo efectivo: +{monto}', { monto: formatMxn(cashOrgOwed) })}</>}
              </p>
            </div>
            <div>
              <p className="text-xs text-brand-muted">{t('{tituloProfesionales} (parte bruta)')}</p>
              <p className="font-titulos text-lg font-bold text-brand-teal">{formatMxn(therapistDue)}</p>
              <p className="text-xs text-brand-muted mt-0.5">
                {t('Por transferencia: {monto}', { monto: formatMxn(transferTherapistShare) })}{cashOrgOwed > 0 && <>{t('· Adeudo efectivo: −{monto}', { monto: formatMxn(cashOrgOwed) })}</>}
              </p>
            </div>
            <div>
              <p className="text-xs text-brand-muted">{t('Neto a depositar a {profesionales}')}</p>
              <p className={`font-titulos text-lg font-bold ${therapistNetTransfer >= 0 ? 'text-brand-blue' : 'text-brand-orange'}`}>
                {therapistNetTransfer >= 0 ? formatMxn(therapistNetTransfer) : t('−{monto} (arrastra)', { monto: formatMxn(Math.abs(therapistNetTransfer)) })}
              </p>
              <p className="text-xs text-brand-muted mt-0.5">
                {cashOrgOwed > 0 ? t('Transferencias − adeudos efectivo') : t('De las transferencias recibidas')}
              </p>
            </div>
          </div>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('Fecha')}</TableHead>
            <TableHead>{t('{Persona}')}</TableHead>
            <TableHead>{t('{Profesional}')}</TableHead>
            <TableHead>{t('Monto')}</TableHead>
            <TableHead>{t('Método')}</TableHead>
            <TableHead>{t('Recibo')}</TableHead>
            <TableHead>{t('Verificado')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.length === 0 ? (
            <TableEmpty colSpan={7} message={t('Sin pagos en esta semana.')} />
          ) : (
            payments.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{formatDateTime(p.created_at)}</TableCell>
                <TableCell>{p.patient?.preferred_name || p.patient?.full_name || '—'}</TableCell>
                <TableCell>{p.therapist?.preferred_name || p.therapist?.full_name || '—'}</TableCell>
                <TableCell className="font-medium">{formatMxn(p.amount)}</TableCell>
                <TableCell>
                  {p.payment_method === 'transfer' ? (
                    <Badge variant="info">{t('Transferencia')}</Badge>
                  ) : (
                    <Badge variant="muted">{t('Efectivo')}</Badge>
                  )}
                </TableCell>
                <TableCell>
                  {p.payment_method === 'transfer' ? (
                    p.receipt_url ? (
                      <div className="flex items-center gap-2">
                        {/* Bucket privado: la API valida permisos y redirige a una URL firmada */}
                        <a href={`/api/payments/${p.id}/receipt`} target="_blank" rel="noopener noreferrer"
                          className="text-brand-teal hover:underline text-xs">
                          {t('Ver')}
                        </a>
                        <button
                          onClick={() => setUploadTarget(p)}
                          className="text-xs text-brand-muted hover:text-brand-text"
                        >
                          {t('Cambiar')}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setUploadTarget(p)}
                        className="flex items-center gap-1 text-xs text-brand-teal hover:underline"
                      >
                        <Upload size={12} />{' '}{t('Subir')}
                      </button>
                    )
                  ) : (
                    <span className="text-xs text-brand-muted">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={p.receipt_verified}
                      onChange={(e) => toggleVerified(p.id, e.target.checked)}
                      className="accent-brand-teal h-4 w-4"
                    />
                    {p.receipt_verified ? (
                      <Badge variant="success">{t('Sí')}</Badge>
                    ) : (
                      <Badge variant="warning">{t('No')}</Badge>
                    )}
                  </label>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={3} className="text-right text-brand-muted">{t('Total semana')}</TableCell>
            <TableCell colSpan={4} className="font-semibold text-brand-text">{formatMxn(grandTotal)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-brand-border bg-brand-surface p-5">
          <h3 className="font-titulos text-base font-semibold mb-3">{t('Totales por {profesional}')}</h3>
          {therapistTotals.length === 0 ? (
            <p className="text-sm text-brand-muted">{t('Sin movimientos.')}</p>
          ) : (
            <ul className="divide-y divide-brand-border">
              {therapistTotals.map((item) => (
                <li key={item.name} className="py-2 flex items-center justify-between">
                  <span className="text-sm">{item.name}</span>
                  <span className="text-sm font-medium">{formatMxn(item.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-xl border border-brand-border bg-brand-surface p-5">
          <h3 className="font-titulos text-base font-semibold mb-3">{t('Total {nombre}', { nombre: siteConfig.name })}</h3>
          <p className="font-titulos text-3xl font-bold text-brand-green">{formatMxn(associationTotal)}</p>
          <p className="mt-1 text-xs text-brand-muted">{t('Parte que sostiene el proyecto esta semana.')}</p>
        </div>
      </div>

      <RegisterPaymentModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        therapists={therapists}
        patients={patients}
        sessions={sessions}
        onCreated={() => router.refresh()}
      />

      <ReceiptUploadModal
        payment={uploadTarget}
        onClose={() => setUploadTarget(null)}
        onUploaded={(paymentId, url) => {
          setPayments((prev) => prev.map((p) => p.id === paymentId ? { ...p, receipt_url: url } : p))
          setUploadTarget(null)
        }}
      />

      <DonationModal
        open={donationOpen}
        onClose={() => setDonationOpen(false)}
        onCreated={() => router.refresh()}
      />

      <ChargeDueSessionModal
        session={chargeTarget}
        therapists={therapists}
        onClose={() => setChargeTarget(null)}
        onCharged={(id) => {
          setDueSessions((prev) => prev.filter((s) => s.id !== id))
          setChargeTarget(null)
          router.refresh()
        }}
      />
    </div>
  )
}

function ReceiptUploadModal({
  payment,
  onClose,
  onUploaded,
}: {
  payment: Payment | null
  onClose: () => void
  onUploaded: (paymentId: string, url: string) => void
}) {
  const { t, formatMxn } = useT()
  const [file, setFile] = React.useState<File | null>(null)
  const [uploading, setUploading] = React.useState(false)

  React.useEffect(() => {
    if (payment) setFile(null)
  }, [payment])

  const handleUpload = async () => {
    if (!payment || !file) { toast.error(t('Selecciona un archivo.')); return }
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`/api/payments/${payment.id}/receipt`, { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) { toast.error(json?.error || t('No se pudo subir.')); return }
      toast.success(t('Comprobante subido.'))
      onUploaded(payment.id, json.receipt_url)
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <Modal open={!!payment} onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{t('Subir comprobante de pago')}</ModalTitle>
          <ModalDescription>{t('PDF, imagen JPG/PNG. Máx. 10 MB.')}</ModalDescription>
        </ModalHeader>
        <ModalBody className="flex flex-col gap-4">
          {payment && (
            <p className="text-sm text-brand-muted">
              {t('Pago de {monto} · {nombre}', { monto: formatMxn(payment.amount), nombre: payment.patient?.preferred_name || payment.patient?.full_name || '—' })}</p>
          )}
          <div>
            <label className="text-sm font-medium text-brand-text block mb-1.5">{t('Archivo *')}</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-brand-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:bg-brand-teal/10 file:text-brand-teal hover:file:bg-brand-teal/20 cursor-pointer"
            />
            {file && (
              <p className="text-xs text-brand-muted mt-1">{t('{nombre} · {kb} KB', { nombre: file.name, kb: (file.size / 1024).toFixed(0) })}</p>
            )}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={uploading}>{t('Cancelar')}</Button>
          <Button
            onClick={handleUpload}
            disabled={uploading || !file}
            leftIcon={uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
          >
            {uploading ? t('Subiendo…') : t('Subir comprobante')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

function RegisterPaymentModal({
  open,
  onClose,
  therapists,
  patients,
  sessions,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  therapists: Array<{ id: string; full_name: string; preferred_name?: string }>
  patients: Array<{ id: string; full_name: string; preferred_name?: string; therapist_id: string }>
  sessions: Session[]
  onCreated: () => void
}) {
  const { t, locale } = useT()
  const [loading, setLoading] = React.useState(false)
  const [receiptFile, setReceiptFile] = React.useState<File | null>(null)
  const [patientSearch, setPatientSearch] = React.useState('')
  const [form, setForm] = React.useState({
    patient_id: '',
    amount: '',
    payment_method: 'transfer' as 'transfer' | 'cash',
    verification_notes: '',
    session_id: '',
  })

  React.useEffect(() => {
    if (open) {
      setForm({ patient_id: '', amount: '', payment_method: 'transfer', verification_notes: '', session_id: '' })
      setReceiptFile(null)
      setPatientSearch('')
    }
  }, [open])

  // Reset session_id when patient changes
  React.useEffect(() => {
    setForm((s) => ({ ...s, session_id: '' }))
  }, [form.patient_id])

  const therapistName = (id: string) =>
    therapists.find((item) => item.id === id)?.preferred_name ||
    therapists.find((item) => item.id === id)?.full_name || '—'

  const patientSessions = React.useMemo(
    () => sessions.filter((s) => s.patient_id === form.patient_id),
    [sessions, form.patient_id],
  )

  const sessionOptions = patientSessions.map((s) => ({
    value: s.id,
    label: new Date(s.scheduled_at).toLocaleString(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Mexico_City',
    }),
  }))

  const submit = async () => {
    if (!form.patient_id || !form.amount) { toast.error(t('Faltan datos.')); return }
    if (!form.session_id) {
      toast.error(t('Selecciona la {sesion} relacionada con este pago.'))
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: form.patient_id,
          amount: Number(form.amount),
          payment_method: form.payment_method,
          verification_notes: form.verification_notes || null,
          session_id: form.session_id || null,
        }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo registrar.'))
        return
      }
      const created = await res.json()

      // Upload receipt if provided
      if (receiptFile && created?.id) {
        const fd = new FormData()
        fd.append('file', receiptFile)
        const rRes = await fetch(`/api/payments/${created.id}/receipt`, { method: 'POST', body: fd })
        if (!rRes.ok) {
          toast.success(t('Pago registrado. El comprobante no se pudo subir, sube desde la tabla.'))
        } else {
          toast.success(t('Pago y comprobante registrados.'))
        }
      } else {
        toast.success(t('Pago registrado.'))
      }

      onClose()
      onCreated()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{t('Registrar pago manual')}</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-3">
            {/* Patient picker with search — avoids unscrollable 100+ item dropdown on mobile */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-brand-text">{t('{Persona}')}</label>
              <Input
                placeholder={t('Buscar {persona}…')}
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
              />
              <div className="max-h-40 overflow-y-auto overscroll-contain rounded-lg border border-brand-border bg-brand-surface"
                style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}>
                {patients
                  .filter((p) => {
                    if (!patientSearch.trim()) return true
                    const q = patientSearch.toLowerCase()
                    return (p.preferred_name || '').toLowerCase().includes(q) ||
                      p.full_name.toLowerCase().includes(q)
                  })
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => { setForm((s) => ({ ...s, patient_id: p.id })); setPatientSearch(p.preferred_name || p.full_name) }}
                      className={`w-full text-left px-3 py-2 text-sm transition-colors hover:bg-brand-surface-2 ${
                        form.patient_id === p.id ? 'bg-brand-teal/10 text-brand-teal font-medium' : 'text-brand-text'
                      }`}
                    >
                      {p.preferred_name || p.full_name}
                      <span className="ml-1 text-xs text-brand-muted">· {therapistName(p.therapist_id)}</span>
                    </button>
                  ))}
              </div>
              {form.patient_id && (
                <p className="text-xs text-brand-teal">
                  {t('Seleccionadx: {nombre}', { nombre: patients.find((p) => p.id === form.patient_id)?.preferred_name || patients.find((p) => p.id === form.patient_id)?.full_name || '' })}</p>
              )}
            </div>
            <Input
              label={t('Monto (MXN)')}
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm((s) => ({ ...s, amount: e.target.value }))}
            />
            <SelectField
              label={t('Método')}
              value={form.payment_method}
              onValueChange={(v) => setForm((s) => ({ ...s, payment_method: v as 'transfer' | 'cash' }))}
              options={[
                { value: 'transfer', label: t('Transferencia') },
                { value: 'cash', label: t('Efectivo') },
              ]}
            />
            {form.patient_id && patientSessions.length === 0 ? (
              <p className="text-xs text-brand-red border border-brand-red/30 bg-brand-red/5 rounded-lg px-3 py-2">
                {t('Sin {sesiones} programadas para este registro.')}
              </p>
            ) : (
              <SelectField
                label={t('{Sesion} relacionada *')}
                placeholder={t('Selecciona una {sesion}…')}
                value={form.session_id}
                onValueChange={(v) => setForm((s) => ({ ...s, session_id: v }))}
                options={sessionOptions}
              />
            )}
            {form.payment_method === 'transfer' && (
              <div>
                <label className="text-sm font-medium text-brand-text block mb-1.5">
                  {t('Comprobante de transferencia (opcional)')}
                </label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-sm text-brand-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:bg-brand-teal/10 file:text-brand-teal hover:file:bg-brand-teal/20 cursor-pointer"
                />
                {receiptFile && (
                  <p className="text-xs text-brand-muted mt-1">{t('{nombre} · {kb} KB', { nombre: receiptFile.name, kb: (receiptFile.size / 1024).toFixed(0) })}</p>
                )}
              </div>
            )}
            <Input
              label={t('Notas')}
              value={form.verification_notes}
              onChange={(e) => setForm((s) => ({ ...s, verification_notes: e.target.value }))}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>{t('Cancelar')}</Button>
          <Button onClick={submit} loading={loading}>{t('Registrar')}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

// ─── Donation Modal ───────────────────────────────────────────────────────────

function DonationModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: () => void
}) {
  const { t } = useT()
  const [loading, setLoading] = React.useState(false)
  const [form, setForm] = React.useState({
    donor_name: '',
    amount: '',
    payment_method: 'transfer' as 'transfer' | 'cash',
    reason: '',
    notes: '',
  })

  React.useEffect(() => {
    if (open) setForm({ donor_name: '', amount: '', payment_method: 'transfer', reason: '', notes: '' })
  }, [open])

  const set = (k: string, v: string) => setForm((s) => ({ ...s, [k]: v }))

  const submit = async () => {
    if (!form.donor_name || !form.amount) { toast.error(t('Donante y monto son obligatorios.')); return }
    setLoading(true)
    try {
      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donor_name: form.donor_name,
          amount: Number(form.amount),
          payment_method: form.payment_method,
          reason: form.reason || undefined,
          notes: form.notes || undefined,
        }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo registrar la donación.'))
        return
      }
      toast.success(t('Donación registrada. El 100% va para {nombre}.', { nombre: siteConfig.name }))
      onClose()
      onCreated()
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{t('Registrar donación')}</ModalTitle>
          <ModalDescription>{t('El 100% del monto va para {nombre}.', { nombre: siteConfig.name })}</ModalDescription>
        </ModalHeader>
        <ModalBody>
          <div className="flex flex-col gap-3">
            <Input
              label={t('Donante *')}
              value={form.donor_name}
              onChange={(e) => set('donor_name', e.target.value)}
              placeholder={t('Nombre del donante o \'Anónimo\'')}
            />
            <Input
              label={t('Monto (MXN) *')}
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => set('amount', e.target.value)}
            />
            <SelectField
              label={t('Método')}
              value={form.payment_method}
              onValueChange={(v) => set('payment_method', v)}
              options={[
                { value: 'transfer', label: t('Transferencia') },
                { value: 'cash', label: t('Efectivo') },
              ]}
            />
            <Input
              label={t('Motivo de la donación')}
              value={form.reason}
              onChange={(e) => set('reason', e.target.value)}
              placeholder={t('Ej. Apoyo comunitario, evento, campaña…')}
            />
            <Input
              label={t('Notas internas')}
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>{t('Cancelar')}</Button>
          <Button onClick={submit} loading={loading} leftIcon={<Heart size={14} />}>
            {t('Registrar donación')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

interface DueSession {
  id: string
  scheduled_at: string
  status: string
  patient: { id: string; preferred_name?: string; full_name?: string; session_fee?: number; is_free_tier?: boolean } | null
}

function ChargeDueSessionModal({
  session,
  therapists,
  onClose,
  onCharged,
}: {
  session: DueSession | null
  therapists: Array<{ id: string; full_name: string; preferred_name?: string }>
  onClose: () => void
  onCharged: (sessionId: string) => void
}) {
  const { t, formatMxn, formatDateTime } = useT()
  const [loading, setLoading] = React.useState(false)
  const [receiptFile, setReceiptFile] = React.useState<File | null>(null)
  const [form, setForm] = React.useState({
    amount: '',
    payment_method: 'transfer' as 'transfer' | 'cash',
    therapist_id: '',
    verification_notes: '',
  })

  React.useEffect(() => {
    if (session) {
      const fee = session.patient?.session_fee ?? 0
      setForm({ amount: fee > 0 ? String(fee) : '', payment_method: 'transfer', therapist_id: '', verification_notes: '' })
      setReceiptFile(null)
    }
  }, [session])

  const set = (k: keyof typeof form, v: string) => setForm((s) => ({ ...s, [k]: v }))

  const submit = async () => {
    if (!session) return
    if (!form.amount || Number(form.amount) <= 0) { toast.error(t('Monto obligatorio.')); return }
    if (!form.therapist_id) { toast.error(t('Selecciona {profesional}.')); return }
    setLoading(true)
    try {
      // Step 1: create payment tied to the session.
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: session.id,
          patient_id: session.patient?.id,
          therapist_id: form.therapist_id,
          amount: Number(form.amount),
          payment_method: form.payment_method,
          verification_notes: form.verification_notes || undefined,
        }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        toast.error(j?.error || t('No se pudo registrar el pago.'))
        return
      }
      const { payment } = await res.json()

      // Step 2: upload receipt if transfer + file selected.
      if (form.payment_method === 'transfer' && receiptFile && payment?.id) {
        const fd = new FormData()
        fd.append('file', receiptFile)
        const upRes = await fetch(`/api/payments/${payment.id}/receipt`, { method: 'POST', body: fd })
        if (!upRes.ok) {
          toast.error(t('Pago creado, pero no se pudo subir el comprobante.'))
        }
      }

      // Step 3: clear payment_due on the session.
      await fetch(`/api/sessions/${session.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payment_due: false }),
      }).catch(() => {/* best-effort */})

      toast.success(t('Pago registrado.'))
      onCharged(session.id)
    } catch {
      toast.error(t('Error de red.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={!!session} onOpenChange={(o) => !o && onClose()}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{t('Cobrar {sesion} pendiente')}</ModalTitle>
          <ModalDescription>
            {t('La {sesion} quedó marcada como atendida pero el pago no se generó automáticamente.')}
          </ModalDescription>
        </ModalHeader>
        <ModalBody className="flex flex-col gap-3">
          {session && (
            <div className="rounded-lg bg-brand-surface border border-brand-border p-3 text-sm">
              <p className="font-medium text-brand-text">
                {session.patient?.preferred_name || session.patient?.full_name || '—'}
              </p>
              <p className="text-xs text-brand-muted">
                {t('{fecha} · estatus: {status}', { fecha: formatDateTime(session.scheduled_at), status: session.status })}</p>
              {session.patient?.session_fee != null && session.patient.session_fee > 0 && (
                <p className="text-xs text-brand-muted mt-1">
                  {t('Cuota de {persona}: {monto}', { monto: formatMxn(session.patient.session_fee) })}</p>
              )}
            </div>
          )}
          <Input
            label={t('Monto (MXN) *')}
            type="number"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={(e) => set('amount', e.target.value)}
          />
          <SelectField
            label={t('Método')}
            value={form.payment_method}
            onValueChange={(v) => set('payment_method', v)}
            options={[
              { value: 'transfer', label: t('Transferencia') },
              { value: 'cash', label: t('Efectivo') },
            ]}
          />
          <SelectField
            label={t('{Profesional} *')}
            value={form.therapist_id}
            onValueChange={(v) => set('therapist_id', v)}
            options={therapists.map((item) => ({ value: item.id, label: item.preferred_name || item.full_name }))}
            placeholder={t('Selecciona…')}
          />
          {form.payment_method === 'transfer' && (
            <div>
              <label className="text-sm font-medium text-brand-text block mb-1.5">{t('Comprobante (opcional)')}</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-brand-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:bg-brand-teal/10 file:text-brand-teal hover:file:bg-brand-teal/20 cursor-pointer"
              />
              {receiptFile && (
                <p className="text-xs text-brand-muted mt-1">{t('{nombre} · {kb} KB', { nombre: receiptFile.name, kb: (receiptFile.size / 1024).toFixed(0) })}</p>
              )}
            </div>
          )}
          <Input
            label={t('Notas de verificación')}
            value={form.verification_notes}
            onChange={(e) => set('verification_notes', e.target.value)}
            placeholder={t('Opcional')}
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={onClose} disabled={loading}>{t('Cancelar')}</Button>
          <Button onClick={submit} loading={loading} leftIcon={<DollarSign size={14} />}>
            {t('Registrar cobro')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
