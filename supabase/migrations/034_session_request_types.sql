-- Migration 034: D2 + P2 — new approval types for therapist-initiated sessions and series
-- session_request: admin (terapeuta) requests a single ad-hoc session → created on approve.
-- recurrence_request: admin (terapeuta) requests a weekly series → materializes on approve.

ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'session_request';
ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'recurrence_request';
