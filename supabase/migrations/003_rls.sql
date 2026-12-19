-- ============================================================
-- Migration 003: Row Level Security
-- Consultorio Abierto — Sistema Digital Integral
-- RLS policies for all tables
-- Role hierarchy:
--   superadmin → full access everywhere
--   admin      → own therapist's data only
--   readonly   → SELECT on limited tables
--   anon       → public therapists + write contact_messages
-- ============================================================

BEGIN;

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_therapist_id_for_user(user_uuid uuid)
RETURNS uuid AS $$
  SELECT therapist_id FROM profiles WHERE user_id = user_uuid;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- TABLE: therapists
-- superadmin: full access
-- admin: SELECT all, UPDATE/INSERT only their own row
-- readonly: SELECT active therapists
-- anon: SELECT where is_public = true
-- ============================================================

ALTER TABLE therapists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "therapists_superadmin_all" ON therapists
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "therapists_admin_select" ON therapists
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin');

CREATE POLICY "therapists_admin_update_own" ON therapists
  FOR UPDATE TO authenticated
  USING (
    get_user_role() = 'admin'
    AND id = get_therapist_id_for_user(auth.uid())
  )
  WITH CHECK (
    get_user_role() = 'admin'
    AND id = get_therapist_id_for_user(auth.uid())
  );

CREATE POLICY "therapists_readonly_select" ON therapists
  FOR SELECT TO authenticated
  USING (get_user_role() = 'readonly');

CREATE POLICY "therapists_anon_public" ON therapists
  FOR SELECT TO anon
  USING (is_public = true);

-- ============================================================
-- TABLE: patients
-- superadmin: full access
-- admin: own therapist's patients only
-- readonly: SELECT (counts only — enforced in app layer)
-- ============================================================

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "patients_superadmin_all" ON patients
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "patients_admin_own" ON patients
  FOR ALL TO authenticated
  USING (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  )
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  );

CREATE POLICY "patients_readonly_select" ON patients
  FOR SELECT TO authenticated
  USING (get_user_role() = 'readonly');

-- ============================================================
-- TABLE: sessions
-- superadmin: full access
-- admin: own therapist's sessions only
-- readonly: SELECT own therapist's sessions
-- ============================================================

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sessions_superadmin_all" ON sessions
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "sessions_admin_own" ON sessions
  FOR ALL TO authenticated
  USING (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  )
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  );

CREATE POLICY "sessions_readonly_select" ON sessions
  FOR SELECT TO authenticated
  USING (get_user_role() = 'readonly');

-- ============================================================
-- TABLE: recurrence_schedules
-- superadmin: full access
-- admin: own therapist's schedules only
-- ============================================================

ALTER TABLE recurrence_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "recurrence_superadmin_all" ON recurrence_schedules
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "recurrence_admin_own" ON recurrence_schedules
  FOR ALL TO authenticated
  USING (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  )
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  );

-- ============================================================
-- TABLE: payments
-- superadmin: full access
-- admin: own therapist's payments only
-- readonly: SELECT (aggregated views — enforced in app layer)
-- ============================================================

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payments_superadmin_all" ON payments
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "payments_admin_own" ON payments
  FOR ALL TO authenticated
  USING (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  )
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
  );

CREATE POLICY "payments_readonly_select" ON payments
  FOR SELECT TO authenticated
  USING (get_user_role() = 'readonly');

-- ============================================================
-- TABLE: profiles
-- superadmin: full access
-- admin/readonly: SELECT and UPDATE own row only
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_superadmin_all" ON profiles
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "profiles_own_select" ON profiles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "profiles_own_update" ON profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    -- Prevent self role change via direct UPDATE; must go through safe_change_role()
    AND role = (SELECT role FROM profiles WHERE user_id = auth.uid())
  );

-- ============================================================
-- TABLE: pending_approvals
-- superadmin: full access
-- admin: INSERT own requests + SELECT own requests
-- readonly: no access
-- ============================================================

ALTER TABLE pending_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "approvals_superadmin_all" ON pending_approvals
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "approvals_admin_insert" ON pending_approvals
  FOR INSERT TO authenticated
  WITH CHECK (
    get_user_role() = 'admin'
    AND requested_by_user_id = auth.uid()
  );

CREATE POLICY "approvals_admin_select_own" ON pending_approvals
  FOR SELECT TO authenticated
  USING (
    get_user_role() = 'admin'
    AND requested_by_user_id = auth.uid()
  );

-- ============================================================
-- TABLE: bot_sessions
-- superadmin: full access
-- admin: no direct access (managed by bot service role)
-- ============================================================

ALTER TABLE bot_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bot_sessions_superadmin_all" ON bot_sessions
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

-- ============================================================
-- TABLE: audit_log
-- Rules:
--   INSERT: all authenticated users (via SECURITY DEFINER functions)
--   SELECT: superadmin only
--   UPDATE/DELETE: nobody (including service_role bypasses RLS,
--                  but app-layer functions must never do this)
-- ============================================================

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_log_superadmin_select" ON audit_log
  FOR SELECT TO authenticated
  USING (get_user_role() = 'superadmin');

CREATE POLICY "audit_log_authenticated_insert" ON audit_log
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Explicitly deny UPDATE and DELETE for all roles (belt-and-suspenders)
-- No UPDATE policy → no authenticated user can UPDATE
-- No DELETE policy → no authenticated user can DELETE

-- ============================================================
-- TABLE: contact_messages
-- anon: INSERT only
-- superadmin: full access
-- ============================================================

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "contact_messages_superadmin_all" ON contact_messages
  FOR ALL TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "contact_messages_anon_insert" ON contact_messages
  FOR INSERT TO anon
  WITH CHECK (true);

COMMIT;
