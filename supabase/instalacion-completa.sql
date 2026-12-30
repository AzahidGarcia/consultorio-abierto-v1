-- ============================================================
-- INSTALACIÓN COMPLETA DE LA BASE DE DATOS (archivo generado)
--
-- Cómo usarlo:
--   Pega TODO este archivo en Supabase > SQL Editor > Run, UNA sola vez,
--   en un proyecto NUEVO. Debe terminar sin errores ("Success").
--
--   * No lo corras dos veces sobre la misma base.
--   * No trae datos de ejemplo (esos están en supabase/seed.sql, solo para pruebas).
--   * Después abre la página /instalar de tu sitio para crear la primera
--     cuenta de administración.
--
-- NO edites este archivo a mano: se genera con
--   npm run sql:instalacion
-- a partir de supabase/migrations/ (52 migraciones: 001_schema.sql … 052_idioma_por_usuario.sql).
-- ============================================================


-- ############################################################
-- ## Migración: 001_schema.sql
-- ############################################################

-- ============================================================
-- Migration 001: Schema
-- Consultorio Abierto — Sistema Digital Integral
-- Creates all enums and tables in dependency order
-- ============================================================

BEGIN;

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM ('superadmin', 'admin', 'readonly');
CREATE TYPE therapist_status AS ENUM ('active', 'inactive');
CREATE TYPE patient_status AS ENUM ('active', 'paused', 'discharged', 'archived');
CREATE TYPE session_status AS ENUM ('scheduled', 'confirmed', 'attended', 'no_show', 'cancelled', 'rescheduled');
CREATE TYPE payment_method AS ENUM ('transfer', 'cash');
CREATE TYPE approval_type AS ENUM ('reschedule_once', 'reschedule_permanent', 'patient_discharge', 'fee_change', 'cancellation');
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');
CREATE TYPE audit_action AS ENUM ('create', 'update', 'delete', 'approve', 'reject', 'role_change', 'login', 'login_failed');

-- ============================================================
-- TABLE 1: therapists
-- No dependencies on other app tables
-- ============================================================

CREATE TABLE therapists (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name       text        NOT NULL,
  preferred_name  text,
  cedula          text,
  photo_url       text,
  specialties     text[]      DEFAULT '{}',
  bio_short       text        CHECK (char_length(bio_short) <= 200),
  schedule_days   text[]      DEFAULT '{}',
  schedule_times  jsonb       DEFAULT '{}',
  calendar_id     text,
  whatsapp        text,
  email           text        UNIQUE,
  status          therapist_status NOT NULL DEFAULT 'active',
  is_public       boolean     NOT NULL DEFAULT false,
  user_id         uuid        UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE 2: patients
-- Depends on: therapists
-- ============================================================

CREATE TABLE patients (
  id                        uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name                 text        NOT NULL,
  preferred_name            text        NOT NULL,
  age_range                 text,
  phone                     text        UNIQUE NOT NULL,
  email                     text,
  emergency_contact_name    text        NOT NULL,
  emergency_contact_phone   text        NOT NULL,
  reason_for_consultation   text        CHECK (char_length(reason_for_consultation) <= 500),
  therapist_id              uuid        NOT NULL REFERENCES therapists(id),
  session_fee               numeric     NOT NULL CHECK (session_fee >= 0),
  is_free_tier              boolean     GENERATED ALWAYS AS (session_fee = 0) STORED,
  status                    patient_status NOT NULL DEFAULT 'active',
  onboarding_completed      boolean     NOT NULL DEFAULT false,
  ine_url                   text,
  agreement_url             text,
  intake_source             text        NOT NULL DEFAULT 'whatsapp_bot',
  coordinator_notes         text,
  created_at                timestamptz NOT NULL DEFAULT now(),
  discharged_at             timestamptz,
  archived_at               timestamptz
);

-- ============================================================
-- TABLE 3: sessions
-- Depends on: patients, therapists
-- ============================================================

CREATE TABLE sessions (
  id                        uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id                uuid        NOT NULL REFERENCES patients(id),
  therapist_id              uuid        NOT NULL REFERENCES therapists(id),
  scheduled_at              timestamptz NOT NULL,
  duration_minutes          int         NOT NULL DEFAULT 60 CHECK (duration_minutes > 0),
  status                    session_status NOT NULL DEFAULT 'scheduled',
  is_recurrence_exception   boolean     NOT NULL DEFAULT false,
  original_scheduled_at     timestamptz,
  calendar_event_id         text,
  session_notes             text,
  created_at                timestamptz NOT NULL DEFAULT now(),
  cancelled_at              timestamptz,
  cancelled_reason          text
);

-- ============================================================
-- TABLE 4: recurrence_schedules
-- Depends on: patients, therapists
-- ============================================================

CREATE TABLE recurrence_schedules (
  id                      uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id              uuid    UNIQUE NOT NULL REFERENCES patients(id),
  therapist_id            uuid    NOT NULL REFERENCES therapists(id),
  day_of_week             int     NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  time_of_day             time    NOT NULL,
  is_active               boolean NOT NULL DEFAULT true,
  calendar_recurrence_id  text,
  started_at              date    NOT NULL,
  ended_at                date
);

-- ============================================================
-- TABLE 5: payments
-- Depends on: sessions, patients, therapists
-- ============================================================

CREATE TABLE payments (
  id                  uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id          uuid          NOT NULL REFERENCES sessions(id),
  patient_id          uuid          NOT NULL REFERENCES patients(id),
  therapist_id        uuid          NOT NULL REFERENCES therapists(id),
  amount              numeric       NOT NULL CHECK (amount > 0),
  payment_method      payment_method NOT NULL,
  receipt_url         text,
  receipt_verified    boolean       NOT NULL DEFAULT false,
  verification_notes  text,
  therapist_share     numeric       GENERATED ALWAYS AS (amount * 0.8) STORED,
  association_share   numeric       GENERATED ALWAYS AS (amount * 0.2) STORED,
  week_label          text          NOT NULL,
  is_disputed         boolean       NOT NULL DEFAULT false,
  dispute_notes       text,
  created_at          timestamptz   NOT NULL DEFAULT now(),
  verified_at         timestamptz
);

-- ============================================================
-- TABLE 6: profiles
-- Depends on: auth.users, therapists, patients
-- ============================================================

CREATE TABLE profiles (
  user_id       uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     text        NOT NULL,
  role          user_role   NOT NULL DEFAULT 'readonly',
  therapist_id  uuid        REFERENCES therapists(id) ON DELETE SET NULL,
  patient_id    uuid        REFERENCES patients(id) ON DELETE SET NULL,
  is_active     boolean     NOT NULL DEFAULT true,
  last_seen_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE 7: pending_approvals
-- Depends on: auth.users, patients, sessions
-- ============================================================

CREATE TABLE pending_approvals (
  id                    uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
  type                  approval_type   NOT NULL,
  status                approval_status NOT NULL DEFAULT 'pending',
  requested_by_user_id  uuid            REFERENCES auth.users(id),
  requested_by_role     text            NOT NULL,
  patient_id            uuid            REFERENCES patients(id),
  session_id            uuid            REFERENCES sessions(id),
  payload_before        jsonb,
  payload_requested     jsonb           NOT NULL,
  requester_notes       text,
  reviewer_notes        text,
  reviewed_by_user_id   uuid            REFERENCES auth.users(id),
  created_at            timestamptz     NOT NULL DEFAULT now(),
  reviewed_at           timestamptz,
  expires_at            timestamptz     NOT NULL DEFAULT (now() + interval '7 days')
);

-- Trigger to set expires_at = created_at + 7 days on insert
CREATE OR REPLACE FUNCTION set_approval_expires_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.expires_at := NEW.created_at + interval '7 days';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_set_approval_expires_at
  BEFORE INSERT ON pending_approvals
  FOR EACH ROW
  EXECUTE FUNCTION set_approval_expires_at();

-- ============================================================
-- TABLE 8: bot_sessions
-- Depends on: patients, therapists
-- ============================================================

CREATE TABLE bot_sessions (
  id                    uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  phone                 text        UNIQUE NOT NULL,
  state                 text        NOT NULL DEFAULT 'IDLE',
  context               jsonb       NOT NULL DEFAULT '{}',
  patient_id            uuid        REFERENCES patients(id),
  assigned_therapist_id uuid        REFERENCES therapists(id),
  assigned_fee          numeric     CHECK (assigned_fee >= 0),
  last_message_at       timestamptz NOT NULL DEFAULT now(),
  created_at            timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE 9: audit_log
-- No app table FK dependencies (references auth.users only)
-- ============================================================

CREATE TABLE audit_log (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name            text          NOT NULL,
  record_id             uuid          NOT NULL,
  action                audit_action  NOT NULL,
  changed_by_user_id    uuid          REFERENCES auth.users(id),
  changed_by_role       text,
  payload_before        jsonb,
  payload_after         jsonb,
  ip_address            text,
  user_agent            text,
  created_at            timestamptz   NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE 10: contact_messages
-- No dependencies
-- ============================================================

CREATE TABLE contact_messages (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL,
  email       text        NOT NULL,
  message     text        NOT NULL CHECK (char_length(message) <= 2000),
  ip_address  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  is_spam     boolean     NOT NULL DEFAULT false
);

COMMIT;

COMMIT; -- confirma la migración 001_schema.sql


-- ############################################################
-- ## Migración: 002_indexes.sql
-- ############################################################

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

COMMIT; -- confirma la migración 002_indexes.sql


-- ############################################################
-- ## Migración: 003_rls.sql
-- ############################################################

-- ============================================================
-- Migration 003: Row Level Security
-- Consultorio Abierto — Sistema Digital Integral
-- RLS policies for all tables
-- Role hierarchy:
--   superadmin → full access everywhere
--   admin      → own therapist's data only
--   readonly   → SELECT on limited tables
--   anon       → public therapists + write contact_messages
-- ============================================================

BEGIN;

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_therapist_id_for_user(user_uuid uuid)
RETURNS uuid AS $$
  SELECT therapist_id FROM profiles WHERE user_id = user_uuid;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- TABLE: therapists
-- superadmin: full access
-- admin: SELECT all, UPDATE/INSERT only their own row
-- readonly: SELECT active therapists
-- anon: SELECT where is_public = true
-- ============================================================

ALTER TABLE therapists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "therapists_superadmin_all" ON therapists
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "therapists_admin_select" ON therapists
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin');

CREATE POLICY "therapists_admin_update_own" ON therapists
  FOR UPDATE TO authenticated
  USING (
    get_user_role() = 'admin'
    AND id = get_therapist_id_for_user(auth.uid())
  )
  WITH CHECK (
    get_user_role() = 'admin'
    AND id = get_therapist_id_for_user(auth.uid())
  );

CREATE POLICY "therapists_readonly_select" ON therapists
  FOR SELECT TO authenticated
  USING (get_user_role() = 'readonly');

CREATE POLICY "therapists_anon_public" ON therapists
  FOR SELECT TO anon
  USING (is_public = true);

-- ============================================================
-- TABLE: patients
-- superadmin: full access
-- admin: own therapist's patients only
-- readonly: SELECT (counts only — enforced in app layer)
-- ============================================================

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "patients_superadmin_all" ON patients
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "patients_admin_own" ON patients
  FOR ALL TO authenticated
  USING (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  )
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  );

CREATE POLICY "patients_readonly_select" ON patients
  FOR SELECT TO authenticated
  USING (get_user_role() = 'readonly');

-- ============================================================
-- TABLE: sessions
-- superadmin: full access
-- admin: own therapist's sessions only
-- readonly: SELECT own therapist's sessions
-- ============================================================

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sessions_superadmin_all" ON sessions
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "sessions_admin_own" ON sessions
  FOR ALL TO authenticated
  USING (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  )
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  );

CREATE POLICY "sessions_readonly_select" ON sessions
  FOR SELECT TO authenticated
  USING (get_user_role() = 'readonly');

-- ============================================================
-- TABLE: recurrence_schedules
-- superadmin: full access
-- admin: own therapist's schedules only
-- ============================================================

ALTER TABLE recurrence_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "recurrence_superadmin_all" ON recurrence_schedules
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "recurrence_admin_own" ON recurrence_schedules
  FOR ALL TO authenticated
  USING (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  )
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  );

-- ============================================================
-- TABLE: payments
-- superadmin: full access
-- admin: own therapist's payments only
-- readonly: SELECT (aggregated views — enforced in app layer)
-- ============================================================

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payments_superadmin_all" ON payments
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "payments_admin_own" ON payments
  FOR ALL TO authenticated
  USING (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  )
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  );

