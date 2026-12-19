-- ============================================================
-- Pruebas de permisos (RLS) — se corren contra una base recién
-- migrada y con supabase/seed.sql cargado:
--
--   supabase db reset
--   psql "$(supabase status -o env | grep DB_URL | cut -d= -f2-)" -f supabase/tests/rls_test.sql
--
-- Cada prueba lanza un error si falla, así que el script termina con
-- código distinto de 0 (útil en CI). Todo corre dentro de una
-- transacción que se deshace al final: no cambia ningún dato.
-- ============================================================
\set ON_ERROR_STOP on
BEGIN;

-- Ayuda: id de un usuario del seed por su nombre de usuario. Es SECURITY
-- DEFINER para poder leer profiles aunque el rol actual sea anon.
CREATE OR REPLACE FUNCTION pg_temp.uid_de(usuario text) RETURNS text
LANGUAGE sql SECURITY DEFINER AS $$
  SELECT coalesce((SELECT user_id::text FROM public.profiles WHERE username = usuario), '')
$$;

-- Ayuda: actuar como un usuario (simula el JWT que manda Supabase)
CREATE OR REPLACE FUNCTION pg_temp.como(rol text, usuario text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', pg_temp.uid_de(usuario), true);
  PERFORM set_config('request.jwt.claim.role', rol, true);
  PERFORM set_config('role', rol, true);
END $$;

CREATE OR REPLACE FUNCTION pg_temp.esperar(condicion boolean, mensaje text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT coalesce(condicion, false) THEN RAISE EXCEPTION 'FALLA: %', mensaje; END IF;
  RAISE NOTICE 'ok: %', mensaje;
END $$;

-- 1. Anónimo no lee pacientes ni solicitudes
SELECT pg_temp.como('anon', '');
SELECT pg_temp.esperar((SELECT count(*) FROM public.patients) = 0, 'anon no ve pacientes');
SELECT pg_temp.esperar((SELECT count(*) FROM public.intake_submissions) = 0, 'anon no ve solicitudes');
SELECT pg_temp.esperar((SELECT count(*) FROM public.public_therapists) > 0, 'anon ve el directorio público');

-- 2. Anónimo no puede escribir a través de la vista pública (046)
DO $$
BEGIN
  BEGIN
    UPDATE public.public_therapists SET bio_short = 'x';
    RAISE EXCEPTION 'FALLA: anon pudo actualizar public_therapists';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ok: anon no puede escribir en public_therapists';
  END;
END $$;

-- 3. Un terapeuta solo ve a sus pacientes
SELECT pg_temp.como('authenticated', 'terapeuta1');
SELECT pg_temp.esperar(
  (SELECT count(*) FROM public.patients) > 0
  AND (SELECT count(*) FROM public.patients
       WHERE therapist_id <> public.get_therapist_id_for_user(auth.uid())) = 0,
  'terapeuta1 ve solo pacientes propios');

-- 4. Un terapeuta no puede cambiar su propio therapist_id (045)
DO $$
BEGIN
  BEGIN
    UPDATE public.profiles SET therapist_id = NULL WHERE user_id = auth.uid();
    RAISE EXCEPTION 'FALLA: terapeuta cambió su therapist_id';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ok: terapeuta no cambia su therapist_id';
  END;
END $$;

-- 5. Una cuenta desactivada pierde el acceso (046)
RESET role;
UPDATE public.profiles SET is_active = false WHERE username IN ('terapeuta1', 'lectura');
SELECT pg_temp.como('authenticated', 'terapeuta1');
SELECT pg_temp.esperar((SELECT count(*) FROM public.patients) = 0, 'terapeuta desactivado no ve pacientes');
SELECT pg_temp.como('authenticated', 'lectura');
SELECT pg_temp.esperar((SELECT count(*) FROM public.payments) = 0, 'lectura desactivado no ve pagos');

-- 6. La bitácora no acepta registros escritos por usuarios (045)
SELECT pg_temp.como('authenticated', 'admin');
DO $$
BEGIN
  BEGIN
    INSERT INTO public.audit_log (table_name, record_id, action)
    VALUES ('patients', gen_random_uuid(), 'update');
    RAISE EXCEPTION 'FALLA: un usuario escribió en audit_log';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ok: audit_log solo la escribe el servidor';
  END;
END $$;

-- 7. Verificación en dos pasos (047): con un factor TOTP verificado,
--    la sesión sin código (aal1) no ve datos; con código (aal2) sí.
RESET role;
INSERT INTO auth.mfa_factors (user_id, factor_type, status)
SELECT user_id, 'totp', 'verified' FROM public.profiles WHERE username = 'terapeuta2';
SELECT pg_temp.como('authenticated', 'terapeuta2');
SELECT set_config('request.jwt.claims', '{"aal":"aal1"}', true);
SELECT pg_temp.esperar((SELECT count(*) FROM public.patients) = 0, 'sin código no ve pacientes');
SELECT pg_temp.esperar((SELECT count(*) FROM public.profiles) = 0, 'sin código no ve perfiles');
SELECT pg_temp.esperar(public.get_user_role() IS NULL, 'sin código no tiene rol');
SELECT set_config('request.jwt.claims', '{"aal":"aal2"}', true);
SELECT pg_temp.esperar((SELECT count(*) FROM public.patients) > 0, 'con código ve sus pacientes');
SELECT pg_temp.esperar(public.get_user_role() = 'admin', 'con código recupera su rol');
-- Una cuenta sin factor no cambia
SELECT pg_temp.como('authenticated', 'terapeuta3');
SELECT set_config('request.jwt.claims', '{"aal":"aal1"}', true);
SELECT pg_temp.esperar((SELECT count(*) FROM public.patients) > 0, 'sin factor sigue entrando como antes');
SELECT set_config('request.jwt.claims', '', true);
-- 8. Cobros en línea (048): cada profesional ve solo los suyos y nadie
--    los escribe con su sesión (los escribe el servidor).
RESET role;
SELECT set_config('request.jwt.claims', '', true);
INSERT INTO public.cobros_en_linea (patient_id, therapist_id, amount, proveedor)
SELECT p.id, p.therapist_id, 100, 'stripe'
FROM public.patients p
JOIN public.profiles pr ON pr.therapist_id = p.therapist_id AND pr.username = 'terapeuta3'
LIMIT 1;
SELECT pg_temp.esperar((SELECT count(*) FROM public.cobros_en_linea) = 1, 'hay un cobro de prueba');
SELECT pg_temp.como('authenticated', 'terapeuta3');
SELECT pg_temp.esperar((SELECT count(*) FROM public.cobros_en_linea) = 1, 'profesional ve su cobro');
SELECT pg_temp.como('authenticated', 'terapeuta4');
SELECT pg_temp.esperar((SELECT count(*) FROM public.cobros_en_linea) = 0, 'otro profesional no ve cobros ajenos');
SELECT pg_temp.como('authenticated', 'admin');
SELECT pg_temp.esperar((SELECT count(*) FROM public.cobros_en_linea) = 1, 'coordinación ve los cobros');
DO $$ BEGIN
  INSERT INTO public.cobros_en_linea (patient_id, therapist_id, amount, proveedor)
  SELECT patient_id, therapist_id, 1, 'stripe' FROM public.cobros_en_linea LIMIT 1;
  RAISE EXCEPTION 'FALLA: una sesión pudo crear un cobro';
EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'ok: nadie crea cobros con su sesión';
END $$;
SELECT pg_temp.como('anon', '');
DO $$ BEGIN
  PERFORM 1 FROM public.cobros_en_linea;
  RAISE EXCEPTION 'FALLA: anon pudo leer cobros';
EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'ok: anon no lee cobros';
END $$;

-- Apariencia (049): anon lee solo la llave 'apariencia' y no puede cambiarla
RESET role;
SELECT set_config('request.jwt.claims', '', true);
INSERT INTO public.system_config (key, value, label)
VALUES ('apariencia', '{"tema":"salvia"}', 'Apariencia del sitio')
ON CONFLICT (key) DO NOTHING;
SELECT pg_temp.como('anon', '');
SELECT pg_temp.esperar((SELECT count(*) FROM public.system_config) = 1, 'anon ve solo la llave apariencia');
SELECT pg_temp.esperar((SELECT count(*) FROM public.system_config WHERE key <> 'apariencia') = 0, 'anon no ve reglas internas');
-- (según los permisos de la tabla, el intento falla o no toca filas; ambas cosas sirven)
DO $$ BEGIN
  UPDATE public.system_config SET value = '{"tema":"noche"}' WHERE key = 'apariencia';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
RESET role;
SELECT pg_temp.esperar((SELECT value->>'tema' FROM public.system_config WHERE key = 'apariencia') = 'salvia', 'anon no cambia la apariencia');
SELECT pg_temp.como('authenticated', 'terapeuta3');
UPDATE public.system_config SET value = '{"tema":"noche"}' WHERE key = 'apariencia';
RESET role;
SELECT pg_temp.esperar((SELECT value->>'tema' FROM public.system_config WHERE key = 'apariencia') = 'salvia', 'un profesional no cambia la apariencia');

-- Ninguna tabla con RLS se quedó sin la política (las nuevas también la necesitan)
RESET role;
SELECT pg_temp.esperar(NOT EXISTS (
  SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relrowsecurity
    AND NOT EXISTS (SELECT 1 FROM pg_policies p
                    WHERE p.schemaname = 'public' AND p.tablename = c.relname
                      AND p.policyname = 'requiere_dos_pasos')
), 'todas las tablas con RLS exigen dos pasos a quien lo activó');

RESET role;
ROLLBACK;
\echo 'Pruebas de RLS: todas pasaron'
