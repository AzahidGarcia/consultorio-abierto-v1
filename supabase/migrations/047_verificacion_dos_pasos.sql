-- ============================================================
-- Migración 047 — Verificación en dos pasos (TOTP) opcional
--
-- Supabase incluye TOTP gratis en todos los planes. La app permite que
-- cada persona la active en /seguridad. Esta migración hace que la base
-- de datos la exija: si una cuenta tiene un factor TOTP verificado, su
-- sesión solo ve y cambia datos después de escribir el código
-- (nivel "aal2" en el JWT). Las cuentas sin factor no cambian nada.
--
-- Sin esta capa, alguien con la contraseña podría saltarse la pantalla
-- de código llamando a la API de Supabase directo con la llave pública.
--
-- Cada tabla NUEVA con RLS debe recibir la misma política; la prueba
-- 7 de supabase/tests/rls_test.sql falla si a alguna le falta.
--
-- Deshacer (todo):
--   DO $$ DECLARE t record; BEGIN
--     FOR t IN SELECT schemaname, tablename FROM pg_policies WHERE policyname = 'requiere_dos_pasos'
--     LOOP EXECUTE format('DROP POLICY requiere_dos_pasos ON %I.%I', t.schemaname, t.tablename); END LOOP;
--   END $$;
--   y volver a crear get_user_role, is_active_superadmin y current_therapist_id
--   como estaban en 045/046 (sin "AND public.mfa_cumplido()").
-- ============================================================

BEGIN;

-- ¿La sesión actual cumple con la verificación en dos pasos?
-- Verdadero si ya escribió el código (aal2) o si la cuenta no tiene
-- ningún factor verificado. SECURITY DEFINER para poder leer
-- auth.mfa_factors sin dar permisos sobre esa tabla.
CREATE OR REPLACE FUNCTION public.mfa_cumplido()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      OR NOT EXISTS (
        SELECT 1 FROM auth.mfa_factors f
        WHERE f.user_id = auth.uid() AND f.status::text = 'verified'
      );
$$;
REVOKE EXECUTE ON FUNCTION public.mfa_cumplido() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mfa_cumplido() TO authenticated, service_role;

-- 1. Política restrictiva en todas las tablas con RLS de public y en
--    Storage. "AS RESTRICTIVE" se suma (AND) a las políticas existentes:
--    no da permisos nuevos, solo puede quitar.
DO $$
DECLARE t record;
BEGIN
  FOR t IN
    SELECT n.nspname AS esquema, c.relname AS tabla
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'r' AND c.relrowsecurity
      AND (n.nspname = 'public' OR (n.nspname = 'storage' AND c.relname = 'objects'))
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS requiere_dos_pasos ON %I.%I', t.esquema, t.tabla);
    EXECUTE format(
      'CREATE POLICY requiere_dos_pasos ON %I.%I AS RESTRICTIVE FOR ALL TO authenticated
         USING ((SELECT public.mfa_cumplido())) WITH CHECK ((SELECT public.mfa_cumplido()))',
      t.esquema, t.tabla);
  END LOOP;
END $$;

-- 2. Las funciones SECURITY DEFINER que deciden permisos también lo
--    exigen, para que las RPC (aprobar, cambiar rol) no lo salten.
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
  SELECT role FROM profiles
  WHERE user_id = auth.uid() AND is_active = true AND public.mfa_cumplido();
$$;

CREATE OR REPLACE FUNCTION public.is_active_superadmin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
  ) AND public.mfa_cumplido();
$$;

CREATE OR REPLACE FUNCTION public.current_therapist_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT therapist_id FROM public.profiles
  WHERE user_id = auth.uid() AND role = 'admin' AND is_active = true
    AND public.mfa_cumplido();
$$;

COMMIT;
