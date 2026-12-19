-- ============================================================
-- Migration 002: Indexes
-- Consultorio Abierto — Sistema Digital Integral
-- Performance indexes for common query patterns
-- ============================================================

BEGIN;

-- patients
CREATE INDEX idx_patients_phone      ON patients(phone);
CREATE INDEX idx_patients_therapist  ON patients(therapist_id);
CREATE INDEX idx_patients_status     ON patients(status);

-- sessions
CREATE INDEX idx_sessions_scheduled  ON sessions(scheduled_at);
CREATE INDEX idx_sessions_therapist  ON sessions(therapist_id);

-- payments
CREATE INDEX idx_payments_week       ON payments(week_label);

-- pending_approvals — partial index: only pending rows (keeps it small)
CREATE INDEX idx_approvals_pending   ON pending_approvals(status, created_at)
  WHERE status = 'pending';

-- bot_sessions
CREATE INDEX idx_bot_last_message    ON bot_sessions(last_message_at);

-- audit_log
CREATE INDEX idx_audit_table_record  ON audit_log(table_name, record_id);

COMMIT;
