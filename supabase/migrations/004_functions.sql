-- ============================================================
-- Migration 004: Functions & Triggers
-- Consultorio Abierto — Sistema Digital Integral
-- Business logic functions for atomic multi-table operations
-- ============================================================

BEGIN;

-- ============================================================
-- FUNCTION 1: safe_change_role
-- Prevents the last active superadmin from downgrading themselves.
-- Must be called via API; bypasses direct-UPDATE restriction on profiles.
-- ============================================================

CREATE OR REPLACE FUNCTION safe_change_role(
  target_user_id  uuid,
  new_role        user_role
)
RETURNS void AS $$
DECLARE
  current_role            user_role;
  active_superadmin_count int;
BEGIN
  SELECT role INTO current_role
  FROM profiles
  WHERE user_id = target_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado con id %', target_user_id;
  END IF;

  -- Guard: prevent removing the last superadmin
  IF current_role = 'superadmin' AND new_role != 'superadmin' THEN
    SELECT COUNT(*) INTO active_superadmin_count
    FROM profiles
    WHERE role = 'superadmin'
      AND is_active = true
      AND user_id != target_user_id;

    IF active_superadmin_count = 0 THEN
      RAISE EXCEPTION 'No puedes degradar tu rol porque eres el único superadmin activo. Asigna primero el rol a otro usuario.';
    END IF;
  END IF;

  UPDATE profiles
  SET role = new_role
  WHERE user_id = target_user_id;

  -- Audit entry
  INSERT INTO audit_log (
    table_name, record_id, action,
    changed_by_user_id, changed_by_role,
    payload_before, payload_after
  ) VALUES (
    'profiles', target_user_id, 'role_change',
    auth.uid(), current_role::text,
    jsonb_build_object('role', current_role),
    jsonb_build_object('role', new_role)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- FUNCTION 2: approve_patient_discharge
-- Atomically: update pending_approvals → update patient status
--             → cancel future sessions → deactivate recurrence
--             → insert audit_log
-- ============================================================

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

  IF v_approval.type != 'patient_discharge' THEN
    RAISE EXCEPTION 'Esta función solo maneja altas de paciente, no tipo %', v_approval.type;
  END IF;

  v_patient_id := v_approval.patient_id;

  -- 1. Mark approval as approved
  UPDATE pending_approvals
  SET
    status              = 'approved',
    reviewer_notes      = reviewer_notes_text,
    reviewed_by_user_id = reviewer_user_id,
    reviewed_at         = v_now
  WHERE id = approval_id;

  -- 2. Discharge the patient
  UPDATE patients
  SET
    status        = 'discharged',
    discharged_at = v_now
  WHERE id = v_patient_id;

  -- 3. Cancel all future sessions for this patient
  UPDATE sessions
  SET
    status          = 'cancelled',
    cancelled_at    = v_now,
    cancelled_reason = 'Alta de paciente aprobada'
  WHERE patient_id   = v_patient_id
    AND scheduled_at > v_now
    AND status NOT IN ('cancelled', 'attended', 'no_show');

  -- 4. Deactivate recurrence schedule
  UPDATE recurrence_schedules
  SET
    is_active = false,
    ended_at  = v_now::date
  WHERE patient_id = v_patient_id
    AND is_active  = true;

  -- 5. Audit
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

-- ============================================================
-- FUNCTION 3: approve_reschedule_permanent
-- Atomically: update pending_approvals → deactivate old recurrence
--             → create new recurrence_schedule
--             → update future sessions → insert audit_log
-- ============================================================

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
    is_active = false,
    ended_at  = v_now::date
  WHERE patient_id = v_patient_id
    AND is_active  = true;

  -- 3. Create new recurrence schedule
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

  -- 4. Update future sessions to new day/time
  --    Reschedule them to align with the new weekday at same clock time
  UPDATE sessions
  SET
    scheduled_at             = (
      -- Advance to next occurrence of v_new_day starting from each session's date
      date_trunc('day', scheduled_at)
      + (v_new_day - EXTRACT(DOW FROM scheduled_at)::int + 7) % 7 * interval '1 day'
      + v_new_time
    ),
    status                   = 'rescheduled',
    is_recurrence_exception  = true,
    original_scheduled_at    = scheduled_at
  WHERE patient_id   = v_patient_id
    AND scheduled_at > v_now
    AND status NOT IN ('cancelled', 'attended', 'no_show');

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

-- ============================================================
-- FUNCTION 4: expire_pending_approvals
-- Mark approvals older than 7 days as 'cancelled'.
-- Designed to be called by pg_cron or a Supabase scheduled function.
-- ============================================================

CREATE OR REPLACE FUNCTION expire_pending_approvals()
RETURNS int AS $$
DECLARE
  expired_count int;
BEGIN
  WITH updated AS (
    UPDATE pending_approvals
    SET status = 'cancelled'
    WHERE status     = 'pending'
      AND expires_at < now()
    RETURNING id
  )
  SELECT COUNT(*) INTO expired_count FROM updated;

  RETURN expired_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- FUNCTION 5: cancel_approval_if_session_cancelled (trigger fn)
-- When a session is cancelled, cancel any pending approval
-- that references that session_id.
-- ============================================================

CREATE OR REPLACE FUNCTION cancel_approval_if_session_cancelled()
RETURNS trigger AS $$
BEGIN
  UPDATE pending_approvals
  SET
    status      = 'cancelled',
    reviewed_at = now(),
    reviewer_notes = COALESCE(
      reviewer_notes,
      'Cancelado automáticamente: la sesión relacionada fue cancelada'
    )
  WHERE session_id = NEW.id
    AND status     = 'pending';

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: fires after a session status changes TO 'cancelled'
CREATE TRIGGER trg_cancel_approval_on_session_cancel
  AFTER UPDATE ON sessions
  FOR EACH ROW
  WHEN (NEW.status = 'cancelled' AND OLD.status != 'cancelled')
  EXECUTE FUNCTION cancel_approval_if_session_cancelled();

COMMIT;
