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

export function SessionStatusBadge({ status }: { status: SessionStatus | string }) {
  switch (status) {
    case 'scheduled':
      return <Badge variant="info">{SESSION_STATUS_LABEL.scheduled}</Badge>
    case 'confirmed':
      return <Badge variant="teal">{SESSION_STATUS_LABEL.confirmed}</Badge>
    case 'attended':
      return <Badge variant="success">{SESSION_STATUS_LABEL.attended}</Badge>
    case 'no_show':
      return <Badge variant="danger">{SESSION_STATUS_LABEL.no_show}</Badge>
    case 'cancelled':
    case 'cancelled_free':
      return <Badge variant="muted">{SESSION_STATUS_LABEL.cancelled}</Badge>
    case 'cancelled_billed':
      return <Badge variant="danger">{SESSION_STATUS_LABEL.cancelled_billed}</Badge>
    case 'rescheduled':
      return <Badge variant="warning">{SESSION_STATUS_LABEL.rescheduled}</Badge>
    default:
      return <Badge>{status}</Badge>
  }
}

export function PatientStatusBadge({ status }: { status: PatientStatus | string }) {
  switch (status) {
    case 'active':
      return <Badge variant="success" dot>{PATIENT_STATUS_LABEL.active}</Badge>
    case 'paused':
      return <Badge variant="warning" dot>{PATIENT_STATUS_LABEL.paused}</Badge>
    case 'discharged':
      return <Badge variant="info" dot>{PATIENT_STATUS_LABEL.discharged}</Badge>
    case 'archived':
      return <Badge variant="muted" dot>{PATIENT_STATUS_LABEL.archived}</Badge>
    default:
      return <Badge>{status}</Badge>
  }
}

export function ApprovalStatusBadge({
  status,
}: {
  status: ApprovalStatus | string
}) {
  switch (status) {
    case 'pending':
      return <Badge variant="warning" dot>{APPROVAL_STATUS_LABEL.pending}</Badge>
    case 'approved':
      return <Badge variant="success" dot>{APPROVAL_STATUS_LABEL.approved}</Badge>
    case 'rejected':
      return <Badge variant="danger" dot>{APPROVAL_STATUS_LABEL.rejected}</Badge>
    case 'cancelled':
      return <Badge variant="muted">{APPROVAL_STATUS_LABEL.cancelled}</Badge>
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
  const variant =
    (APPROVAL_TYPE_VARIANT as Record<string, 'orange' | 'danger' | 'warning' | 'info' | 'muted'>)[type] ||
    'info'
  return (
    <Badge variant={variant}>
      {(APPROVAL_TYPE_LABEL as Record<string, string>)[type] || type}
    </Badge>
  )
}
