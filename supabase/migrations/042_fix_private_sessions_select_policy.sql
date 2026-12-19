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
