-- ============================================================
-- Migration 008: Missing performance indexes
-- Identified via supabase-postgres-best-practices analysis.
-- ============================================================

BEGIN;

-- sessions: patient_id lookup (e.g. GET /patients/[id] history)
CREATE INDEX IF NOT EXISTS sessions_patient_id_idx
  ON sessions(patient_id);

-- sessions: composite for therapist schedule queries
CREATE INDEX IF NOT EXISTS sessions_therapist_scheduled_idx
  ON sessions(therapist_id, scheduled_at DESC);

-- payments: patient_id lookup (e.g. GET /patients/[id] payment history)
CREATE INDEX IF NOT EXISTS payments_patient_id_idx
  ON payments(patient_id);

-- payments: composite for patient timeline queries
CREATE INDEX IF NOT EXISTS payments_patient_created_idx
  ON payments(patient_id, created_at DESC);

-- payments: receipt verification queue filter
CREATE INDEX IF NOT EXISTS payments_receipt_verified_idx
  ON payments(receipt_verified)
  WHERE receipt_verified = false;

-- pending_approvals: requester lookup (therapist dashboard badge)
CREATE INDEX IF NOT EXISTS pending_approvals_requested_by_idx
  ON pending_approvals(requested_by_user_id);

COMMIT;
