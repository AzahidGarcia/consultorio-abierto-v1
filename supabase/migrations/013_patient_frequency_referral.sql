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
