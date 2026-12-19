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
