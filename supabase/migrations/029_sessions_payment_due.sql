-- Add payment_due flag to sessions for the §F gate.
-- When a session is marked attended but session_notes is shorter than
-- note_min_chars, the corresponding payment is NOT created automatically.
-- Instead, the session is flagged payment_due=true so the superadmin/terapist
-- can request the payment later.
--
-- Pairs with: web/src/app/api/sessions/[id]/route.ts which sets this flag
-- and web/src/app/(admin)/admin/pagos/payments-client.tsx which surfaces
-- sessions with payment_due=true as candidates for retroactive payment.
--
-- ROLLBACK:
--   ALTER TABLE sessions DROP COLUMN IF EXISTS payment_due;

ALTER TABLE sessions ADD COLUMN IF NOT EXISTS payment_due boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_sessions_payment_due
  ON sessions(therapist_id, payment_due)
  WHERE payment_due = true;

COMMENT ON COLUMN sessions.payment_due IS
  'true cuando la sesión es attended pero el pago no se generó automáticamente (notas < mínimo o paciente pidió pago después).';