CREATE POLICY "payments_readonly_select" ON payments
  FOR SELECT TO authenticated
  USING (get_user_role() = 'readonly');

-- ============================================================
-- TABLE: profiles
-- superadmin: full access
-- admin/readonly: SELECT and UPDATE own row only
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_superadmin_all" ON profiles
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "profiles_own_select" ON profiles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "profiles_own_update" ON profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    -- Prevent self role change via direct UPDATE; must go through safe_change_role()
    AND role = (SELECT role FROM profiles WHERE user_id = auth.uid())
  );

-- ============================================================
-- TABLE: pending_approvals
-- superadmin: full access
-- admin: INSERT own requests + SELECT own requests
-- readonly: no access
-- ============================================================

ALTER TABLE pending_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "approvals_superadmin_all" ON pending_approvals
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "approvals_admin_insert" ON pending_approvals
  FOR INSERT TO authenticated
  WITH CHECK (
    get_user_role() = 'admin'
    AND requested_by_user_id = auth.uid()
  );

CREATE POLICY "approvals_admin_select_own" ON pending_approvals
  FOR SELECT TO authenticated
  USING (
    get_user_role() = 'admin'
    AND requested_by_user_id = auth.uid()
  );

-- ============================================================
-- TABLE: bot_sessions
-- superadmin: full access
-- admin: no direct access (managed by bot service role)
-- ============================================================

ALTER TABLE bot_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bot_sessions_superadmin_all" ON bot_sessions
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

-- ============================================================
-- TABLE: audit_log
-- Rules:
--   INSERT: all authenticated users (via SECURITY DEFINER functions)
--   SELECT: superadmin only
--   UPDATE/DELETE: nobody (including service_role bypasses RLS,
--                  but app-layer functions must never do this)
-- ============================================================

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_log_superadmin_select" ON audit_log
  FOR SELECT TO authenticated
  USING (get_user_role() = 'superadmin');

CREATE POLICY "audit_log_authenticated_insert" ON audit_log
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Explicitly deny UPDATE and DELETE for all roles (belt-and-suspenders)
-- No UPDATE policy → no authenticated user can UPDATE
-- No DELETE policy → no authenticated user can DELETE

-- ============================================================
-- TABLE: contact_messages
-- anon: INSERT only
-- superadmin: full access
-- ============================================================

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "contact_messages_superadmin_all" ON contact_messages
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "contact_messages_anon_insert" ON contact_messages
  FOR INSERT TO anon
  WITH CHECK (true);

COMMIT;

COMMIT; -- confirma la migración 003_rls.sql


-- ############################################################
-- ## Migración: 004_functions.sql
-- ############################################################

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

COMMIT; -- confirma la migración 004_functions.sql


-- ############################################################
-- ## Migración: 005_seed.sql
-- ############################################################

-- ============================================================
-- Migration 005: Seed Data
-- Datos de ejemplo movidos a supabase/seed.sql
-- (esta migración ya no contiene sentencias; se conserva el archivo
--  para no romper la numeración del historial)
-- ============================================================

COMMIT; -- confirma la migración 005_seed.sql


-- ############################################################
-- ## Migración: 006_security_hardening.sql
-- ############################################################

-- ============================================================
-- Migration 006: Security Hardening
-- Consultorio Abierto — Sistema Digital Integral
-- Revokes public EXECUTE on SECURITY DEFINER helper functions.
-- By default Postgres grants EXECUTE to PUBLIC on every new function,
-- meaning the anon role could call get_user_role() directly.
-- These functions are only needed by authenticated users and the bot
-- (service_role), so we lock them down explicitly.
-- ============================================================

BEGIN;

