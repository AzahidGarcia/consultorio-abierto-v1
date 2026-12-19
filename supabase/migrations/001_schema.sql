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
