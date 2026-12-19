-- Payment distribution v2: Cash=100% therapist (0% organización), Transfer=80/20
-- Previously was threshold-based (≤$149 = 100%, ≥$150 = 80/20 regardless of method)

ALTER TABLE payments DROP COLUMN IF EXISTS therapist_share;
ALTER TABLE payments DROP COLUMN IF EXISTS association_share;

ALTER TABLE payments
  ADD COLUMN therapist_share numeric GENERATED ALWAYS AS (
    CASE WHEN payment_method = 'transfer'::payment_method
         THEN round(amount * 0.8, 2)
         ELSE amount
    END
  ) STORED,
  ADD COLUMN association_share numeric GENERATED ALWAYS AS (
    CASE WHEN payment_method = 'transfer'::payment_method
         THEN round(amount * 0.2, 2)
         ELSE 0
    END
  ) STORED;

-- Track late-cancellation decisions on sessions
ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS late_cancel_charged BOOLEAN NOT NULL DEFAULT FALSE;

-- Index to quickly find sessions needing confirmation (in weekly payment cycle)
CREATE INDEX IF NOT EXISTS sessions_pending_confirm_idx
  ON sessions (therapist_id, scheduled_at)
  WHERE status IN ('attended', 'no_show')
    AND (session_notes IS NULL OR char_length(session_notes) < 100);
