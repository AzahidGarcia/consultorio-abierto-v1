-- Fix: patient_documents_therapist SELECT policy used therapists.user_id which is NULL
-- for all real therapists. Replace with profiles join (same pattern as INSERT policy).
DROP POLICY IF EXISTS patient_documents_therapist ON patient_documents;

CREATE POLICY patient_documents_therapist ON patient_documents
  FOR SELECT
  TO public
  USING (
    patient_id IN (
      SELECT p.id
      FROM patients p
      JOIN profiles pr ON p.therapist_id = pr.therapist_id
      WHERE pr.user_id = auth.uid()
        AND pr.role = 'admin'
        AND pr.is_active = true
    )
  );