REVOKE EXECUTE ON FUNCTION get_user_role() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION get_therapist_id_for_user(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION get_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION get_therapist_id_for_user(uuid) TO authenticated, service_role;

COMMIT;

COMMIT; -- confirma la migración 006_security_hardening.sql


-- ############################################################
-- ## Migración: 007_fix_approvals_fk.sql
-- ############################################################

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

COMMIT; -- confirma la migración 007_fix_approvals_fk.sql


-- ############################################################
-- ## Migración: 008_add_indexes.sql
-- ############################################################

-- ============================================================
-- Migration 008: Missing performance indexes
-- Identified via supabase-postgres-best-practices analysis.
-- ============================================================

BEGIN;

-- sessions: patient_id lookup (e.g. GET /patients/[id] history)
CREATE INDEX IF NOT EXISTS sessions_patient_id_idx
  ON sessions(patient_id);

-- sessions: composite for therapist schedule queries
CREATE INDEX IF NOT EXISTS sessions_therapist_scheduled_idx
  ON sessions(therapist_id, scheduled_at DESC);

-- payments: patient_id lookup (e.g. GET /patients/[id] payment history)
CREATE INDEX IF NOT EXISTS payments_patient_id_idx
  ON payments(patient_id);

-- payments: composite for patient timeline queries
CREATE INDEX IF NOT EXISTS payments_patient_created_idx
  ON payments(patient_id, created_at DESC);

-- payments: receipt verification queue filter
CREATE INDEX IF NOT EXISTS payments_receipt_verified_idx
  ON payments(receipt_verified)
  WHERE receipt_verified = false;

-- pending_approvals: requester lookup (therapist dashboard badge)
CREATE INDEX IF NOT EXISTS pending_approvals_requested_by_idx
  ON pending_approvals(requested_by_user_id);

COMMIT;

COMMIT; -- confirma la migración 008_add_indexes.sql


-- ############################################################
-- ## Migración: 009_consultorios_events_intake.sql
-- ############################################################

-- ============================================================
-- Migration 009: Consultorios, Eventos y Formulario de Ingreso
-- Adds rooms, room_reservations, calendar_events, intake_submissions
-- Extends approval_type enum with new_patient + room_reservation
-- ============================================================

BEGIN;

-- ============================================================
-- Extend enums
-- ============================================================

ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'new_patient';
ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'room_reservation';

-- ============================================================
-- TABLE: rooms (consultorios + sala de juntas)
-- ============================================================

CREATE TABLE IF NOT EXISTS rooms (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL,
  type        text        NOT NULL DEFAULT 'consultorio',  -- 'consultorio' | 'sala_juntas'
  is_active   boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Datos de ejemplo movidos a supabase/seed.sql (espacios iniciales)

-- ============================================================
-- TABLE: room_reservations
-- Created when a room_reservation approval is APPROVED
-- ============================================================

CREATE TABLE IF NOT EXISTS room_reservations (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id         uuid        NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  reserved_by     uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  starts_at       timestamptz NOT NULL,
  ends_at         timestamptz NOT NULL,
  purpose         text        NOT NULL DEFAULT '',
  status          text        NOT NULL DEFAULT 'approved',  -- always approved when created
  approval_id     uuid,       -- FK added below after pending_approvals available
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rr_valid_range CHECK (ends_at > starts_at)
);

-- ============================================================
-- Add room_id to sessions (nullable — sessions may not have a room)
-- ============================================================

ALTER TABLE sessions ADD COLUMN IF NOT EXISTS room_id uuid REFERENCES rooms(id) ON DELETE SET NULL;

-- ============================================================
-- TABLE: calendar_events (general institution events)
-- ============================================================

CREATE TABLE IF NOT EXISTS calendar_events (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text        NOT NULL CHECK (char_length(title) <= 200),
  description text        CHECK (char_length(description) <= 1000),
  starts_at   timestamptz NOT NULL,
  ends_at     timestamptz,
  is_public   boolean     NOT NULL DEFAULT true,
  created_by  uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ce_valid_range CHECK (ends_at IS NULL OR ends_at >= starts_at)
);

-- ============================================================
-- TABLE: intake_submissions (public intake form + therapist requests)
-- ============================================================

CREATE TABLE IF NOT EXISTS intake_submissions (
  id                      uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name               text        NOT NULL CHECK (char_length(full_name) <= 160),
  preferred_name          text        NOT NULL CHECK (char_length(preferred_name) <= 80),
  age_range               text,
  phone                   text        NOT NULL CHECK (char_length(phone) >= 8),
  email                   text,
  emergency_contact_name  text        NOT NULL,
  emergency_contact_phone text        NOT NULL,
  reason_for_consultation text        CHECK (char_length(reason_for_consultation) <= 1000),
  preferred_therapist_id  uuid        REFERENCES therapists(id) ON DELETE SET NULL,
  preferred_days          text[]      DEFAULT '{}',
  additional_info         text        CHECK (char_length(additional_info) <= 1000),
  status                  text        NOT NULL DEFAULT 'pending',  -- pending, approved, rejected
  submitted_by            uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_by             uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at             timestamptz,
  reviewer_notes          text        CHECK (char_length(reviewer_notes) <= 500),
  patient_id              uuid        REFERENCES patients(id) ON DELETE SET NULL,
  created_at              timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- Row-Level Security
-- ============================================================

ALTER TABLE rooms              ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_reservations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events    ENABLE ROW LEVEL SECURITY;
ALTER TABLE intake_submissions ENABLE ROW LEVEL SECURITY;

-- rooms: any authenticated user can read
CREATE POLICY rooms_select ON rooms
  FOR SELECT TO authenticated USING (true);

-- room_reservations: authenticated users can read
CREATE POLICY rr_select ON room_reservations
  FOR SELECT TO authenticated USING (true);

-- room_reservations: admin/superadmin can insert (via API with service_role, bypasses this)
CREATE POLICY rr_insert ON room_reservations
  FOR INSERT TO authenticated
  WITH CHECK (get_user_role() IN ('superadmin', 'admin'));

-- calendar_events: all authenticated users read
CREATE POLICY ce_select_auth ON calendar_events
  FOR SELECT TO authenticated USING (true);
-- public events readable by anon
CREATE POLICY ce_select_anon ON calendar_events
  FOR SELECT TO anon USING (is_public = true);

-- intake_submissions: public insert (anon or authenticated)
CREATE POLICY intake_insert_anon ON intake_submissions
  FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY intake_insert_auth ON intake_submissions
  FOR INSERT TO authenticated WITH CHECK (true);
-- read: superadmin sees all; therapist sees their own submissions
CREATE POLICY intake_select ON intake_submissions
  FOR SELECT TO authenticated
  USING (
    get_user_role() = 'superadmin'
    OR submitted_by = auth.uid()
  );

-- ============================================================
-- Performance indexes
-- ============================================================

CREATE INDEX IF NOT EXISTS sessions_room_id_idx
  ON sessions(room_id) WHERE room_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS sessions_room_scheduled_idx
  ON sessions(room_id, scheduled_at) WHERE room_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS rr_room_time_idx
  ON room_reservations(room_id, starts_at);

CREATE INDEX IF NOT EXISTS ce_starts_at_idx
  ON calendar_events(starts_at);

CREATE INDEX IF NOT EXISTS ce_public_idx
  ON calendar_events(starts_at) WHERE is_public = true;

CREATE INDEX IF NOT EXISTS intake_status_idx
  ON intake_submissions(status, created_at);

COMMIT;

COMMIT; -- confirma la migración 009_consultorios_events_intake.sql


-- ############################################################
-- ## Migración: 010_therapist_notes.sql
-- ############################################################

-- Add therapist_notes column for per-session clinical notes
ALTER TABLE patients ADD COLUMN IF NOT EXISTS therapist_notes text;

COMMIT; -- confirma la migración 010_therapist_notes.sql


-- ############################################################
-- ## Migración: 011_espacios_data_expansion.sql
-- ############################################################

-- ================================================================
-- Migration 011: Espacios, Eventos y Expansión de Datos Mock
-- Datos de ejemplo movidos a supabase/seed.sql
-- (esta migración solo contenía datos; se conserva vacía para no
--  romper la numeración del historial)
-- ================================================================

COMMIT; -- confirma la migración 011_espacios_data_expansion.sql


-- ############################################################
-- ## Migración: 012_espacios_tipo_otros.sql
-- ############################################################

-- ================================================================
-- Migration 012: Unificar tipo de espacios no-consultorio como 'otros'
-- Datos de ejemplo movidos a supabase/seed.sql
-- (solo actualizaba filas de espacios concretos; el seed ya crea los
--  espacios con type = 'otros' cuando corresponde)
-- ================================================================

COMMIT; -- confirma la migración 012_espacios_tipo_otros.sql


-- ############################################################
-- ## Migración: 013_patient_frequency_referral.sql
-- ############################################################

-- ================================================================
-- Migration 013: Frecuencia de sesión y datos de referido
-- Agrega: session_frequency, frequency_notes, referred_by,
--         is_internal_referral a la tabla patients
-- ================================================================

BEGIN;

-- Enum para frecuencia de sesiones
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_frequency') THEN
    CREATE TYPE session_frequency AS ENUM (
      'weekly',        -- semanal
      'biweekly',      -- quincenal
      'twice_weekly',  -- dos veces por semana
      'monthly',       -- mensual
      'custom'         -- personalizada
    );
  END IF;
END$$;

ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS session_frequency  session_frequency,
  ADD COLUMN IF NOT EXISTS frequency_notes    text        CHECK (char_length(frequency_notes) <= 500),
  ADD COLUMN IF NOT EXISTS referred_by        text        CHECK (char_length(referred_by) <= 200),
  ADD COLUMN IF NOT EXISTS is_internal_referral boolean   NOT NULL DEFAULT false;

COMMIT;

COMMIT; -- confirma la migración 013_patient_frequency_referral.sql


-- ############################################################
-- ## Migración: 014_private_sessions_documents.sql
-- ############################################################

-- ================================================================
-- Migration 014: Sesiones privadas y documentos de pacientes
-- Agrega: tabla private_sessions (historial consultas privadas)
--         tabla patient_documents (adjuntos al expediente)
-- ================================================================

BEGIN;

-- ================================================================
-- TABLE: private_sessions
-- Consultas privadas de terapeutas (no vinculadas a pacientes de la organización)
-- Solo se requiere historial para disponibilidad de espacios
-- ================================================================

CREATE TABLE IF NOT EXISTS private_sessions (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id    uuid        NOT NULL REFERENCES therapists(id) ON DELETE CASCADE,
  room_id         uuid        REFERENCES rooms(id) ON DELETE SET NULL,
  scheduled_at    timestamptz NOT NULL,
  duration_minutes int        NOT NULL DEFAULT 50 CHECK (duration_minutes > 0),
  session_type    text        NOT NULL DEFAULT 'private',  -- 'private' | 'special_event'
  event_notes     text,       -- para eventos especiales
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_private_sessions_therapist ON private_sessions(therapist_id);
CREATE INDEX IF NOT EXISTS idx_private_sessions_room ON private_sessions(room_id, scheduled_at);

-- RLS: terapeutas solo ven sus propias sesiones privadas
ALTER TABLE private_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY private_sessions_therapist ON private_sessions
  FOR ALL USING (
    (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'superadmin'
    OR therapist_id = (SELECT id FROM therapists WHERE user_id = auth.uid())
  );

-- ================================================================
-- TABLE: patient_documents
-- Documentos adjuntos al expediente de un paciente
-- ================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'document_type') THEN
    CREATE TYPE document_type AS ENUM (
      'comprobante_pago',
      'carta_aceptacion',
      'acuerdo_confidencialidad',
      'identificacion',
      'otro'
    );
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS patient_documents (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id      uuid        NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  uploaded_by     uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  document_type   document_type NOT NULL DEFAULT 'otro',
  description     text,
  file_path       text        NOT NULL,  -- path in Supabase Storage bucket 'patient-docs'
  file_name       text        NOT NULL,
  file_size       int,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_patient_documents_patient ON patient_documents(patient_id);

ALTER TABLE patient_documents ENABLE ROW LEVEL SECURITY;

-- Superadmin: acceso total
CREATE POLICY patient_documents_superadmin ON patient_documents
  FOR ALL USING (
    (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'superadmin'
  );

-- Terapeuta: solo ve documentos de sus propios pacientes
CREATE POLICY patient_documents_therapist ON patient_documents
  FOR SELECT USING (
    patient_id IN (
      SELECT id FROM patients WHERE therapist_id = (
        SELECT id FROM therapists WHERE user_id = auth.uid()
      )
    )
  );

COMMIT;

COMMIT; -- confirma la migración 014_private_sessions_documents.sql


-- ############################################################
-- ## Migración: 015_approval_type_extensions.sql
-- ############################################################

-- 015_approval_type_extensions.sql
-- Add patient_edit and private_session_request to approval_type enum

ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'patient_edit';
ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'private_session_request';

COMMIT; -- confirma la migración 015_approval_type_extensions.sql


-- ############################################################
-- ## Migración: 016_user_reminders.sql
-- ############################################################

-- Personal reminders per user
CREATE TABLE IF NOT EXISTS user_reminders (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title        TEXT NOT NULL CHECK (char_length(title) >= 1),
  body         TEXT,
  due_at       TIMESTAMPTZ,
  completed    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE user_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_reminders_own" ON user_reminders
  FOR ALL
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS user_reminders_user_idx ON user_reminders (user_id, completed, due_at NULLS LAST);

COMMIT; -- confirma la migración 016_user_reminders.sql


-- ############################################################
-- ## Migración: 017_payment_rules_v2.sql
-- ############################################################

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

COMMIT; -- confirma la migración 017_payment_rules_v2.sql


-- ############################################################
-- ## Migración: 018_seed_demo_data.sql
-- ############################################################

-- 018_seed_demo_data.sql
-- Datos de ejemplo movidos a supabase/seed.sql
-- (esta migración solo contenía datos: TRUNCATE + reseed de demo. Se conserva
--  vacía para no romper la numeración del historial)

COMMIT; -- confirma la migración 018_seed_demo_data.sql


-- ############################################################
-- ## Migración: 019_session_notes_metadata.sql
-- ############################################################

-- 019_session_notes_metadata.sql
-- Add author + timestamp metadata to session_notes
ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS session_notes_author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS session_notes_updated_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS sessions_notes_author_idx
  ON public.sessions (session_notes_author_id)
  WHERE session_notes_author_id IS NOT NULL;

COMMIT; -- confirma la migración 019_session_notes_metadata.sql


-- ############################################################
-- ## Migración: 020_payment_receipts_bucket.sql
-- ############################################################

-- Storage bucket for payment receipts (transfer comprobantes)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'payment-receipts',
  'payment-receipts',
  true,
  10485760, -- 10 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Superadmin can upload/read/delete
CREATE POLICY "superadmin_receipts_all"
  ON storage.objects FOR ALL
  TO authenticated
  USING (
    bucket_id = 'payment-receipts'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
    )
  )
  WITH CHECK (
    bucket_id = 'payment-receipts'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
    )
  );

-- Public read (receipts are public URLs)
CREATE POLICY "public_receipts_read"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'payment-receipts');

COMMIT; -- confirma la migración 020_payment_receipts_bucket.sql


-- ############################################################
-- ## Migración: 021_therapist_documents.sql
-- ############################################################

-- Therapist documents: superadmin sends PDFs to therapists for signing

CREATE TABLE IF NOT EXISTS public.therapist_documents (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id    UUID        NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
  title           TEXT        NOT NULL,
  description     TEXT,
  file_path       TEXT        NOT NULL,
  file_name       TEXT        NOT NULL,
  file_size       INTEGER,
  signed_file_path TEXT,
  status          TEXT        NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'signed')),
  sent_by         UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  sent_at         TIMESTAMPTZ DEFAULT NOW(),
  signed_at       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS therapist_documents_therapist_idx ON public.therapist_documents(therapist_id);
CREATE INDEX IF NOT EXISTS therapist_documents_status_idx ON public.therapist_documents(status);

ALTER TABLE public.therapist_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "superadmin_therapist_documents_all"
  ON public.therapist_documents FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true));

CREATE POLICY "therapist_read_own_documents"
  ON public.therapist_documents FOR SELECT TO authenticated
  USING (therapist_id IN (
    SELECT therapist_id FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin' AND is_active = true
  ));

CREATE POLICY "therapist_update_own_documents"
  ON public.therapist_documents FOR UPDATE TO authenticated
  USING (therapist_id IN (
    SELECT therapist_id FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin' AND is_active = true
  ));

-- Storage bucket (20 MB max, PDF only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('therapist-docs', 'therapist-docs', true, 20971520, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "superadmin_therapist_docs_all"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'therapist-docs' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
  ))
  WITH CHECK (bucket_id = 'therapist-docs' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
  ));

CREATE POLICY "therapist_docs_read_own"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'therapist-docs');

CREATE POLICY "therapist_docs_upload_signed"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'therapist-docs' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin' AND is_active = true
  ));

COMMIT; -- confirma la migración 021_therapist_documents.sql


-- ############################################################
-- ## Migración: 022_profiles_username_phone.sql
-- ############################################################

-- Add username, phone, email, must_change_password to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

-- Populate from auth.users
UPDATE public.profiles p
SET username = lower(split_part(au.email, '@', 1)), email = lower(au.email)
FROM auth.users au
WHERE p.user_id = au.id AND p.username IS NULL;

-- Handle duplicate prefixes
DO $$
DECLARE r RECORD; ctr INT;
BEGIN
  FOR r IN SELECT username FROM public.profiles WHERE username IS NOT NULL GROUP BY username HAVING COUNT(*) > 1 LOOP
    ctr := 1;
    FOR r IN SELECT user_id FROM public.profiles WHERE username = r.username ORDER BY created_at LOOP
      UPDATE public.profiles SET username = r.username || ctr WHERE user_id = r.user_id;
      ctr := ctr + 1;
    END LOOP;
  END LOOP;
END $$;

ALTER TABLE public.profiles ALTER COLUMN username SET NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN email SET NOT NULL;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_unique UNIQUE (username);

COMMIT; -- confirma la migración 022_profiles_username_phone.sql


-- ############################################################
-- ## Migración: 023_payments_session_nullable.sql
-- ############################################################

ALTER TABLE public.payments ALTER COLUMN session_id DROP NOT NULL;

COMMIT; -- confirma la migración 023_payments_session_nullable.sql


-- ############################################################
-- ## Migración: 024_donations.sql
-- ############################################################

CREATE TABLE public.donations (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_name      TEXT        NOT NULL,
  amount          NUMERIC     NOT NULL CHECK (amount > 0),
  payment_method  TEXT        NOT NULL DEFAULT 'transfer' CHECK (payment_method IN ('transfer', 'cash')),
  reason          TEXT,
  receipt_url     TEXT,
  notes           TEXT,
  recorded_by     UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "donations_superadmin_all" ON public.donations
  TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "donations_readonly_select" ON public.donations
  FOR SELECT TO authenticated
  USING (get_user_role() = 'readonly');

COMMIT; -- confirma la migración 024_donations.sql


-- ############################################################
-- ## Migración: 025_system_config.sql
-- ############################################################

-- System configuration table: superadmin-editable business rules
CREATE TABLE system_config (
  key         TEXT PRIMARY KEY,
  value       JSONB NOT NULL,
  label       TEXT NOT NULL,
  description TEXT,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by  UUID REFERENCES auth.users(id)
);

ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read config (needed by server-side routes)
CREATE POLICY "authenticated_read" ON system_config
  FOR SELECT TO authenticated USING (true);

-- Only superadmin can modify
CREATE POLICY "superadmin_write" ON system_config
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true)
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true)
  );

