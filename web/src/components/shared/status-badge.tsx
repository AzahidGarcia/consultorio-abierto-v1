'use client'

import { Badge } from '@/components/ui/badge'
import {
  PATIENT_STATUS_LABEL,
  SESSION_STATUS_LABEL,
  APPROVAL_STATUS_LABEL,
  APPROVAL_TYPE_LABEL,
} from '@/lib/labels'
import type {
  PatientStatus,
  SessionStatus,
  ApprovalStatus,
  ApprovalType,
} from '@/types/database'
import { useT } from '@/lib/idiomas/cliente'

export function SessionStatusBadge({ status }: { status: SessionStatus | string }) {
  const { t } = useT()
  switch (status) {
    case 'scheduled':
      return <Badge variant="info">{t(SESSION_STATUS_LABEL.scheduled)}</Badge>
    case 'confirmed':
      return <Badge variant="teal">{t(SESSION_STATUS_LABEL.confirmed)}</Badge>
    case 'attended':
      return <Badge variant="success">{t(SESSION_STATUS_LABEL.attended)}</Badge>
    case 'no_show':
      return <Badge variant="danger">{t(SESSION_STATUS_LABEL.no_show)}</Badge>
    case 'cancelled':
    case 'cancelled_free':
      return <Badge variant="muted">{t(SESSION_STATUS_LABEL.cancelled)}</Badge>
    case 'cancelled_billed':
      return <Badge variant="danger">{t(SESSION_STATUS_LABEL.cancelled_billed)}</Badge>
    case 'rescheduled':
      return <Badge variant="warning">{t(SESSION_STATUS_LABEL.rescheduled)}</Badge>
    default:
      return <Badge>{status}</Badge>
  }
}

export function PatientStatusBadge({ status }: { status: PatientStatus | string }) {
  const { t } = useT()
  switch (status) {
    case 'active':
      return <Badge variant="success" dot>{t(PATIENT_STATUS_LABEL.active)}</Badge>
    case 'paused':
      return <Badge variant="warning" dot>{t(PATIENT_STATUS_LABEL.paused)}</Badge>
    case 'discharged':
      return <Badge variant="info" dot>{t(PATIENT_STATUS_LABEL.discharged)}</Badge>
    case 'archived':
      return <Badge variant="muted" dot>{t(PATIENT_STATUS_LABEL.archived)}</Badge>
    default:
      return <Badge>{status}</Badge>
  }
}

export function ApprovalStatusBadge({
  status,
}: {
  status: ApprovalStatus | string
}) {
  const { t } = useT()
  switch (status) {
    case 'pending':
      return <Badge variant="warning" dot>{t(APPROVAL_STATUS_LABEL.pending)}</Badge>
    case 'approved':
      return <Badge variant="success" dot>{t(APPROVAL_STATUS_LABEL.approved)}</Badge>
    case 'rejected':
      return <Badge variant="danger" dot>{t(APPROVAL_STATUS_LABEL.rejected)}</Badge>
    case 'cancelled':
      return <Badge variant="muted">{t(APPROVAL_STATUS_LABEL.cancelled)}</Badge>
    default:
      return <Badge>{status}</Badge>
  }
}

const APPROVAL_TYPE_VARIANT: Record<
  ApprovalType,
  'orange' | 'danger' | 'warning' | 'info' | 'muted' | 'teal' | 'purple'
> = {
  reschedule_once: 'orange',
  reschedule_permanent: 'orange',
  patient_discharge: 'danger',
  fee_change: 'warning',
  cancellation: 'muted',
  new_patient: 'teal',
  room_reservation: 'purple',
  patient_edit: 'info',
  private_session_request: 'teal',
}

export function ApprovalTypeBadge({ type }: { type: ApprovalType | string }) {
  const { t } = useT()
  const variant =
    (APPROVAL_TYPE_VARIANT as Record<string, 'orange' | 'danger' | 'warning' | 'info' | 'muted'>)[type] ||
    'info'
  return (
    <Badge variant={variant}>
      {type in APPROVAL_TYPE_LABEL ? t(APPROVAL_TYPE_LABEL[type as keyof typeof APPROVAL_TYPE_LABEL]) : type}
    </Badge>
  )
}
