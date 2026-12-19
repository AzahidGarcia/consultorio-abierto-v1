-- 019_session_notes_metadata.sql
-- Add author + timestamp metadata to session_notes
ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS session_notes_author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS session_notes_updated_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS sessions_notes_author_idx
  ON public.sessions (session_notes_author_id)
  WHERE session_notes_author_id IS NOT NULL;