INSERT INTO system_config (key, value, label, description) VALUES
  ('transfer_therapist_pct', '80', 'Terapeuta en transferencia (%)',
   'Porcentaje del monto que recibe el terapeuta en pagos por transferencia. La organización recibe el complemento.'),
  ('cash_therapist_pct', '100', 'Terapeuta en efectivo (%)',
   'Porcentaje del monto que recibe el terapeuta en pagos en efectivo. La organización recibe el complemento.'),
  ('session_duration_minutes', '50', 'Duración de sesión (minutos)',
   'Duración estándar de una sesión clínica. Se usa como valor por defecto al agendar.'),
  ('note_min_chars', '100', 'Mínimo de caracteres en nota clínica',
   'Número mínimo de caracteres que debe tener una nota clínica para considerarse válida y liberar el pago.'),
  ('approval_expiry_hours', '48', 'Vigencia de solicitudes (horas)',
   'Horas de vigencia de una solicitud de aprobación pendiente antes de expirar automáticamente.'),
  ('cancellation_notice_hours', '48', 'Aviso de cancelación (horas)',
   'Horas de anticipación requeridas para que una cancelación no genere cargo al paciente.');

COMMIT; -- confirma la migración 025_system_config.sql


-- ############################################################
-- ## Migración: 026_payments_regular_shares.sql
-- ############################################################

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

COMMIT; -- confirma la migración 026_payments_regular_shares.sql


-- ############################################################
-- ## Migración: 027_session_status_enum_add.sql
-- ############################################################

-- Split 'cancelled' into 'cancelled_free' / 'cancelled_billed'.
-- This file ONLY adds enum values. The backfill runs in 028, which must execute
-- in a separate transaction (ADD VALUE is not usable in the same txn where it is created).
--
-- Runner note: Supabase CLI wraps each file in a transaction, so splitting is required.
-- If using the dashboard SQL editor (no implicit transaction), 027 and 028 can also be
-- run sequentially as separate executions.
--
-- ROLLBACK (if no rows have the new values yet):
--   ALTER TABLE sessions ALTER COLUMN status TYPE text;
--   DROP TYPE session_status;
--   CREATE TYPE session_status AS ENUM ('scheduled','confirmed','attended','no_show','cancelled','rescheduled');
--   ALTER TABLE sessions ALTER COLUMN status TYPE session_status USING status::session_status;

ALTER TYPE session_status ADD VALUE IF NOT EXISTS 'cancelled_billed';
ALTER TYPE session_status ADD VALUE IF NOT EXISTS 'cancelled_free';

COMMIT; -- confirma la migración 027_session_status_enum_add.sql


-- ############################################################
-- ## Migración: 028_session_status_backfill.sql
-- ############################################################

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

COMMIT; -- confirma la migración 028_session_status_backfill.sql


-- ############################################################
-- ## Migración: 029_sessions_payment_due.sql
-- ############################################################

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

COMMIT; -- confirma la migración 029_sessions_payment_due.sql


-- ############################################################
-- ## Migración: 030_recurrence_materialized.sql
-- ############################################################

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

COMMIT; -- confirma la migración 030_recurrence_materialized.sql


-- ############################################################
-- ## Migración: 031_short_ids.sql
-- ############################################################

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

COMMIT; -- confirma la migración 031_short_ids.sql


-- ############################################################
-- ## Migración: 032_payment_formula.sql
-- ############################################################

-- Migration 032: D1+D3 payment formula corrections
-- D1: Cash payments now follow the same split formula as transfers (not always 100% therapist).
-- D3: Threshold is now a configurable system_config parameter (no longer hardcoded 150).
--
-- No data backfill: all existing payments are seed data (2026-08-10) with zero real payments.

-- Remove obsolete cash-specific split config (D1: single formula for both methods)
DELETE FROM system_config WHERE key = 'cash_therapist_pct';

-- Add threshold as a configurable parameter (D3: was hardcoded FEE_THRESHOLD = 150)
INSERT INTO system_config (key, value, label, description)
VALUES (
  'fee_threshold',
  '150'::jsonb,
  'Umbral de comisión (MXN)',
  'Tarifa de sesión mínima a partir de la cual aplica el reparto. Por debajo: 100% al terapeuta.'
)
ON CONFLICT (key) DO NOTHING;

COMMIT; -- confirma la migración 032_payment_formula.sql


-- ############################################################
-- ## Migración: 033_therapist_balance_policy.sql
-- ############################################################

-- Migration 033: per-therapist cash balance policy (D1 — Opción A / B por terapeuta)
-- 'arrastrar' (default): negative weekly net carries forward; no deposit required.
-- 'liquidar': therapist is expected to deposit the difference; system tracks settlement state.

CREATE TYPE balance_policy AS ENUM ('arrastrar', 'liquidar');

ALTER TABLE therapists
  ADD COLUMN balance_policy balance_policy NOT NULL DEFAULT 'arrastrar';

COMMIT; -- confirma la migración 033_therapist_balance_policy.sql


-- ############################################################
-- ## Migración: 034_session_request_types.sql
-- ############################################################

-- Migration 034: D2 + P2 — new approval types for therapist-initiated sessions and series
-- session_request: admin (terapeuta) requests a single ad-hoc session → created on approve.
-- recurrence_request: admin (terapeuta) requests a weekly series → materializes on approve.

ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'session_request';
ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'recurrence_request';

COMMIT; -- confirma la migración 034_session_request_types.sql


-- ############################################################
-- ## Migración: 035_payment_request_type.sql
-- ############################################################

-- Migration 035: P3 — payment_request approval type
-- Terapeuta submits a payment_request approval; coordinator approves →
-- the payment row is created with the full computeShares split applied server-side.

ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'payment_request';

COMMIT; -- confirma la migración 035_payment_request_type.sql


-- ############################################################
-- ## Migración: 036_therapist_color.sql
-- ############################################################

-- Migration 036: Bloque 3 — color_hex per therapist for calendar display
-- Fixed palette: 12 distinct colours with sufficient contrast on dark bg.
-- Assignment is deterministic via display_id order, never random.

ALTER TABLE therapists
  ADD COLUMN IF NOT EXISTS color_hex text NOT NULL DEFAULT '#64B5F6';

-- Back-fill: assign one of 12 palette colours in display_id order.
-- Each therapist keeps their colour permanently; new ones fall back to the default
-- until coordinación assigns one explicitly via the admin therapist edit form.
UPDATE therapists t
SET color_hex = palette.color
FROM (
  SELECT
    id,
    CASE ((ROW_NUMBER() OVER (ORDER BY display_id) - 1) % 12)
      WHEN  0 THEN '#64B5F6'  -- blue
      WHEN  1 THEN '#81C784'  -- green
      WHEN  2 THEN '#FFB74D'  -- orange
      WHEN  3 THEN '#F06292'  -- pink
      WHEN  4 THEN '#A78BFA'  -- violet
      WHEN  5 THEN '#4DD0E1'  -- cyan
      WHEN  6 THEN '#FF8A65'  -- deep-orange
      WHEN  7 THEN '#AED581'  -- light-green
      WHEN  8 THEN '#FFD54F'  -- amber
      WHEN  9 THEN '#E57373'  -- red
      WHEN 10 THEN '#26C6DA'  -- teal
      WHEN 11 THEN '#BA68C8'  -- purple
    END AS color
  FROM therapists
) palette
WHERE t.id = palette.id;

COMMIT; -- confirma la migración 036_therapist_color.sql


-- ############################################################
-- ## Migración: 037_unlimited_capacity.sql
-- ############################################################

-- Migration 037: unlimited_capacity flag on rooms
-- Rooms marked unlimited_capacity=true have no physical scarcity:
-- two sessions from different therapists can overlap without conflict.
-- The scarce resource there is the therapist, not the space.
-- Virtual rooms are the canonical example.

ALTER TABLE rooms
  ADD COLUMN IF NOT EXISTS unlimited_capacity BOOLEAN NOT NULL DEFAULT false;

-- Back-fill: mark any room whose name contains "virtual" (case-insensitive)
UPDATE rooms
  SET unlimited_capacity = true
  WHERE LOWER(name) LIKE '%virtual%';

-- Rollback:
-- ALTER TABLE rooms DROP COLUMN unlimited_capacity;

COMMIT; -- confirma la migración 037_unlimited_capacity.sql


-- ############################################################
-- ## Migración: 038_fix_rls_insert_policies.sql
-- ############################################################

-- ============================================================
-- Migration 038: Fix RLS INSERT policies for calendar_events and patient_documents
-- ============================================================
-- Root cause: @supabase/ssr with service_role key still uses the user's JWT
-- in Authorization: Bearer when a session exists — authenticated role applies,
-- so RLS is checked. Two bugs resulted:
--
-- 1. calendar_events had no INSERT policy → superadmin could not create events.
-- 2. patient_documents admin INSERT policy was broken: it routed through
--    therapists.user_id, which is NULL for all therapists (they don't have
--    auth accounts). Correct path is profiles.therapist_id → patients.therapist_id.

BEGIN;

-- Fix 1: calendar_events — superadmin direct INSERT
CREATE POLICY ce_insert_superadmin ON calendar_events
  FOR INSERT TO authenticated
  WITH CHECK (get_user_role() = 'superadmin');

-- Fix 2: patient_documents — drop broken policy, create correct one
DROP POLICY IF EXISTS "admin can insert patient docs" ON patient_documents;

CREATE POLICY "admin_insert_patient_docs" ON patient_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
        AND profiles.role = 'admin'::user_role
        AND profiles.is_active = true
    )
    AND patient_id IN (
      SELECT p.id FROM patients p
      JOIN profiles pr ON p.therapist_id = pr.therapist_id
      WHERE pr.user_id = auth.uid()
    )
  );

COMMIT;

COMMIT; -- confirma la migración 038_fix_rls_insert_policies.sql


-- ############################################################
-- ## Migración: 039_calendar_role.sql
-- ############################################################

-- ============================================================
-- Migration 039: calendar role + calendar_event_request approval type
-- Scope: CORTESÍA — fuera del contrato original. Ver notas-tecnicas.md.
-- ============================================================
-- Adds 'calendar' to user_role enum (was referenced in code but missing from DB).
-- Adds 'calendar_event_request' to approval_type enum so recepción can
-- submit event requests that go through the standard approvals board.

BEGIN;

ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'calendar';
ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'calendar_event_request';

COMMIT;

COMMIT; -- confirma la migración 039_calendar_role.sql


-- ############################################################
-- ## Migración: 040_calendar_hours_config.sql
-- ############################################################

-- Add calendar hour range to system_config defaults
INSERT INTO system_config (key, value, label, description)
VALUES
  ('calendar_start_hour', '8'::jsonb, 'Hora inicio calendario', 'Hora de inicio visible en la vista de calendario y espacios (24h, 0-12)'),
  ('calendar_end_hour', '22'::jsonb, 'Hora fin calendario', 'Hora de fin visible en la vista de calendario y espacios (24h, 13-27 para incluir madrugada)')
ON CONFLICT (key) DO NOTHING;

COMMIT; -- confirma la migración 040_calendar_hours_config.sql


-- ############################################################
-- ## Migración: 041_fix_patient_docs_select_policy.sql
-- ############################################################

-- Fix: patient_documents_therapist SELECT policy used therapists.user_id which is NULL
-- for all real therapists. Replace with profiles join (same pattern as INSERT policy).
DROP POLICY IF EXISTS patient_documents_therapist ON patient_documents;

