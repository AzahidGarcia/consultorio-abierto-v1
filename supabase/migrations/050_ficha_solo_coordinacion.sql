-- ============================================================
-- Migration 050: la cuota y los datos de la ficha solo los cambia coordinación
-- Consultorio Abierto — Sistema Digital Integral
--
-- El problema: la app ya obliga a que una profesional PIDA los cambios
-- (cuota, estado, asignación) y coordinación los apruebe. Pero la política
-- "patients_admin_own" (003) era FOR ALL: con su propia sesión y la llave
-- pública, una profesional podía saltarse la app y escribir directo en la
-- base (cambiar la cuota, crear o borrar fichas).
--
-- Ahora la base cumple la misma regla que la API (api/patients/[id]):
--   - la profesional ve y actualiza solo a sus personas atendidas
--   - de la ficha solo puede cambiar therapist_notes y onboarding_completed
--   - no crea ni borra fichas (eso lo hacen coordinación o el servidor)
--
-- Deshacer:
--   DROP TRIGGER IF EXISTS proteger_ficha ON public.patients;
--   DROP FUNCTION IF EXISTS public.proteger_ficha();
--   y volver a crear "patients_admin_own" como en 003.
-- ============================================================

BEGIN;

-- 1. En lugar de FOR ALL: solo leer y actualizar lo propio
DROP POLICY IF EXISTS "patients_admin_own" ON public.patients;
DROP POLICY IF EXISTS "patients_admin_select_own" ON public.patients;
DROP POLICY IF EXISTS "patients_admin_update_own" ON public.patients;

CREATE POLICY "patients_admin_select_own" ON public.patients
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

CREATE POLICY "patients_admin_update_own" ON public.patients
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()))
  WITH CHECK (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

-- 2. RLS decide qué filas; este trigger decide qué columnas. Los permisos por
--    columna no sirven aquí porque coordinación y profesionales comparten el
--    rol "authenticated" de Postgres.
--    Se compara la ficha completa menos lo permitido: así una columna nueva
--    queda protegida sin tener que acordarse de agregarla.
--    is_free_tier y display_id son columnas GENERATED: en un trigger BEFORE
--    todavía no tienen valor, por eso no se comparan (cambian solas con la
--    cuota y el folio, que sí se comparan). Si agregas otra, súmala aquí.
CREATE OR REPLACE FUNCTION public.proteger_ficha()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  permitidas text[] := ARRAY['therapist_notes', 'onboarding_completed', 'is_free_tier', 'display_id'];
BEGIN
  IF coalesce(auth.role(), '') = 'authenticated'
     AND public.get_user_role() = 'admin'
     AND (to_jsonb(NEW) - permitidas) IS DISTINCT FROM (to_jsonb(OLD) - permitidas) THEN
    RAISE EXCEPTION 'Este cambio lo aprueba coordinación. Envía una solicitud.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.proteger_ficha() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS proteger_ficha ON public.patients;
CREATE TRIGGER proteger_ficha
  BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.proteger_ficha();

COMMIT;
