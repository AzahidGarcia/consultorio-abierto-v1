export type UserRole = 'superadmin' | 'admin' | 'readonly' | 'calendar'
export type TherapistStatus = 'active' | 'inactive'
export type PatientStatus = 'active' | 'paused' | 'discharged' | 'archived'
export type SessionFrequency = 'weekly' | 'biweekly' | 'twice_weekly' | 'monthly' | 'custom'
export type SessionStatus =
  | 'scheduled'
  | 'confirmed'
  | 'attended'
  | 'no_show'
  | 'cancelled'
  | 'cancelled_free'
  | 'cancelled_billed'
  | 'rescheduled'
export type PaymentMethod = 'transfer' | 'cash'
export type ApprovalType =
  | 'reschedule_once'
  | 'reschedule_permanent'
  | 'patient_discharge'
  | 'fee_change'
  | 'cancellation'
  | 'new_patient'
  | 'room_reservation'
  | 'patient_edit'
  | 'private_session_request'
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'approve'
  | 'reject'
  | 'cancel'
  | 'role_change'
  | 'login'
  | 'login_failed'
  | 'export'

export interface Profile {
  user_id: string
  full_name: string
  role: UserRole
  therapist_id: string | null
  patient_id: string | null
  is_active: boolean
  last_seen_at: string | null
  created_at: string
  username?: string
  email?: string
  phone?: string | null
  /** true = debe cambiar su contraseña antes de usar el sistema */
  must_change_password?: boolean
  /** Idioma que eligió (es-MX, en, ja...). null = usa el idioma general. Migración 052. */
  idioma?: string | null
}

export interface Therapist {
  id: string
  full_name: string
  preferred_name: string | null
  cedula: string | null
  photo_url: string | null
  specialties: string[]
  bio_short: string | null
  schedule_days: string[]
  schedule_times: Record<string, string[]>
  calendar_id: string | null
  whatsapp: string | null
  email: string | null
  status: TherapistStatus
  is_public: boolean
  user_id: string | null
  created_at: string
  short_code: number | null
  display_id: string | null
}

/**
 * Columnas públicas de un/a terapeuta (vista `public_therapists`, migración 045).
 * Es lo único que se envía a páginas públicas: nunca email, whatsapp, user_id
 * ni calendar_id.
 */
export type PublicTherapist = Pick<
  Therapist,
  'id' | 'full_name' | 'preferred_name' | 'cedula' | 'photo_url' | 'specialties' | 'bio_short' | 'schedule_days'
>

export interface Patient {
  id: string
  full_name: string
  preferred_name: string
  age_range: string | null
  phone: string
  email: string | null
  emergency_contact_name: string
  emergency_contact_phone: string
  reason_for_consultation: string | null
  therapist_id: string
  session_fee: number
  is_free_tier: boolean
  status: PatientStatus
  onboarding_completed: boolean
  ine_url: string | null
  agreement_url: string | null
  intake_source: string
  coordinator_notes: string | null
  therapist_notes: string | null
  session_frequency: SessionFrequency | null
  frequency_notes: string | null
  referred_by: string | null
  is_internal_referral: boolean
  created_at: string
  discharged_at: string | null
  archived_at: string | null
  short_code: number | null
  display_id: string | null
}

export interface Session {
  id: string
  patient_id: string
  therapist_id: string
  scheduled_at: string
  duration_minutes: number
  status: SessionStatus
  is_recurrence_exception: boolean
  original_scheduled_at: string | null
  calendar_event_id: string | null
  session_notes: string | null
  created_at: string
  cancelled_at: string | null
  cancelled_reason: string | null
  late_cancel_charged: boolean
  payment_due: boolean
}

export interface Payment {
  id: string
  session_id: string
  patient_id: string
  therapist_id: string
  amount: number
  payment_method: PaymentMethod
  receipt_url: string | null
  receipt_verified: boolean
  verification_notes: string | null
  therapist_share: number
  association_share: number
  week_label: string
  is_disputed: boolean
  dispute_notes: string | null
  created_at: string
  verified_at: string | null
}

export interface PendingApproval {
  id: string
  type: ApprovalType
  status: ApprovalStatus
  requested_by_user_id: string | null
  requested_by_role: string
  patient_id: string | null
  session_id: string | null
  payload_before: Record<string, unknown> | null
  payload_requested: Record<string, unknown>
  requester_notes: string | null
  reviewer_notes: string | null
  reviewed_by_user_id: string | null
  created_at: string
  reviewed_at: string | null
  expires_at: string
}

export interface AuditLog {
  id: string
  table_name: string
  record_id: string
  action: AuditAction
  changed_by_user_id: string | null
  changed_by_role: string | null
  payload_before: Record<string, unknown> | null
  payload_after: Record<string, unknown> | null
  ip_address: string | null
  user_agent: string | null
  created_at: string
}

export interface Room {
  id: string
  name: string
  type: 'consultorio' | 'sala_juntas' | 'otros'
  is_active: boolean
  created_at: string
}

export interface RoomReservation {
  id: string
  room_id: string
  reserved_by: string | null
  starts_at: string
  ends_at: string
  purpose: string
  status: string
  approval_id: string | null
  created_at: string
}

export interface CalendarEvent {
  id: string
  title: string
  description: string | null
  starts_at: string
  ends_at: string | null
  is_public: boolean
  created_by: string | null
  created_at: string
}

export interface IntakeSubmission {
  id: string
  full_name: string
  preferred_name: string
  age_range: string | null
  phone: string
  email: string | null
  emergency_contact_name: string
  emergency_contact_phone: string
  reason_for_consultation: string | null
  preferred_therapist_id: string | null
  preferred_days: string[]
  additional_info: string | null
  status: 'pending' | 'approved' | 'rejected'
  submitted_by: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  reviewer_notes: string | null
  patient_id: string | null
  created_at: string
}

export interface ContactMessage {
  id: string
  name: string
  email: string
  phone: string | null
  message: string
  ip_address: string | null
  created_at: string
}