CREATE POLICY patient_documents_therapist ON patient_documents
  FOR SELECT
  TO public
  USING (
    patient_id IN (
      SELECT p.id
      FROM patients p
      JOIN profiles pr ON p.therapist_id = pr.therapist_id
      WHERE pr.user_id = auth.uid()
        AND pr.role = 'admin'
        AND pr.is_active = true
    )
  );

COMMIT; -- confirma la migración 041_fix_patient_docs_select_policy.sql


-- ############################################################
-- ## Migración: 042_fix_private_sessions_select_policy.sql
-- ############################################################

-- Fix private_sessions_therapist policy.
-- The old policy used `therapists.user_id = auth.uid()`, which is NULL for all
-- real therapists — silently returning 0 rows for any therapist query.
-- Same root cause as the patient_documents bug (fixed in 041).
-- Impact today: 0 rows in private_sessions, so no functional regression.
-- Replace with the same profiles-join pattern used in 041.

DROP POLICY IF EXISTS private_sessions_therapist ON private_sessions;

CREATE POLICY private_sessions_therapist ON private_sessions
  FOR ALL TO public
  USING (
    (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'superadmin'
    OR therapist_id IN (
      SELECT pr.therapist_id
      FROM profiles pr
      WHERE pr.user_id = auth.uid()
        AND pr.role = 'admin'
        AND pr.is_active = true
    )
  )
  WITH CHECK (
    (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'superadmin'
    OR therapist_id IN (
      SELECT pr.therapist_id
      FROM profiles pr
      WHERE pr.user_id = auth.uid()
        AND pr.role = 'admin'
        AND pr.is_active = true
    )
  );

COMMIT; -- confirma la migración 042_fix_private_sessions_select_policy.sql


-- ############################################################
-- ## Migración: 043_relax_text_checks.sql
-- ############################################################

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

COMMIT; -- confirma la migración 043_relax_text_checks.sql


-- ############################################################
-- ## Migración: 044_sessions_descartadas.sql
-- ############################################################

-- ============================================================
-- Migración 044 — Tabla de archivo sessions_descartadas
-- ============================================================
-- Crea tabla de archivo para sesiones fantasma u otros registros
-- que deben preservarse fuera de la tabla activa.
--
-- Esquema idéntico a sessions (sin constraints ni índices —
-- es solo archivo). Restauración: INSERT INTO sessions SELECT *
-- FROM sessions_descartadas ON CONFLICT (id) DO NOTHING.
-- ============================================================

CREATE TABLE IF NOT EXISTS sessions_descartadas AS
  SELECT * FROM sessions LIMIT 0;

COMMENT ON TABLE sessions_descartadas IS
  'Archivo de sesiones removidas de la tabla activa. Restaurables vía INSERT INTO sessions SELECT * FROM sessions_descartadas ON CONFLICT (id) DO NOTHING.';

COMMIT; -- confirma la migración 044_sessions_descartadas.sql


-- ############################################################
-- ## Migración: 045_oss_security_hardening.sql
-- ############################################################

-- ============================================================
-- Migration 045: Endurecimiento de seguridad (versión open source)
-- Consultorio Abierto — Sistema Digital Integral
--
-- Resumen de bloques (cada uno explica el problema que corrige):
--   0. Valor 'cancel' en el enum audit_action (lo usaba la app y fallaba)
--   1. Helpers de autorización (is_active_superadmin, current_therapist_id)
--   2. Funciones SECURITY DEFINER: verificación de quién llama,
--      search_path fijo y EXECUTE revocado a quien no debe llamarlas (C1)
--   3. profiles: lxs usuarixs solo pueden editar columnas inofensivas (C2)
--   4. Storage: buckets privados y políticas por carpeta dueña (H1, H2)
--   5. Terapeutas públicos: vista con columnas públicas (H3)
--   6. audit_log: record_id como texto e INSERT solo vía service role (M4)
--   7. sessions_descartadas: solo accesible con service role
--
-- Supabase ejecuta cada migración dentro de una transacción.
-- ============================================================

-- ------------------------------------------------------------
-- 0. audit_action: la app registra acciones 'cancel' (cancelar
--    solicitudes) pero el enum no tenía ese valor, así que esos
--    INSERT fallaban en silencio. Se agrega el valor.
-- ------------------------------------------------------------
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'cancel';

-- ------------------------------------------------------------
-- 1. Helpers de autorización
--    SECURITY DEFINER para poder leer profiles desde políticas RLS
--    sin recursión. search_path fijo para que nadie pueda "secuestrar"
--    nombres de tablas creando objetos en otro esquema.
-- ------------------------------------------------------------

-- ¿Quien llama es un superadmin activo?
CREATE OR REPLACE FUNCTION public.is_active_superadmin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
  );
$$;

-- therapist_id de quien llama, solo si es terapeuta (rol admin) activo.
-- Se usa en las políticas de Storage para limitar a "su carpeta".
CREATE OR REPLACE FUNCTION public.current_therapist_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT therapist_id FROM public.profiles
  WHERE user_id = auth.uid() AND role = 'admin' AND is_active = true;
$$;

REVOKE EXECUTE ON FUNCTION public.is_active_superadmin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.current_therapist_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_superadmin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_therapist_id() TO authenticated, service_role;

-- ------------------------------------------------------------
-- 2. Funciones SECURITY DEFINER existentes (C1)
-- ------------------------------------------------------------

-- 2a. Helpers de 003: solo fijar search_path y cerrar a anon.
--     Los usan las políticas RLS de usuarios autenticados.
ALTER FUNCTION public.get_user_role() SET search_path = public, pg_temp;
ALTER FUNCTION public.get_therapist_id_for_user(uuid) SET search_path = public, pg_temp;
REVOKE EXECUTE ON FUNCTION public.get_user_role() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_therapist_id_for_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_therapist_id_for_user(uuid) TO authenticated, service_role;

-- 2b. safe_change_role: antes CUALQUIER usuarix (incluso anon) podía
--     llamarla y volverse superadmin. Ahora:
--       - solo un superadmin activo (o el service role) puede llamarla
--       - nadie puede cambiar su propio rol
--       - se conserva la protección del "último superadmin activo"
--     La firma no cambia: (target_user_id uuid, new_role user_role).
CREATE OR REPLACE FUNCTION public.safe_change_role(
  target_user_id  uuid,
  new_role        user_role
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_current_role          user_role;
  v_actor_role            text;
  active_superadmin_count int;
BEGIN
  -- Verificación de quién llama
  IF NOT (coalesce(auth.role(), '') = 'service_role' OR public.is_active_superadmin()) THEN
    RAISE EXCEPTION 'No autorizado para cambiar roles.' USING ERRCODE = '42501';
  END IF;

  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'No puedes cambiar tu propio rol.' USING ERRCODE = '42501';
  END IF;

  -- Bloquea las filas de superadmins para evitar carreras entre dos cambios simultáneos
  PERFORM 1 FROM profiles WHERE role = 'superadmin' FOR UPDATE;

  SELECT role INTO v_current_role FROM profiles WHERE user_id = target_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado con id %', target_user_id;
  END IF;

  -- No se puede dejar el sistema sin superadmins activos
  IF v_current_role = 'superadmin' AND new_role <> 'superadmin' THEN
    SELECT COUNT(*) INTO active_superadmin_count
    FROM profiles
    WHERE role = 'superadmin' AND is_active = true AND user_id <> target_user_id;

    IF active_superadmin_count = 0 THEN
      RAISE EXCEPTION 'No se puede quitar el rol al único superadmin activo.';
    END IF;
  END IF;

  UPDATE profiles SET role = new_role WHERE user_id = target_user_id;

  -- Auditoría: el actor es quien llama (auth.uid()), no un parámetro
  SELECT role::text INTO v_actor_role FROM profiles WHERE user_id = auth.uid();
  INSERT INTO audit_log (
    table_name, record_id, action,
    changed_by_user_id, changed_by_role,
    payload_before, payload_after
  ) VALUES (
    'profiles', target_user_id::text, 'role_change',
    auth.uid(), coalesce(v_actor_role, auth.role()),
    jsonb_build_object('role', v_current_role),
    jsonb_build_object('role', new_role)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.safe_change_role(uuid, user_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.safe_change_role(uuid, user_role) TO authenticated, service_role;

-- 2c. approve_patient_discharge (versión final de 028) y
--     approve_reschedule_permanent (versión final de 030).
--     La app web aplica estas aprobaciones en TypeScript y hoy no las
--     llama, pero se conservan para integraciones. Cambios:
--       - solo superadmin activo o service role
--       - el revisor es auth.uid(); el parámetro reviewer_user_id solo
--         se usa cuando llama el service role (no hay usuarix en sesión)
CREATE OR REPLACE FUNCTION public.approve_patient_discharge(
  approval_id         uuid,
  reviewer_user_id    uuid,
  reviewer_notes_text text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_approval      pending_approvals%ROWTYPE;
  v_patient_id    uuid;
  v_now           timestamptz := now();
BEGIN
  IF NOT (coalesce(auth.role(), '') = 'service_role' OR public.is_active_superadmin()) THEN
    RAISE EXCEPTION 'No autorizado.' USING ERRCODE = '42501';
  END IF;
  -- Con sesión de usuarix, el revisor siempre es quien llama
  reviewer_user_id := coalesce(auth.uid(), reviewer_user_id);

  SELECT * INTO v_approval FROM pending_approvals WHERE id = approval_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Aprobación no encontrada: %', approval_id;
  END IF;
  IF v_approval.status <> 'pending' THEN
    RAISE EXCEPTION 'La aprobación % ya fue procesada (estado: %)', approval_id, v_approval.status;
  END IF;
  IF v_approval.type <> 'patient_discharge' THEN
    RAISE EXCEPTION 'Esta función solo maneja altas de paciente, no tipo %', v_approval.type;
  END IF;

  v_patient_id := v_approval.patient_id;

  UPDATE pending_approvals
  SET status = 'approved', reviewer_notes = reviewer_notes_text,
      reviewed_by_user_id = reviewer_user_id, reviewed_at = v_now
  WHERE id = approval_id;

  UPDATE patients SET status = 'discharged', discharged_at = v_now WHERE id = v_patient_id;

  UPDATE sessions
  SET status = 'cancelled_free', cancelled_at = v_now, cancelled_reason = 'Alta de paciente aprobada'
  WHERE patient_id = v_patient_id
    AND scheduled_at > v_now
    AND status NOT IN ('cancelled', 'cancelled_free', 'cancelled_billed', 'attended', 'no_show');

  UPDATE recurrence_schedules SET is_active = false, ended_at = v_now::date
  WHERE patient_id = v_patient_id AND is_active = true;

  INSERT INTO audit_log (
    table_name, record_id, action, changed_by_user_id, changed_by_role,
    payload_before, payload_after
  ) VALUES (
    'patients', v_patient_id::text, 'approve', reviewer_user_id, 'superadmin',
    jsonb_build_object('status', 'active'),
    jsonb_build_object('status', 'discharged', 'discharged_at', v_now)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_reschedule_permanent(
  approval_id         uuid,
  reviewer_user_id    uuid,
  reviewer_notes_text text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
  IF NOT (coalesce(auth.role(), '') = 'service_role' OR public.is_active_superadmin()) THEN
    RAISE EXCEPTION 'No autorizado.' USING ERRCODE = '42501';
  END IF;
  reviewer_user_id := coalesce(auth.uid(), reviewer_user_id);

  SELECT * INTO v_approval FROM pending_approvals WHERE id = approval_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Aprobación no encontrada: %', approval_id;
  END IF;
  IF v_approval.status <> 'pending' THEN
    RAISE EXCEPTION 'La aprobación % ya fue procesada (estado: %)', approval_id, v_approval.status;
  END IF;
  IF v_approval.type <> 'reschedule_permanent' THEN
    RAISE EXCEPTION 'Esta función solo maneja reagendas permanentes, no tipo %', v_approval.type;
  END IF;

  v_patient_id := v_approval.patient_id;
  v_new_day  := (v_approval.payload_requested->>'day_of_week')::int;
  v_new_time := (v_approval.payload_requested->>'time_of_day')::time;

  SELECT * INTO v_old_recurrence FROM recurrence_schedules
  WHERE patient_id = v_patient_id AND is_active = true;
  IF NOT FOUND THEN
    SELECT therapist_id INTO v_therapist_id FROM patients WHERE id = v_patient_id;
  ELSE
    v_therapist_id := v_old_recurrence.therapist_id;
  END IF;

  UPDATE pending_approvals
  SET status = 'approved', reviewer_notes = reviewer_notes_text,
      reviewed_by_user_id = reviewer_user_id, reviewed_at = v_now
  WHERE id = approval_id;

  UPDATE recurrence_schedules
  SET is_active = false, series_status = 'cancelled', ended_at = v_now::date
  WHERE patient_id = v_patient_id AND is_active = true;

  INSERT INTO recurrence_schedules (
    patient_id, therapist_id, day_of_week, time_of_day, is_active, started_at,
    interval_weeks, total_instances
  ) VALUES (
    v_patient_id, v_therapist_id, v_new_day, v_new_time, true, v_now::date,
    COALESCE(v_old_recurrence.interval_weeks, 1), COALESCE(v_old_recurrence.total_instances, 52)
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
    original_scheduled_at   = scheduled_at,
    recurrence_group_id     = CASE WHEN recurrence_group_id IS NOT NULL THEN v_new_recur_id ELSE NULL END
  WHERE patient_id   = v_patient_id
    AND scheduled_at > v_now
    AND status NOT IN ('cancelled', 'cancelled_free', 'cancelled_billed', 'attended', 'no_show');

  INSERT INTO audit_log (
    table_name, record_id, action, changed_by_user_id, changed_by_role,
    payload_before, payload_after
  ) VALUES (
    'recurrence_schedules', v_new_recur_id::text, 'approve', reviewer_user_id, 'superadmin',
    v_approval.payload_before, v_approval.payload_requested
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.approve_patient_discharge(uuid, uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.approve_reschedule_permanent(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_patient_discharge(uuid, uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.approve_reschedule_permanent(uuid, uuid, text) TO authenticated, service_role;

-- 2d. expire_pending_approvals: pensada para pg_cron / tareas del servidor.
--     Nadie desde el navegador debe poder dispararla.
ALTER FUNCTION public.expire_pending_approvals() SET search_path = public, pg_temp;
REVOKE EXECUTE ON FUNCTION public.expire_pending_approvals() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_pending_approvals() TO service_role;

-- 2e. Función de trigger: no se llama directamente (los triggers no
--     revisan EXECUTE al dispararse), así que se cierra a todos.
ALTER FUNCTION public.cancel_approval_if_session_cancelled() SET search_path = public, pg_temp;
REVOKE EXECUTE ON FUNCTION public.cancel_approval_if_session_cancelled() FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------
-- 3. profiles (C2)
--    La política "profiles_own_update" permitía que cada usuarix
--    cambiara en su propia fila therapist_id, is_active,
--    must_change_password, email, username, etc. Se usan privilegios
--    por columna: el rol authenticated solo puede actualizar columnas
--    inofensivas. Todo cambio administrativo (rol, activo, email,
--    therapist_id, must_change_password) lo hace el servidor con el
--    service role, después de validar permisos en la API.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_own_update" ON public.profiles;

REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (full_name, phone, last_seen_at) ON public.profiles TO authenticated;

CREATE POLICY "profiles_own_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ------------------------------------------------------------
-- 4. Storage (H1, H2)
--    Antes: 'payment-receipts' y 'therapist-docs' eran públicos (cualquiera
--    con la URL veía comprobantes y documentos) y cualquier usuarix
--    autenticadx podía leer todos los documentos de terapeutas.
--    Ahora: buckets privados; la app sirve URLs firmadas de corta
--    duración tras validar permisos. Convención de carpetas:
--      payment-receipts/<therapist_id>/...   (subidas del bot: <patient_id>/...)
--      therapist-docs/<therapist_id>/...
--      patient-documents/<patient_id>/...
--    Límite de tamaño: 4 MB (igual que la validación del servidor).
-- ------------------------------------------------------------
UPDATE storage.buckets
SET public = false, file_size_limit = 4194304
WHERE id IN ('payment-receipts', 'therapist-docs');

-- Bucket único para documentos de pacientes (antes había dos nombres:
-- 'patient-docs' en la web y 'patient-documents' en el bot).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'patient-documents', 'patient-documents', false, 4194304,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 4194304;

-- Políticas antiguas demasiado abiertas
DROP POLICY IF EXISTS "public_receipts_read" ON storage.objects;
DROP POLICY IF EXISTS "therapist_docs_read_own" ON storage.objects;
DROP POLICY IF EXISTS "therapist_docs_upload_signed" ON storage.objects;
-- (se conservan superadmin_receipts_all y superadmin_therapist_docs_all)

-- payment-receipts: cada terapeuta solo su carpeta
CREATE POLICY "receipts_therapist_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'payment-receipts'
         AND (storage.foldername(name))[1] = public.current_therapist_id()::text);

CREATE POLICY "receipts_therapist_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'payment-receipts'
              AND (storage.foldername(name))[1] = public.current_therapist_id()::text);

-- therapist-docs: cada terapeuta lee y sube (versión firmada) solo en su carpeta
CREATE POLICY "therapist_docs_select_own_folder" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'therapist-docs'
         AND (storage.foldername(name))[1] = public.current_therapist_id()::text);

CREATE POLICY "therapist_docs_insert_own_folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'therapist-docs'
              AND (storage.foldername(name))[1] = public.current_therapist_id()::text);

CREATE POLICY "therapist_docs_update_own_folder" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'therapist-docs'
         AND (storage.foldername(name))[1] = public.current_therapist_id()::text)
  WITH CHECK (bucket_id = 'therapist-docs'
              AND (storage.foldername(name))[1] = public.current_therapist_id()::text);

-- patient-documents: superadmin todo; terapeuta solo carpetas de sus pacientes
CREATE POLICY "patient_documents_superadmin_all" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'patient-documents' AND public.is_active_superadmin())
  WITH CHECK (bucket_id = 'patient-documents' AND public.is_active_superadmin());

CREATE POLICY "patient_documents_therapist_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'patient-documents'
         AND (storage.foldername(name))[1] IN (
           SELECT id::text FROM public.patients WHERE therapist_id = public.current_therapist_id()
         ));

CREATE POLICY "patient_documents_therapist_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'patient-documents'
              AND (storage.foldername(name))[1] IN (
                SELECT id::text FROM public.patients WHERE therapist_id = public.current_therapist_id()
              ));

-- NOTA para instalaciones existentes: si ya tienes archivos en un bucket
-- 'patient-docs', cópialos a 'patient-documents' con la API de Storage
-- (mover filas de storage.objects no mueve los archivos físicos).
-- La app intenta leer del bucket antiguo como respaldo.

-- ------------------------------------------------------------
-- 5. Terapeutas públicos (H3)
--    La política anon sobre therapists exponía todas las columnas
--    (email, whatsapp, user_id, calendar_id). Ahora anon no lee la
--    tabla base; lee una vista con solo columnas públicas.
--    La vista corre con los permisos de su dueño (sin security_invoker),
--    por eso el filtro is_public/status va dentro de la vista.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "therapists_anon_public" ON public.therapists;
REVOKE ALL ON public.therapists FROM anon;

CREATE OR REPLACE VIEW public.public_therapists AS
  SELECT id, full_name, preferred_name, cedula, photo_url, specialties,
         bio_short, schedule_days, color_hex
  FROM public.therapists
  WHERE is_public = true AND status = 'active';

REVOKE ALL ON public.public_therapists FROM PUBLIC;
GRANT SELECT ON public.public_therapists TO anon, authenticated, service_role;

-- ------------------------------------------------------------
-- 6. audit_log (M4)
--    record_id era uuid, pero la app registra también usernames,
--    teléfonos y claves de configuración: esos INSERT fallaban en
--    silencio. Se cambia a text.
--    Además cualquier usuarix autenticadx podía insertar registros
--    falsos (WITH CHECK (true)). Ahora solo escriben el service role
--    (la app, vía createAdminClient) y las funciones SECURITY DEFINER.
-- ------------------------------------------------------------
ALTER TABLE public.audit_log ALTER COLUMN record_id TYPE text USING record_id::text;

DROP POLICY IF EXISTS "audit_log_authenticated_insert" ON public.audit_log;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.audit_log FROM anon, authenticated;

-- ------------------------------------------------------------
-- 7. sessions_descartadas (044): tabla de archivo creada sin RLS,
--    por lo que era legible vía API con la anon key. Solo service role.
-- ------------------------------------------------------------
ALTER TABLE public.sessions_descartadas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sessions_descartadas FROM anon, authenticated;

COMMIT; -- confirma la migración 045_oss_security_hardening.sql


-- ############################################################
-- ## Migración: 046_auditoria_privacidad_rendimiento.sql
-- ############################################################

-- ============================================================
-- Migración 046 — Hallazgos de la auditoría de diciembre 2026
--
-- 1. La vista pública de terapeutas ya no se puede escribir.
-- 2. Una cuenta desactivada pierde sus permisos en la base de datos
--    (antes los conservaba si llamaba a la API de Supabase directo).
-- 3. Consentimiento del aviso de privacidad en las solicitudes y
--    registro en bitácora de cada exportación a CSV.
-- 4. Índices: los que faltaban en llaves foráneas que se consultan
--    seguido, y uno duplicado que solo hacía más lentas las escrituras.
--
-- Todo es reversible; al final de cada sección está cómo deshacerla.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. public_therapists (creada en 045) es una vista "simple", y en
--    Postgres las vistas simples se pueden actualizar. Como la vista se
--    ejecuta con los permisos de su dueño, se saltaba el RLS de
--    therapists: con la llave pública cualquiera podía hacer
--    UPDATE/INSERT/DELETE sobre terapeutas a través de la vista.
--    Supabase da ALL por defecto a anon/authenticated en objetos nuevos,
--    por eso el REVOKE ... FROM PUBLIC de la 045 no bastaba.
--    Deshacer: GRANT INSERT, UPDATE, DELETE ON public.public_therapists TO anon, authenticated;
-- ------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.public_therapists FROM anon, authenticated;
GRANT SELECT ON public.public_therapists TO anon, authenticated;
-- security_barrier evita que una función en un WHERE externo "vea"
-- filas que el filtro de la vista debería ocultar.
ALTER VIEW public.public_therapists SET (security_barrier = true);

-- ------------------------------------------------------------
-- 2. get_user_role() y get_therapist_id_for_user() devolvían el rol y el
--    terapeuta aunque la cuenta estuviera desactivada (is_active = false).
--    Todas las políticas RLS dependen de estas funciones, así que una
--    cuenta dada de baja seguía leyendo pacientes y notas con su token.
--    Ahora devuelven NULL si la cuenta no está activa, y NULL no
--    coincide con ningún rol en las políticas.
--    Deshacer: volver a la versión de 003 (sin "AND is_active").
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
  SELECT role FROM profiles WHERE user_id = auth.uid() AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.get_therapist_id_for_user(user_uuid uuid)
RETURNS uuid
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
  SELECT therapist_id FROM profiles WHERE user_id = user_uuid AND is_active = true;
$$;

-- ------------------------------------------------------------
-- 3. Consentimiento del aviso de privacidad (LFPDPPP, art. 9: los datos
--    de salud requieren consentimiento expreso y por escrito).
--    La API de /solicitud guarda aquí la fecha en que la persona marcó
--    la casilla. Las solicitudes anteriores quedan en NULL.
--    Deshacer: ALTER TABLE intake_submissions DROP COLUMN privacy_consent_at;
-- ------------------------------------------------------------
ALTER TABLE public.intake_submissions
  ADD COLUMN IF NOT EXISTS privacy_consent_at timestamptz;

COMMENT ON COLUMN public.intake_submissions.privacy_consent_at IS
  'Fecha en que la persona aceptó el aviso de privacidad en el formulario público.';

-- ------------------------------------------------------------
-- 3b. Nueva acción de bitácora 'export': cada descarga de CSV con datos
--     personales queda registrada (quién, cuándo, qué entidad).
--     (Un valor de enum no se puede quitar; si no se usa, no estorba.)
-- ------------------------------------------------------------
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'export';

-- ------------------------------------------------------------
-- 4. Índices.
--    patients.phone ya tiene un índice único (patients_phone_key), así que
--    idx_patients_phone era una copia que solo cuesta en cada escritura.
--    Las llaves foráneas sin índice hacen lentos los JOIN y los borrados
--    en cascada cuando las tablas crecen.
--    Deshacer: DROP INDEX de cada uno / CREATE INDEX idx_patients_phone ON patients(phone);
-- ------------------------------------------------------------
DROP INDEX IF EXISTS public.idx_patients_phone;

CREATE INDEX IF NOT EXISTS idx_payments_session_id          ON public.payments(session_id);
CREATE INDEX IF NOT EXISTS idx_payments_therapist_id        ON public.payments(therapist_id);
CREATE INDEX IF NOT EXISTS idx_recurrence_therapist_id      ON public.recurrence_schedules(therapist_id);
CREATE INDEX IF NOT EXISTS idx_profiles_therapist_id        ON public.profiles(therapist_id);
CREATE INDEX IF NOT EXISTS idx_pending_approvals_patient_id ON public.pending_approvals(patient_id);
CREATE INDEX IF NOT EXISTS idx_pending_approvals_session_id ON public.pending_approvals(session_id);
CREATE INDEX IF NOT EXISTS idx_bot_sessions_patient_id      ON public.bot_sessions(patient_id);
CREATE INDEX IF NOT EXISTS idx_intake_patient_id            ON public.intake_submissions(patient_id);

COMMIT;

COMMIT; -- confirma la migración 046_auditoria_privacidad_rendimiento.sql


-- ############################################################
-- ## Migración: 047_verificacion_dos_pasos.sql
-- ############################################################

-- ============================================================
-- Migración 047 — Verificación en dos pasos (TOTP) opcional
--
-- Supabase incluye TOTP gratis en todos los planes. La app permite que
-- cada persona la active en /seguridad. Esta migración hace que la base
-- de datos la exija: si una cuenta tiene un factor TOTP verificado, su
-- sesión solo ve y cambia datos después de escribir el código
-- (nivel "aal2" en el JWT). Las cuentas sin factor no cambian nada.
--
-- Sin esta capa, alguien con la contraseña podría saltarse la pantalla
-- de código llamando a la API de Supabase directo con la llave pública.
--
-- Cada tabla NUEVA con RLS debe recibir la misma política; la prueba
-- 7 de supabase/tests/rls_test.sql falla si a alguna le falta.
--
-- Deshacer (todo):
--   DO $$ DECLARE t record; BEGIN
--     FOR t IN SELECT schemaname, tablename FROM pg_policies WHERE policyname = 'requiere_dos_pasos'
--     LOOP EXECUTE format('DROP POLICY requiere_dos_pasos ON %I.%I', t.schemaname, t.tablename); END LOOP;
--   END $$;
--   y volver a crear get_user_role, is_active_superadmin y current_therapist_id
--   como estaban en 045/046 (sin "AND public.mfa_cumplido()").
-- ============================================================

BEGIN;

-- ¿La sesión actual cumple con la verificación en dos pasos?
-- Verdadero si ya escribió el código (aal2) o si la cuenta no tiene
-- ningún factor verificado. SECURITY DEFINER para poder leer
-- auth.mfa_factors sin dar permisos sobre esa tabla.
CREATE OR REPLACE FUNCTION public.mfa_cumplido()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      OR NOT EXISTS (
        SELECT 1 FROM auth.mfa_factors f
        WHERE f.user_id = auth.uid() AND f.status::text = 'verified'
      );
$$;
REVOKE EXECUTE ON FUNCTION public.mfa_cumplido() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mfa_cumplido() TO authenticated, service_role;

-- 1. Política restrictiva en todas las tablas con RLS de public y en
--    Storage. "AS RESTRICTIVE" se suma (AND) a las políticas existentes:
--    no da permisos nuevos, solo puede quitar.
DO $$
DECLARE t record;
BEGIN
  FOR t IN
    SELECT n.nspname AS esquema, c.relname AS tabla
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'r' AND c.relrowsecurity
      AND (n.nspname = 'public' OR (n.nspname = 'storage' AND c.relname = 'objects'))
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS requiere_dos_pasos ON %I.%I', t.esquema, t.tabla);
    EXECUTE format(
      'CREATE POLICY requiere_dos_pasos ON %I.%I AS RESTRICTIVE FOR ALL TO authenticated
         USING ((SELECT public.mfa_cumplido())) WITH CHECK ((SELECT public.mfa_cumplido()))',
      t.esquema, t.tabla);
  END LOOP;
END $$;

-- 2. Las funciones SECURITY DEFINER que deciden permisos también lo
--    exigen, para que las RPC (aprobar, cambiar rol) no lo salten.
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
  SELECT role FROM profiles
  WHERE user_id = auth.uid() AND is_active = true AND public.mfa_cumplido();
$$;

CREATE OR REPLACE FUNCTION public.is_active_superadmin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
  ) AND public.mfa_cumplido();
$$;

CREATE OR REPLACE FUNCTION public.current_therapist_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT therapist_id FROM public.profiles
  WHERE user_id = auth.uid() AND role = 'admin' AND is_active = true
    AND public.mfa_cumplido();
$$;

COMMIT;

COMMIT; -- confirma la migración 047_verificacion_dos_pasos.sql


-- ############################################################
-- ## Migración: 048_pagos_en_linea_y_menores.sql
-- ############################################################

-- ============================================================
-- Migración 048 — Cobros en línea (opcionales) y datos de tutor
--
-- 1. cobros_en_linea: cada liga de pago que se genera para una persona
--    atendida (Stripe o Mercado Pago). El pago real se registra en
--    `payments` con la regla central (lib/domain/pagos.ts) SOLO cuando
--    el proveedor avisa que se pagó; esta tabla guarda la liga y su
--    estado para no registrar dos veces el mismo pago (idempotencia).
--    Las escrituras las hace el servidor con la llave de servicio
--    después de revisar permisos; por eso aquí solo hay políticas de
--    lectura.
-- 2. intake_submissions: nombre, teléfono y consentimiento de la madre,
--    padre o tutor cuando la solicitud es de una persona menor de edad.
--    Solo se usan si la instalación acepta menores en línea
--    (NEXT_PUBLIC_ACEPTA_MENORES=true; por defecto NO).
--
-- Deshacer:
--   DROP TABLE IF EXISTS public.cobros_en_linea;
--   ALTER TABLE public.intake_submissions
--     DROP COLUMN IF EXISTS guardian_name,
--     DROP COLUMN IF EXISTS guardian_phone,
--     DROP COLUMN IF EXISTS guardian_consent_at;
-- ============================================================

BEGIN;

-- 1. Cobros en línea ------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cobros_en_linea (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id    uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  -- Profesional que recibe el pago (para el reparto y para que lo vea)
  therapist_id  uuid NOT NULL REFERENCES public.therapists(id) ON DELETE RESTRICT,
  -- Sesión que se cobra (opcional: también se puede cobrar un adelanto)
  session_id    uuid REFERENCES public.sessions(id) ON DELETE SET NULL,
  amount        numeric(10,2) NOT NULL CHECK (amount > 0 AND amount <= 50000),
  currency      text NOT NULL DEFAULT 'MXN' CHECK (currency ~ '^[A-Z]{3}$'),
  proveedor     text NOT NULL CHECK (proveedor IN ('stripe', 'mercadopago')),
  -- Id del cobro en el proveedor (Checkout Session o preferencia)
  id_externo    text,
  -- Id del pago confirmado en el proveedor (para no registrarlo dos veces)
  id_pago_externo text UNIQUE,
  url           text,
  estado        text NOT NULL DEFAULT 'pendiente'
                CHECK (estado IN ('pendiente', 'pagado', 'fallido', 'cancelado')),
  -- Renglón de payments que se creó al confirmarse el pago
  payment_id    uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  created_by    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cobros_en_linea_patient   ON public.cobros_en_linea(patient_id);
CREATE INDEX IF NOT EXISTS idx_cobros_en_linea_therapist ON public.cobros_en_linea(therapist_id);
CREATE INDEX IF NOT EXISTS idx_cobros_en_linea_session   ON public.cobros_en_linea(session_id);
CREATE INDEX IF NOT EXISTS idx_cobros_en_linea_payment   ON public.cobros_en_linea(payment_id);
CREATE INDEX IF NOT EXISTS idx_cobros_en_linea_created   ON public.cobros_en_linea(created_by);

ALTER TABLE public.cobros_en_linea ENABLE ROW LEVEL SECURITY;

-- Lectura: coordinación (superadmin) y lectura ven todo; cada profesional
-- ve solo sus cobros. Nadie escribe con su sesión: lo hace el servidor.
DROP POLICY IF EXISTS cobros_lectura_coordinacion ON public.cobros_en_linea;
CREATE POLICY cobros_lectura_coordinacion ON public.cobros_en_linea
  FOR SELECT TO authenticated
  USING ((SELECT public.get_user_role()) IN ('superadmin', 'readonly'));

DROP POLICY IF EXISTS cobros_lectura_profesional ON public.cobros_en_linea;
CREATE POLICY cobros_lectura_profesional ON public.cobros_en_linea
  FOR SELECT TO authenticated
  USING (therapist_id = (SELECT public.current_therapist_id()));

-- Igual que todas las tablas con RLS (migración 047): si la cuenta tiene
-- verificación en dos pasos, necesita haber escrito el código.
DROP POLICY IF EXISTS requiere_dos_pasos ON public.cobros_en_linea;
CREATE POLICY requiere_dos_pasos ON public.cobros_en_linea
  AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.mfa_cumplido())) WITH CHECK ((SELECT public.mfa_cumplido()));

REVOKE ALL ON public.cobros_en_linea FROM anon;
GRANT SELECT ON public.cobros_en_linea TO authenticated;

-- 2. Datos de tutor en solicitudes -----------------------------------
ALTER TABLE public.intake_submissions
  ADD COLUMN IF NOT EXISTS guardian_name text CHECK (char_length(guardian_name) <= 160),
  ADD COLUMN IF NOT EXISTS guardian_phone text CHECK (char_length(guardian_phone) <= 30),
  ADD COLUMN IF NOT EXISTS guardian_consent_at timestamptz;

COMMENT ON COLUMN public.intake_submissions.guardian_consent_at IS
  'Cuándo la madre, padre o tutor aceptó el aviso de privacidad (solo solicitudes de menores, si la instalación las acepta).';

COMMIT;

COMMIT; -- confirma la migración 048_pagos_en_linea_y_menores.sql


-- ############################################################
-- ## Migración: 049_apariencia.sql
-- ############################################################

-- ============================================================
-- Migración 049 — Apariencia del sitio (Panel → Apariencia)
--
-- La apariencia (colores, fuentes, esquinas y orden de las secciones
-- de inicio) se guarda en system_config con la llave 'apariencia'.
-- El sitio público la lee sin sesión, así que anon necesita leer
-- ESA llave y ninguna otra: el resto de system_config son reglas
-- internas (porcentajes, plazos) que siguen solo para usuarios con sesión.
-- Escribirla sigue siendo solo de superadmin (política superadmin_write de 025).
--
-- Deshacer:
--   DROP POLICY IF EXISTS "anon_lee_apariencia" ON public.system_config;
--   REVOKE SELECT ON public.system_config FROM anon;
--   DELETE FROM public.system_config WHERE key = 'apariencia';
-- ============================================================

BEGIN;

GRANT SELECT ON public.system_config TO anon;

DROP POLICY IF EXISTS "anon_lee_apariencia" ON public.system_config;
CREATE POLICY "anon_lee_apariencia" ON public.system_config
  FOR SELECT TO anon
  USING (key = 'apariencia');

COMMIT;

COMMIT; -- confirma la migración 049_apariencia.sql


-- ############################################################
-- ## Migración: 050_ficha_solo_coordinacion.sql
-- ############################################################

-- ============================================================
-- Migration 050: la cuota y los datos de la ficha solo los cambia coordinación
-- Consultorio Abierto — Sistema Digital Integral
--
-- El problema: la app ya obliga a que una profesional PIDA los cambios
-- (cuota, estado, asignación) y coordinación los apruebe. Pero la política
-- "patients_admin_own" (003) era FOR ALL: con su propia sesión y la llave
-- pública, una profesional podía saltarse la app y escribir directo en la
-- base (cambiar la cuota, crear o borrar fichas).
--
-- Ahora la base cumple la misma regla que la API (api/patients/[id]):
--   - la profesional ve y actualiza solo a sus personas atendidas
--   - de la ficha solo puede cambiar therapist_notes y onboarding_completed
--   - no crea ni borra fichas (eso lo hacen coordinación o el servidor)
--
-- Deshacer:
--   DROP TRIGGER IF EXISTS proteger_ficha ON public.patients;
--   DROP FUNCTION IF EXISTS public.proteger_ficha();
--   y volver a crear "patients_admin_own" como en 003.
-- ============================================================

BEGIN;

-- 1. En lugar de FOR ALL: solo leer y actualizar lo propio
DROP POLICY IF EXISTS "patients_admin_own" ON public.patients;
DROP POLICY IF EXISTS "patients_admin_select_own" ON public.patients;
DROP POLICY IF EXISTS "patients_admin_update_own" ON public.patients;

CREATE POLICY "patients_admin_select_own" ON public.patients
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

CREATE POLICY "patients_admin_update_own" ON public.patients
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()))
  WITH CHECK (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

-- 2. RLS decide qué filas; este trigger decide qué columnas. Los permisos por
--    columna no sirven aquí porque coordinación y profesionales comparten el
--    rol "authenticated" de Postgres.
--    Se compara la ficha completa menos lo permitido: así una columna nueva
--    queda protegida sin tener que acordarse de agregarla.
--    is_free_tier y display_id son columnas GENERATED: en un trigger BEFORE
--    todavía no tienen valor, por eso no se comparan (cambian solas con la
--    cuota y el folio, que sí se comparan). Si agregas otra, súmala aquí.
CREATE OR REPLACE FUNCTION public.proteger_ficha()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  permitidas text[] := ARRAY['therapist_notes', 'onboarding_completed', 'is_free_tier', 'display_id'];
BEGIN
  IF coalesce(auth.role(), '') = 'authenticated'
     AND public.get_user_role() = 'admin'
     AND (to_jsonb(NEW) - permitidas) IS DISTINCT FROM (to_jsonb(OLD) - permitidas) THEN
    RAISE EXCEPTION 'Este cambio lo aprueba coordinación. Envía una solicitud.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.proteger_ficha() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS proteger_ficha ON public.patients;
CREATE TRIGGER proteger_ficha
  BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.proteger_ficha();

COMMIT;

COMMIT; -- confirma la migración 050_ficha_solo_coordinacion.sql


-- ############################################################
-- ## Migración: 051_sesiones_y_pagos_solo_lo_propio.sql
-- ############################################################

-- ============================================================
-- Migration 051: sesiones, series y pagos: la base cumple lo que ya cumple la app
-- Consultorio Abierto — Sistema Digital Integral
--
-- El problema (igual que en la 050): las políticas "*_admin_own" de 003 eran
-- FOR ALL. Con su sesión y la llave pública, una profesional podía escribir
-- directo en la base y mover una cita, editar o borrar un pago ya registrado,
-- o marcar como verificada una transferencia, sin pasar por coordinación.
--
-- Lo que una profesional SÍ hace desde la app, y sigue funcionando:
--   - marcar asistencia o cancelar, y escribir las notas de su sesión
--   - crear y cancelar la serie semanal de una persona que atiende
--   - registrar el efectivo o el comprobante de una sesión suya
--
-- Lo que ya no puede hacer escribiendo directo:
--   - cambiar fecha, duración, sala o persona de una sesión (se solicita)
--   - crear sesiones sueltas (se solicitan) o borrar sesiones y series
--   - editar o borrar pagos, ni dar por verificada una transferencia
--
-- Lo que esta migración NO revisa: el monto y el reparto al registrar un pago.
-- Los calcula la app (lib/domain/pagos.ts), donde vive esa regla; aquí solo se
-- exige que el reparto sume el monto. Coordinación los revisa en Pagos.
--
-- Deshacer: borrar las políticas y el trigger de abajo y volver a crear
-- "sessions_admin_own", "recurrence_admin_own" y "payments_admin_own" (003).
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. Sesiones
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "sessions_admin_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_admin_select_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_admin_insert_serie" ON public.sessions;
DROP POLICY IF EXISTS "sessions_admin_update_own" ON public.sessions;

CREATE POLICY "sessions_admin_select_own" ON public.sessions
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

-- Solo las sesiones de una serie suya, para una persona que ella atiende
CREATE POLICY "sessions_admin_insert_serie" ON public.sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
    AND status = 'scheduled'
    AND EXISTS (
      SELECT 1 FROM public.recurrence_schedules r
      WHERE r.id = sessions.recurrence_group_id
        AND r.patient_id = sessions.patient_id
        AND r.therapist_id = sessions.therapist_id
        AND r.is_active
    )
  );

