-- ============================================================
-- Migration 006: Security Hardening
-- Consultorio Abierto — Sistema Digital Integral
-- Revokes public EXECUTE on SECURITY DEFINER helper functions.
-- By default Postgres grants EXECUTE to PUBLIC on every new function,
-- meaning the anon role could call get_user_role() directly.
-- These functions are only needed by authenticated users and the bot
-- (service_role), so we lock them down explicitly.
-- ============================================================

BEGIN;

REVOKE EXECUTE ON FUNCTION get_user_role() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION get_therapist_id_for_user(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION get_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION get_therapist_id_for_user(uuid) TO authenticated, service_role;

COMMIT;
