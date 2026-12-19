-- ============================================================
-- Migration 030: Recurrence materialization
-- Consultorio Abierto — Sistema Digital Integral
-- Extends recurrence_schedules with series parameters and links
-- sessions to their series via recurrence_group_id.
--
-- No backfill: existing sessions get recurrence_group_id = NULL.
-- Existing recurrence_schedules rows get safe column defaults.
--
-- ROLLBACK:
--   DROP INDEX IF EXISTS sessions_recurrence_group_idx;
--   ALTER TABLE sessions DROP COLUMN IF EXISTS recurrence_group_id;
--   ALTER TABLE recurrence_schedules
--     DROP CONSTRAINT IF EXISTS recurrence_horizon_1yr,
--     DROP COLUMN IF EXISTS interval_weeks,
--     DROP COLUMN IF EXISTS total_instances,
--     DROP COLUMN IF EXISTS series_status,
--     DROP COLUMN IF EXISTS skipped_dates;
--   (then restore approve_reschedule_permanent from 004_functions.sql)
-- ============================================================

BEGIN;

-- ── 1. Extend recurrence_schedules ───────────────────────────

ALTER TABLE recurrence_schedules
  ADD COLUMN interval_weeks  integer NOT NULL DEFAULT 1
    CHECK (interval_weeks IN (1, 2)),            -- 1=semanal 2=quincenal
  ADD COLUMN total_instances integer NOT NULL DEFAULT 52
    CHECK (total_instances BETWEEN 1 AND 52),
  ADD COLUMN series_status   text    NOT NULL DEFAULT 'active'
    CHECK (series_status IN ('active', 'cancelled')),
  ADD COLUMN skipped_dates   date[]  NOT NULL DEFAULT '{}';

-- Condición 1: enforce 1-year horizon regardless of frequency
-- weekly → max 52 instances, biweekly → max 26 instances
ALTER TABLE recurrence_schedules
  ADD CONSTRAINT recurrence_horizon_1yr
  CHECK (interval_weeks * total_instances <= 52);

-- ── 2. Link sessions to their series ─────────────────────────

ALTER TABLE sessions
  ADD COLUMN recurrence_group_id uuid
    REFERENCES recurrence_schedules(id) ON DELETE SET NULL;

CREATE INDEX sessions_recurrence_group_idx
  ON sessions (recurrence_group_id)
  WHERE recurrence_group_id IS NOT NULL;

-- ── 3. Update approve_reschedule_permanent ───────────────────
-- Condición 3: transfer recurrence_group_id to the new schedule
-- record so cancel-whole-series remains coherent after a permanent
-- reschedule. Only sessions that already belong to a series are
-- transferred; manually-created sessions (group_id IS NULL) stay NULL.

CREATE OR REPLACE FUNCTION approve_reschedule_permanent(
  approval_id         uuid,
  reviewer_user_id    uuid,
  reviewer_notes_text text DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_approval        pending_approvals%ROWTYPE;
  v_patient_id      uuid;
  v_therapist_id    uuid;
  v_old_recurrence  recurrence_schedules%ROWTYPE;
  v_new_day         int;
  v_new_time        time;
  v_new_recur_id    uuid;
  v_now             timestamptz := now();
BEGIN
  -- Lock and fetch the approval
  SELECT * INTO v_approval
  FROM pending_approvals
  WHERE id = approval_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Aprobación no encontrada: %', approval_id;
  END IF;

  IF v_approval.status != 'pending' THEN
    RAISE EXCEPTION 'La aprobación % ya fue procesada (estado: %)', approval_id, v_approval.status;
  END IF;

  IF v_approval.type != 'reschedule_permanent' THEN
    RAISE EXCEPTION 'Esta función solo maneja reagendas permanentes, no tipo %', v_approval.type;
  END IF;

  v_patient_id := v_approval.patient_id;

  -- Extract new schedule from payload
  v_new_day  := (v_approval.payload_requested->>'day_of_week')::int;
  v_new_time := (v_approval.payload_requested->>'time_of_day')::time;

  -- Get therapist from existing recurrence or patient record
  SELECT * INTO v_old_recurrence
  FROM recurrence_schedules
  WHERE patient_id = v_patient_id AND is_active = true;

  IF NOT FOUND THEN
    SELECT therapist_id INTO v_therapist_id FROM patients WHERE id = v_patient_id;
  ELSE
    v_therapist_id := v_old_recurrence.therapist_id;
  END IF;

  -- 1. Mark approval as approved
  UPDATE pending_approvals
  SET
    status              = 'approved',
    reviewer_notes      = reviewer_notes_text,
    reviewed_by_user_id = reviewer_user_id,
    reviewed_at         = v_now
  WHERE id = approval_id;

  -- 2. Deactivate old recurrence schedule
  UPDATE recurrence_schedules
  SET
    is_active    = false,
    series_status = 'cancelled',
    ended_at     = v_now::date
  WHERE patient_id = v_patient_id
    AND is_active  = true;

  -- 3. Create new recurrence schedule (inherits interval/instances from old)
  INSERT INTO recurrence_schedules (
    patient_id, therapist_id,
    day_of_week, time_of_day,
    is_active, started_at,
    interval_weeks, total_instances
  ) VALUES (
    v_patient_id, v_therapist_id,
    v_new_day, v_new_time,
    true, v_now::date,
    COALESCE(v_old_recurrence.interval_weeks, 1),
    COALESCE(v_old_recurrence.total_instances, 52)
  )
  RETURNING id INTO v_new_recur_id;

  -- 4. Move future sessions to new slot; transfer series membership
  UPDATE sessions
  SET
    scheduled_at = (
      date_trunc('day', scheduled_at)
      + (v_new_day - EXTRACT(DOW FROM scheduled_at)::int + 7) % 7 * interval '1 day'
      + v_new_time
    ),
    status                  = 'rescheduled',
    is_recurrence_exception = true,
    original_scheduled_at   = scheduled_at,
    -- Transfer series link: session moves to the new schedule record.
    -- NULL sessions (manual, no series) stay NULL.
    recurrence_group_id     = CASE
                                WHEN recurrence_group_id IS NOT NULL THEN v_new_recur_id
                                ELSE NULL
                              END
  WHERE patient_id   = v_patient_id
    AND scheduled_at > v_now
    AND status NOT IN ('cancelled', 'cancelled_free', 'cancelled_billed', 'attended', 'no_show');

  -- 5. Audit
  INSERT INTO audit_log (
    table_name, record_id, action,
    changed_by_user_id, changed_by_role,
    payload_before, payload_after
  ) VALUES (
    'recurrence_schedules', v_new_recur_id, 'approve',
    reviewer_user_id, 'superadmin',
    v_approval.payload_before,
    v_approval.payload_requested
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMIT;