CREATE POLICY "sessions_admin_update_own" ON public.sessions
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()))
  WITH CHECK (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

-- RLS decide qué filas; el trigger, qué columnas (mismo patrón que proteger_ficha)
CREATE OR REPLACE FUNCTION public.proteger_sesion()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  permitidas text[] := ARRAY[
    'status', 'cancelled_at', 'cancelled_reason', 'late_cancel_charged', 'payment_due',
    'session_notes', 'session_notes_author_id', 'session_notes_updated_at'
  ];
BEGIN
  IF coalesce(auth.role(), '') = 'authenticated'
     AND public.get_user_role() = 'admin'
     AND (to_jsonb(NEW) - permitidas) IS DISTINCT FROM (to_jsonb(OLD) - permitidas) THEN
    RAISE EXCEPTION 'Este cambio lo aprueba coordinación. Envía una solicitud.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.proteger_sesion() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS proteger_sesion ON public.sessions;
CREATE TRIGGER proteger_sesion
  BEFORE UPDATE ON public.sessions
  FOR EACH ROW EXECUTE FUNCTION public.proteger_sesion();

-- ------------------------------------------------------------
-- 2. Series semanales: igual que antes, pero sin borrar y solo de
--    personas que ella atiende
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "recurrence_admin_own" ON public.recurrence_schedules;
DROP POLICY IF EXISTS "recurrence_admin_select_own" ON public.recurrence_schedules;
DROP POLICY IF EXISTS "recurrence_admin_insert_own" ON public.recurrence_schedules;
DROP POLICY IF EXISTS "recurrence_admin_update_own" ON public.recurrence_schedules;

CREATE POLICY "recurrence_admin_select_own" ON public.recurrence_schedules
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

CREATE POLICY "recurrence_admin_insert_own" ON public.recurrence_schedules
  FOR INSERT TO authenticated
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.patients p
      WHERE p.id = recurrence_schedules.patient_id
        AND p.therapist_id = recurrence_schedules.therapist_id
    )
  );

