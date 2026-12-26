'use client'

import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useT } from '@/lib/idiomas/cliente'
import type { Idiomas } from '@/lib/idiomas/catalogos'

export interface PatientBase {
  id: string
  preferred_name?: string | null
  full_name?: string | null
  phone?: string | null
}

export interface PatientWithFee extends PatientBase {
  session_fee?: number | null
}

export interface PaymentReminder {
  id: string
  scheduled_at: string
  status: string
  patient: PatientWithFee | null
}

export interface SessionReminder {
  id: string
  scheduled_at: string
  status: string
  patient: PatientBase | null
}

interface RemindersClientProps {
  paymentReminders: PaymentReminder[]
  sessionReminders: SessionReminder[]
}

function patientName(p: PatientBase | null): string {
  if (!p) return '—'
  return p.preferred_name || p.full_name || '—'
}

function sessionDayBadge(scheduledAt: string, t: Idiomas['t']): React.ReactNode {
  const sessionDate = new Date(scheduledAt)
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()

  if (isSameDay(sessionDate, today)) {
    return (
      <Badge variant="warning" dot>
        {t('Hoy')}
      </Badge>
    )
  }
  if (isSameDay(sessionDate, tomorrow)) {
    return (
      <Badge variant="info" dot>
        {t('Mañana')}
      </Badge>
    )
  }
  return null
}

export function RemindersClient({
  paymentReminders,
  sessionReminders,
}: RemindersClientProps) {
  const { t, locale, formatDateTime } = useT()
  // Filter: only patients with phone for payment reminders
  const paymentRows = paymentReminders.filter(
    (s) => s.patient && s.patient.phone,
  )

  // Filter: only patients with phone for session reminders
  const sessionRows = sessionReminders.filter(
    (s) => s.patient && s.patient.phone,
  )

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 stagger-list">
      {/* Payment reminders */}
      <Card className="card-lift border border-brand-border">
        <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
          <CardTitle className="text-base font-semibold">
            {t('Recordatorios de pago esta semana')}
          </CardTitle>
          <Badge variant={paymentRows.length > 0 ? 'warning' : 'muted'}>
            {paymentRows.length}{' '}
            {paymentRows.length === 1 ? t('{persona}') : t('{personas}')}
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('{Persona}')}</TableHead>
                <TableHead>{t('Teléfono')}</TableHead>
                <TableHead>{t('Fecha de {sesion}')}</TableHead>
                <TableHead>{t('Cuota')}</TableHead>
                <TableHead>{t('Estado')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paymentRows.length === 0 ? (
                <TableEmpty
                  colSpan={5}
                  message={t('Sin recordatorios de pago esta semana.')}
                />
              ) : (
                paymentRows.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell className="font-medium">
                      {patientName(session.patient)}
                    </TableCell>
                    <TableCell className="text-brand-muted">
                      {session.patient?.phone ?? '—'}
                    </TableCell>
                    <TableCell className="text-brand-muted">
                      {formatDateTime(session.scheduled_at)}
                    </TableCell>
                    <TableCell>
                      {session.patient?.session_fee != null
                        ? `$${session.patient.session_fee.toLocaleString(locale)}`
                        : '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="warning" dot>
                        {t('Pendiente')}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Session reminders */}
      <Card className="card-lift border border-brand-border">
        <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
          <CardTitle className="text-base font-semibold">
            {t('Recordatorios de {sesion} (próximas 48h)')}
          </CardTitle>
          <Badge variant={sessionRows.length > 0 ? 'info' : 'muted'}>
            {sessionRows.length}{' '}
            {sessionRows.length === 1 ? t('{sesion}') : t('{sesiones}')}
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('{Persona}')}</TableHead>
                <TableHead>{t('Teléfono')}</TableHead>
                <TableHead>{t('Fecha y hora')}</TableHead>
                <TableHead>{t('Día')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessionRows.length === 0 ? (
                <TableEmpty
                  colSpan={4}
                  message={t('Sin {sesiones} en las próximas 48h.')}
                />
              ) : (
                sessionRows.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell className="font-medium">
                      {patientName(session.patient)}
                    </TableCell>
                    <TableCell className="text-brand-muted">
                      {session.patient?.phone ?? '—'}
                    </TableCell>
                    <TableCell className="text-brand-muted">
                      {formatDateTime(session.scheduled_at)}
                    </TableCell>
                    <TableCell>
                      {sessionDayBadge(session.scheduled_at, t)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
