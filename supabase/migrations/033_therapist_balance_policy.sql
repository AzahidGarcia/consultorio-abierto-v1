-- Migration 033: per-therapist cash balance policy (D1 — Opción A / B por terapeuta)
-- 'arrastrar' (default): negative weekly net carries forward; no deposit required.
-- 'liquidar': therapist is expected to deposit the difference; system tracks settlement state.

CREATE TYPE balance_policy AS ENUM ('arrastrar', 'liquidar');

ALTER TABLE therapists
  ADD COLUMN balance_policy balance_policy NOT NULL DEFAULT 'arrastrar';