CREATE POLICY "recurrence_admin_update_own" ON public.recurrence_schedules
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()))
  WITH CHECK (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

-- ------------------------------------------------------------
-- 3. Pagos: ver los propios y registrar el de una sesión suya.
--    Sin UPDATE ni DELETE: corregir un pago es de coordinación.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "payments_admin_own" ON public.payments;
DROP POLICY IF EXISTS "payments_admin_select_own" ON public.payments;
DROP POLICY IF EXISTS "payments_admin_insert_sesion" ON public.payments;

CREATE POLICY "payments_admin_select_own" ON public.payments
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

CREATE POLICY "payments_admin_insert_sesion" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
    -- la transferencia la verifica coordinación; el efectivo se declara en persona
    AND (payment_method = 'cash' OR NOT receipt_verified)
    AND abs(coalesce(therapist_share, 0) + coalesce(association_share, 0) - amount) < 0.01
    AND EXISTS (
      SELECT 1 FROM public.sessions s
      WHERE s.id = payments.session_id
        AND s.patient_id = payments.patient_id
        AND s.therapist_id = payments.therapist_id
    )
  );

COMMIT;

COMMIT; -- confirma la migración 051_sesiones_y_pagos_solo_lo_propio.sql


-- ############################################################
-- ## Migración: 052_idioma_por_usuario.sql
-- ############################################################

