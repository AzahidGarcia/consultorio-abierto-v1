-- ============================================================
-- Migration 007: Fix pending_approvals → profiles FK
-- Adds FK relationships so PostgREST can JOIN pending_approvals
-- with profiles for requester/reviewer name lookups.
-- ============================================================

BEGIN;

-- Add FK from requested_by_user_id → profiles.user_id
-- (profiles.user_id is the PK and equals auth.users.id)
ALTER TABLE pending_approvals
  DROP CONSTRAINT IF EXISTS pending_approvals_requested_by_user_id_fkey;

ALTER TABLE pending_approvals
  ADD CONSTRAINT pending_approvals_requested_by_user_id_fkey
  FOREIGN KEY (requested_by_user_id)
  REFERENCES profiles(user_id)
  ON DELETE SET NULL;

-- Add FK from reviewed_by_user_id → profiles.user_id
ALTER TABLE pending_approvals
  DROP CONSTRAINT IF EXISTS pending_approvals_reviewed_by_user_id_fkey;

ALTER TABLE pending_approvals
  ADD CONSTRAINT pending_approvals_reviewed_by_user_id_fkey
  FOREIGN KEY (reviewed_by_user_id)
  REFERENCES profiles(user_id)
  ON DELETE SET NULL;

COMMIT;
