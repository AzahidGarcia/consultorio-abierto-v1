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