-- ============================================================
-- Migración 052 — Idioma de cada cuenta e idioma general
--
-- 1. profiles.idioma: el idioma que eligió cada persona. Así la sigue en
--    cualquier equipo (antes solo vivía en una cookie del navegador).
--    NULL = no ha elegido: ve el idioma general.
--    Cada quien cambia el suyo con el selector (la app escribe con la
--    sesión de esa persona, así que pasa por RLS); coordinación puede
--    fijarlo al crear o editar una cuenta (desde el servidor, después de
--    validar que es superadmin).
-- 2. Idioma general de la plataforma: system_config, llave 'idioma_general'
--    (valor JSON de texto, por ejemplo "en"). Lo cambia coordinación en
--    Panel → Configuración; sin la llave se usa la variable
--    IDIOMA_POR_DEFECTO de la instalación. El sitio público lo lee sin
--    sesión, así que anon puede leer ESA llave y ninguna otra (igual que
--    'apariencia' en la 049). Escribirla sigue siendo solo de superadmin
--    (política superadmin_write de 025).
--
-- AL AGREGAR UN IDIOMA a la app (IDIOMAS en web/src/lib/idiomas/nucleo.ts)
-- hay que ampliar la lista del CHECK con una migración nueva. La prueba
-- web/tests/idiomas.test.ts compara esta lista con IDIOMAS y falla si no
-- coinciden.
--
-- Deshacer:
--   DROP POLICY IF EXISTS "anon_lee_idioma_general" ON public.system_config;
--   DELETE FROM public.system_config WHERE key = 'idioma_general';
--   REVOKE UPDATE (idioma) ON public.profiles FROM authenticated;
--   ALTER TABLE public.profiles DROP COLUMN IF EXISTS idioma;
-- ============================================================

BEGIN;

-- 1. Idioma de cada cuenta
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS idioma text NULL
  CONSTRAINT profiles_idioma_valido
  CHECK (idioma IN ('es-MX', 'es-419', 'en', 'en-GB', 'zh-CN', 'ja', 'pt-BR', 'pt-PT', 'de'));

COMMENT ON COLUMN public.profiles.idioma IS
  'Idioma que eligió la persona (NULL = usa el idioma general). Ver migración 052.';

-- Cada quien puede cambiar SU idioma: la política profiles_own_update (045)
-- ya limita el UPDATE a su propia fila; aquí solo se suma la columna a las
-- que el rol authenticated puede escribir (full_name, phone, last_seen_at).
GRANT UPDATE (idioma) ON public.profiles TO authenticated;

-- 2. Idioma general: el sitio público lo lee sin sesión
DROP POLICY IF EXISTS "anon_lee_idioma_general" ON public.system_config;
CREATE POLICY "anon_lee_idioma_general" ON public.system_config
  FOR SELECT TO anon
  USING (key = 'idioma_general');

COMMIT;

COMMIT; -- confirma la migración 052_idioma_por_usuario.sql
