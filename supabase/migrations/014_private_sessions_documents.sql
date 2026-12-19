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
