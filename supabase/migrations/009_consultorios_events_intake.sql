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
