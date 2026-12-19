-- Add therapist_notes column for per-session clinical notes
ALTER TABLE patients ADD COLUMN IF NOT EXISTS therapist_notes text;
