-- Backfill + update DB objects after 027_session_status_enum_add.sql commits.
-- Must run in a SEPARATE transaction from 027 (see 027 for runner notes).
--
-- ROLLBACK LEVEL 1 (API only — if no new-value rows exist yet):
--   Revert patchSchema in sessions/[id]/route.ts to accept 'cancelled' again.
-- ROLLBACK LEVEL 2 (rows with new values exist):
--   UPDATE sessions
--     SET status = 'cancelled',
--         late_cancel_charged = (status = 'cancelled_billed')
--     WHERE status IN ('cancelled_billed', 'cancelled_free');
--   Then recreate the enum type without the new values (see 027 for full DDL).

-- 1. Backfill: convert legacy 'cancelled' rows
UPDATE sessions
  SET status = 'cancelled_billed'
  WHERE status = 'cancelled' AND late_cancel_charged = TRUE;

UPDATE sessions
  SET status = 'cancelled_free'
  WHERE status = 'cancelled' AND late_cancel_charged = FALSE;

-- 2. Update approve_patient_discharge: uses 'cancelled_free' for system cancellations
--    and ignores cancelled_free/cancelled_billed in its NOT IN check.
CREATE OR REPLACE FUNCTION approve_patient_discharge(
  approval_id         uuid,
  reviewer_user_id    uuid,
  reviewer_notes_text text DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_approval      pending_approvals%ROWTYPE;
  v_patient_id    uuid;
  v_now           timestamptz := now();
BEGIN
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

  IF v_approval.type != 'patient_discharge' THEN
    RAISE EXCEPTION 'Esta función solo maneja altas de paciente, no tipo %', v_approval.type;
  END IF;

  v_patient_id := v_approval.patient_id;

  UPDATE pending_approvals
  SET
    status              = 'approved',
    reviewer_notes      = reviewer_notes_text,
    reviewed_by_user_id = reviewer_user_id,
    reviewed_at         = v_now
  WHERE id = approval_id;

  UPDATE patients
  SET
    status        = 'discharged',
    discharged_at = v_now
  WHERE id = v_patient_id;

  UPDATE sessions
  SET
    status           = 'cancelled_free',
    cancelled_at     = v_now,
    cancelled_reason = 'Alta de paciente aprobada'
  WHERE patient_id  = v_patient_id
    AND scheduled_at > v_now
    AND status NOT IN ('cancelled', 'cancelled_free', 'cancelled_billed', 'attended', 'no_show');

  UPDATE recurrence_schedules
  SET
    is_active = false,
    ended_at  = v_now::date
  WHERE patient_id = v_patient_id
    AND is_active  = true;

  INSERT INTO audit_log (
    table_name, record_id, action,
    changed_by_user_id, changed_by_role,
    payload_before, payload_after
  ) VALUES (
    'patients', v_patient_id, 'approve',
    reviewer_user_id, 'superadmin',
    jsonb_build_object('status', 'active'),
    jsonb_build_object('status', 'discharged', 'discharged_at', v_now)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Update approve_reschedule_permanent: same NOT IN expansion.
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

  v_new_day  := (v_approval.payload_requested->>'day_of_week')::int;
  v_new_time := (v_approval.payload_requested->>'time_of_day')::time;

  SELECT * INTO v_old_recurrence
  FROM recurrence_schedules
  WHERE patient_id = v_patient_id AND is_active = true;

  IF NOT FOUND THEN
    SELECT therapist_id INTO v_therapist_id FROM patients WHERE id = v_patient_id;
  ELSE
    v_therapist_id := v_old_recurrence.therapist_id;
  END IF;

  UPDATE pending_approvals
  SET
    status              = 'approved',
    reviewer_notes      = reviewer_notes_text,
    reviewed_by_user_id = reviewer_user_id,
    reviewed_at         = v_now
  WHERE id = approval_id;

  UPDATE recurrence_schedules
  SET
    is_active = false,
    ended_at  = v_now::date
  WHERE patient_id = v_patient_id
    AND is_active  = true;

  INSERT INTO recurrence_schedules (
    patient_id, therapist_id,
    day_of_week, time_of_day,
    is_active, started_at
  ) VALUES (
    v_patient_id, v_therapist_id,
    v_new_day, v_new_time,
    true, v_now::date
  )
  RETURNING id INTO v_new_recur_id;

  UPDATE sessions
  SET
    scheduled_at = (
      date_trunc('day', scheduled_at)
      + (v_new_day - EXTRACT(DOW FROM scheduled_at)::int + 7) % 7 * interval '1 day'
      + v_new_time
    ),
    status                  = 'rescheduled',
    is_recurrence_exception = true,
    original_scheduled_at   = scheduled_at
  WHERE patient_id  = v_patient_id
    AND scheduled_at > v_now
    AND status NOT IN ('cancelled', 'cancelled_free', 'cancelled_billed', 'attended', 'no_show');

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

-- 4. Update trigger: fire when session moves INTO any cancelled variant.
DROP TRIGGER IF EXISTS trg_cancel_approval_on_session_cancel ON sessions;

CREATE OR REPLACE FUNCTION cancel_approval_if_session_cancelled()
RETURNS trigger AS $$
BEGIN
  UPDATE pending_approvals
  SET
    status         = 'cancelled',
    reviewed_at    = now(),
    reviewer_notes = COALESCE(
      reviewer_notes,
      'Cancelado automáticamente: la sesión relacionada fue cancelada'
    )
  WHERE session_id = NEW.id
    AND status     = 'pending';

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_cancel_approval_on_session_cancel
  AFTER UPDATE ON sessions
  FOR EACH ROW
  WHEN (
    NEW.status IN ('cancelled', 'cancelled_free', 'cancelled_billed')
    AND OLD.status NOT IN ('cancelled', 'cancelled_free', 'cancelled_billed')
  )
  EXECUTE FUNCTION cancel_approval_if_session_cancelled();
