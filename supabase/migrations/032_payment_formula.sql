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
