-- Therapist documents: superadmin sends PDFs to therapists for signing

CREATE TABLE IF NOT EXISTS public.therapist_documents (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id    UUID        NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
  title           TEXT        NOT NULL,
  description     TEXT,
  file_path       TEXT        NOT NULL,
  file_name       TEXT        NOT NULL,
  file_size       INTEGER,
  signed_file_path TEXT,
  status          TEXT        NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'signed')),
  sent_by         UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  sent_at         TIMESTAMPTZ DEFAULT NOW(),
  signed_at       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS therapist_documents_therapist_idx ON public.therapist_documents(therapist_id);
CREATE INDEX IF NOT EXISTS therapist_documents_status_idx ON public.therapist_documents(status);

ALTER TABLE public.therapist_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "superadmin_therapist_documents_all"
  ON public.therapist_documents FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true));

CREATE POLICY "therapist_read_own_documents"
  ON public.therapist_documents FOR SELECT TO authenticated
  USING (therapist_id IN (
    SELECT therapist_id FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin' AND is_active = true
  ));

CREATE POLICY "therapist_update_own_documents"
  ON public.therapist_documents FOR UPDATE TO authenticated
  USING (therapist_id IN (
    SELECT therapist_id FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin' AND is_active = true
  ));

-- Storage bucket (20 MB max, PDF only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('therapist-docs', 'therapist-docs', true, 20971520, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "superadmin_therapist_docs_all"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'therapist-docs' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
  ))
  WITH CHECK (bucket_id = 'therapist-docs' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
  ));

CREATE POLICY "therapist_docs_read_own"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'therapist-docs');

CREATE POLICY "therapist_docs_upload_signed"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'therapist-docs' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin' AND is_active = true
  ));
