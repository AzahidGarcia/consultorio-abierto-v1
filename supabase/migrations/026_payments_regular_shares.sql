-- Convert therapist_share and association_share from GENERATED ALWAYS AS
-- to regular columns so the percentage can be driven by system_config.
-- Existing payment values are preserved before dropping the generated columns.

ALTER TABLE payments
  ADD COLUMN therapist_share_new numeric,
  ADD COLUMN association_share_new numeric;

UPDATE payments SET
  therapist_share_new  = therapist_share,
  association_share_new = association_share;

ALTER TABLE payments
  DROP COLUMN therapist_share,
  DROP COLUMN association_share;

ALTER TABLE payments
  RENAME COLUMN therapist_share_new  TO therapist_share;
ALTER TABLE payments
  RENAME COLUMN association_share_new TO association_share;

-- Fallback for any NULL rows (shouldn't exist, but defensive)
UPDATE payments SET
  therapist_share   = COALESCE(therapist_share,   amount),
  association_share = COALESCE(association_share, 0)
WHERE therapist_share IS NULL OR association_share IS NULL;

ALTER TABLE payments
  ALTER COLUMN therapist_share   SET NOT NULL,
  ALTER COLUMN association_share SET NOT NULL,
  ALTER COLUMN therapist_share   SET DEFAULT 0,
  ALTER COLUMN association_share SET DEFAULT 0;
