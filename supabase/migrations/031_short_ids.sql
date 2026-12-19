-- ============================================================
-- Migration 031: Short human-readable IDs for patients and therapists
-- Consultorio Abierto — Sistema Digital Integral
--
-- Adds:
--   patients.short_code   (integer, auto via sequence)
--   patients.display_id   (text GENERATED: 'U-001')
--   therapists.short_code (integer, auto via sequence)
--   therapists.display_id (text GENERATED: 'T-001')
--
-- Uses Postgres sequences — not computed MAX+1 — so concurrent
-- inserts never race for the same short_code.
-- IDs are never recycled: deleting a row does not free its number.
--
-- ROLLBACK (apply in order):
--   DROP TRIGGER IF EXISTS trg_patient_short_code ON patients;
--   DROP TRIGGER IF EXISTS trg_therapist_short_code ON therapists;
--   DROP FUNCTION IF EXISTS assign_patient_short_code();
--   DROP FUNCTION IF EXISTS assign_therapist_short_code();
--   DROP INDEX IF EXISTS idx_patients_display_id;
--   DROP INDEX IF EXISTS idx_therapists_display_id;
--   ALTER TABLE patients DROP COLUMN IF EXISTS display_id, DROP COLUMN IF EXISTS short_code;
--   ALTER TABLE therapists DROP COLUMN IF EXISTS display_id, DROP COLUMN IF EXISTS short_code;
--   DROP SEQUENCE IF EXISTS patients_short_code_seq;
--   DROP SEQUENCE IF EXISTS therapists_short_code_seq;
--   (short_code NOT NULL drops with the column — no separate step needed)
-- ============================================================

BEGIN;

-- ── 1. Sequences ──────────────────────────────────────────────

CREATE SEQUENCE patients_short_code_seq   START WITH 1 NO CYCLE;
CREATE SEQUENCE therapists_short_code_seq START WITH 1 NO CYCLE;

-- ── 2. Add columns ────────────────────────────────────────────

ALTER TABLE patients
  ADD COLUMN short_code integer UNIQUE,
  ADD COLUMN display_id text GENERATED ALWAYS AS (
    'U-' || LPAD(short_code::text, 3, '0')
  ) STORED;

ALTER TABLE therapists
  ADD COLUMN short_code integer UNIQUE,
  ADD COLUMN display_id text GENERATED ALWAYS AS (
    'T-' || LPAD(short_code::text, 3, '0')
  ) STORED;

-- ── 3. Backfill existing rows (ordered by created_at for stability) ──

WITH ordered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at, id) AS rn
  FROM patients
  WHERE short_code IS NULL
)
UPDATE patients p SET short_code = o.rn FROM ordered o WHERE p.id = o.id;

WITH ordered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at, id) AS rn
  FROM therapists
  WHERE short_code IS NULL
)
UPDATE therapists t SET short_code = o.rn FROM ordered o WHERE t.id = o.id;

-- ── 4. Enforce NOT NULL now that all rows are backfilled ─────────

ALTER TABLE patients   ALTER COLUMN short_code SET NOT NULL;
ALTER TABLE therapists ALTER COLUMN short_code SET NOT NULL;

-- ── 5. Advance sequences past current max ─────────────────────

SELECT setval('patients_short_code_seq',   (SELECT COALESCE(MAX(short_code), 0) FROM patients)   + 1, false);
SELECT setval('therapists_short_code_seq', (SELECT COALESCE(MAX(short_code), 0) FROM therapists) + 1, false);

-- ── 6. Triggers for new inserts ───────────────────────────────

CREATE OR REPLACE FUNCTION assign_patient_short_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.short_code IS NULL THEN
    NEW.short_code := nextval('patients_short_code_seq');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_patient_short_code
  BEFORE INSERT ON patients
  FOR EACH ROW EXECUTE FUNCTION assign_patient_short_code();

CREATE OR REPLACE FUNCTION assign_therapist_short_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.short_code IS NULL THEN
    NEW.short_code := nextval('therapists_short_code_seq');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_therapist_short_code
  BEFORE INSERT ON therapists
  FOR EACH ROW EXECUTE FUNCTION assign_therapist_short_code();

-- ── 7. Indexes for display_id lookup ──────────────────────────

CREATE INDEX idx_patients_display_id   ON patients   (display_id);
CREATE INDEX idx_therapists_display_id ON therapists (display_id);

COMMIT;
