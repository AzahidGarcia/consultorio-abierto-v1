-- Split 'cancelled' into 'cancelled_free' / 'cancelled_billed'.
-- This file ONLY adds enum values. The backfill runs in 028, which must execute
-- in a separate transaction (ADD VALUE is not usable in the same txn where it is created).
--
-- Runner note: Supabase CLI wraps each file in a transaction, so splitting is required.
-- If using the dashboard SQL editor (no implicit transaction), 027 and 028 can also be
-- run sequentially as separate executions.
--
-- ROLLBACK (if no rows have the new values yet):
--   ALTER TABLE sessions ALTER COLUMN status TYPE text;
--   DROP TYPE session_status;
--   CREATE TYPE session_status AS ENUM ('scheduled','confirmed','attended','no_show','cancelled','rescheduled');
--   ALTER TABLE sessions ALTER COLUMN status TYPE session_status USING status::session_status;

ALTER TYPE session_status ADD VALUE IF NOT EXISTS 'cancelled_billed';
ALTER TYPE session_status ADD VALUE IF NOT EXISTS 'cancelled_free';
