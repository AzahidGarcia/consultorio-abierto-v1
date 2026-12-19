-- ============================================================
-- Migration 043: Relax overly restrictive text CHECK constraints
-- ============================================================
-- reason_for_consultation was limited to 500 chars (≈ 3 lines).
-- Clinicians need room to describe complex presentations; 2000 chars
-- (≈ 15–20 lines) is a reasonable ceiling for a text field.
-- frequency_notes raised from 500 → 1000 for the same reason.
--
-- The API schemas previously allowed max(1000) for reason_for_consultation
-- but the DB only allowed 500 → silent GENERIC failures for long entries.
-- After this migration, API and DB are in sync at max(2000).
--
-- ROLLBACK:
--   ALTER TABLE patients
--     DROP CONSTRAINT IF EXISTS patients_reason_for_consultation_check,
--     ADD CONSTRAINT patients_reason_for_consultation_check
--       CHECK (char_length(reason_for_consultation) <= 500);
--   ALTER TABLE patients
--     DROP CONSTRAINT IF EXISTS patients_frequency_notes_check,
--     ADD CONSTRAINT patients_frequency_notes_check
--       CHECK (char_length(frequency_notes) <= 500);
-- ============================================================

BEGIN;

ALTER TABLE patients
  DROP CONSTRAINT IF EXISTS patients_reason_for_consultation_check,
  ADD CONSTRAINT patients_reason_for_consultation_check
    CHECK (char_length(reason_for_consultation) <= 2000);

ALTER TABLE patients
  DROP CONSTRAINT IF EXISTS patients_frequency_notes_check,
  ADD CONSTRAINT patients_frequency_notes_check
    CHECK (char_length(frequency_notes) <= 1000);

COMMIT;
