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

-- Ficha (050): una profesional no cambia la cuota ni otros datos por su cuenta
RESET role;
SELECT pg_temp.como('authenticated', 'terapeuta3');
SELECT pg_temp.esperar((SELECT count(*) FROM public.patients) > 0, 'terapeuta3 tiene personas atendidas');
DO $$
DECLARE cambio text;
BEGIN
  FOREACH cambio IN ARRAY ARRAY['session_fee = session_fee + 1', 'status = ''archived''', 'coordinator_notes = ''x'''] LOOP
    BEGIN
      EXECUTE 'UPDATE public.patients SET ' || cambio;
      RAISE EXCEPTION 'FALLA: una profesional pudo cambiar %', cambio;
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE NOTICE 'ok: una profesional no cambia %', cambio;
    END;
  END LOOP;
END $$;
UPDATE public.patients SET therapist_notes = 'nota de prueba', onboarding_completed = true;
SELECT pg_temp.esperar((SELECT bool_and(therapist_notes = 'nota de prueba') FROM public.patients), 'una profesional sí guarda sus notas');
DO $$
BEGIN
  BEGIN
    INSERT INTO public.patients (full_name, preferred_name, phone, emergency_contact_name, emergency_contact_phone, therapist_id, session_fee)
    VALUES ('Prueba', 'Prueba', '5215599999999', 'Prueba', '5215599999998', public.get_therapist_id_for_user(auth.uid()), 1);
    RAISE EXCEPTION 'FALLA: una profesional pudo crear una ficha';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ok: una profesional no crea fichas';
  END;
END $$;
-- Sin política de DELETE, el intento no toca ninguna fila
DO $$
DECLARE n int;
BEGIN
  DELETE FROM public.patients;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN RAISE EXCEPTION 'FALLA: una profesional borró fichas'; END IF;
  RAISE NOTICE 'ok: una profesional no borra fichas';
END $$;
RESET role;
SELECT pg_temp.como('authenticated', 'admin');
UPDATE public.patients SET session_fee = 321;
SELECT pg_temp.esperar((SELECT bool_and(session_fee = 321) FROM public.patients), 'coordinación sí cambia la cuota');

-- Sesiones y pagos (051): lo que se solicita no se puede escribir directo
RESET role;
SELECT pg_temp.como('authenticated', 'terapeuta3');
SELECT pg_temp.esperar((SELECT count(*) FROM public.sessions) > 0, 'terapeuta3 tiene sesiones');
DO $$
DECLARE cambio text;
BEGIN
  FOREACH cambio IN ARRAY ARRAY['scheduled_at = scheduled_at + interval ''1 day''', 'duration_minutes = 5', 'room_id = gen_random_uuid()'] LOOP
    BEGIN
      EXECUTE 'UPDATE public.sessions SET ' || cambio;
      RAISE EXCEPTION 'FALLA: una profesional pudo cambiar en sesiones %', cambio;
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE NOTICE 'ok: una profesional no cambia en sesiones %', cambio;
    END;
  END LOOP;
END $$;
UPDATE public.sessions SET status = 'attended', session_notes = 'nota', payment_due = false;
SELECT pg_temp.esperar((SELECT bool_and(status = 'attended') FROM public.sessions), 'una profesional sí marca asistencia y notas');

DO $$
DECLARE s public.sessions%ROWTYPE; serie uuid; n int;
BEGIN
  SELECT * INTO s FROM public.sessions LIMIT 1;
  -- Sesión suelta: se solicita
  BEGIN
    INSERT INTO public.sessions (patient_id, therapist_id, scheduled_at) VALUES (s.patient_id, s.therapist_id, now());
    RAISE EXCEPTION 'FALLA: una profesional creó una sesión suelta';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'ok: una profesional no crea sesiones sueltas'; END;
  -- Serie de una persona que atiende: igual que la crea la app (upsert)
  INSERT INTO public.recurrence_schedules (patient_id, therapist_id, day_of_week, time_of_day, started_at, is_active, interval_weeks, total_instances, series_status)
  VALUES (s.patient_id, s.therapist_id, 1, '10:00', current_date, true, 1, 52, 'active')
  ON CONFLICT (patient_id) DO UPDATE SET is_active = true, series_status = 'active' RETURNING id INTO serie;
  INSERT INTO public.sessions (patient_id, therapist_id, scheduled_at, status, recurrence_group_id)
  VALUES (s.patient_id, s.therapist_id, now() + interval '400 days', 'scheduled', serie);
  RAISE NOTICE 'ok: una profesional sí crea la serie de quien atiende';
  -- Pagos: registra el suyo, pero no lo corrige ni verifica una transferencia
  INSERT INTO public.payments (session_id, patient_id, therapist_id, amount, payment_method, therapist_share, association_share, week_label, receipt_verified)
  VALUES (s.id, s.patient_id, s.therapist_id, 100, 'cash', 80, 20, 'prueba', true);
  RAISE NOTICE 'ok: una profesional sí registra el efectivo de su sesión';
  BEGIN
    INSERT INTO public.payments (session_id, patient_id, therapist_id, amount, payment_method, therapist_share, association_share, week_label, receipt_verified)
    VALUES (s.id, s.patient_id, s.therapist_id, 100, 'transfer', 80, 20, 'prueba', true);
    RAISE EXCEPTION 'FALLA: una profesional verificó su transferencia';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'ok: una profesional no verifica transferencias'; END;
  BEGIN
    INSERT INTO public.payments (session_id, patient_id, therapist_id, amount, payment_method, therapist_share, association_share, week_label)
    VALUES (NULL, s.patient_id, s.therapist_id, 100, 'cash', 80, 20, 'prueba');
    RAISE EXCEPTION 'FALLA: una profesional registró un pago sin sesión';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'ok: una profesional no registra pagos sin sesión'; END;
  -- Sin política de UPDATE ni DELETE, el intento no toca filas
  UPDATE public.payments SET amount = 1; GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN RAISE EXCEPTION 'FALLA: una profesional editó pagos'; END IF;
  DELETE FROM public.payments; GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN RAISE EXCEPTION 'FALLA: una profesional borró pagos'; END IF;
  DELETE FROM public.sessions; GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN RAISE EXCEPTION 'FALLA: una profesional borró sesiones'; END IF;
  RAISE NOTICE 'ok: una profesional no edita ni borra pagos, ni borra sesiones';
END $$;

-- Idioma (052): cada quien cambia solo SU idioma y ninguna otra columna;
-- anon lee solo la llave idioma_general; solo coordinación la escribe.
RESET role;
SELECT set_config('request.jwt.claims', '', true);
SELECT pg_temp.como('authenticated', 'terapeuta3');
DO $$
DECLARE n int;
BEGIN
  UPDATE public.profiles SET idioma = 'en' WHERE user_id = auth.uid();
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'FALLA: una persona no pudo cambiar su idioma'; END IF;
  -- La fila de otra persona no se toca (la política solo deja la propia)
  UPDATE public.profiles SET idioma = 'ja' WHERE username = 'terapeuta4';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN RAISE EXCEPTION 'FALLA: una persona cambió el idioma de otra'; END IF;
  RAISE NOTICE 'ok: cada quien cambia solo su idioma';
  -- Un valor que no es idioma lo rechaza el CHECK
  BEGIN
    UPDATE public.profiles SET idioma = 'xx' WHERE user_id = auth.uid();
    RAISE EXCEPTION 'FALLA: se guardó un idioma que no existe';
  EXCEPTION WHEN check_violation THEN RAISE NOTICE 'ok: solo se guardan idiomas de la lista'; END;
END $$;
DO $$
DECLARE cambio text;
BEGIN
  FOREACH cambio IN ARRAY ARRAY['role = ''superadmin''', 'is_active = false', 'must_change_password = false', 'email = ''x@example.org'''] LOOP
    BEGIN
      EXECUTE 'UPDATE public.profiles SET idioma = ''de'', ' || cambio || ' WHERE user_id = auth.uid()';
      RAISE EXCEPTION 'FALLA: junto con el idioma se pudo cambiar %', cambio;
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE NOTICE 'ok: junto con el idioma no se cambia %', cambio;
    END;
  END LOOP;
END $$;
RESET role;
SELECT pg_temp.esperar((SELECT idioma FROM public.profiles WHERE username = 'terapeuta3') = 'en', 'el idioma propio quedó guardado');
SELECT pg_temp.esperar((SELECT idioma FROM public.profiles WHERE username = 'terapeuta4') IS NULL, 'el idioma de otra persona no cambió');

-- Idioma general: solo coordinación lo escribe
SELECT pg_temp.como('authenticated', 'terapeuta3');
DO $$ BEGIN
  INSERT INTO public.system_config (key, value, label) VALUES ('idioma_general', '"ja"', 'Idioma general de la plataforma');
  RAISE EXCEPTION 'FALLA: una profesional creó el idioma general';
EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'ok: una profesional no crea el idioma general';
END $$;
SELECT pg_temp.como('authenticated', 'admin');
INSERT INTO public.system_config (key, value, label) VALUES ('idioma_general', '"en"', 'Idioma general de la plataforma');
SELECT pg_temp.como('authenticated', 'terapeuta3');
DO $$
DECLARE n int;
BEGIN
  UPDATE public.system_config SET value = '"ja"' WHERE key = 'idioma_general';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN RAISE EXCEPTION 'FALLA: una profesional cambió el idioma general'; END IF;
  DELETE FROM public.system_config WHERE key = 'idioma_general';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN RAISE EXCEPTION 'FALLA: una profesional borró el idioma general'; END IF;
  RAISE NOTICE 'ok: una profesional no cambia ni borra el idioma general';
END $$;
SELECT pg_temp.como('anon', '');
SELECT pg_temp.esperar((SELECT value #>> '{}' FROM public.system_config WHERE key = 'idioma_general') = 'en', 'anon lee el idioma general');
SELECT pg_temp.esperar((SELECT count(*) FROM public.system_config WHERE key NOT IN ('apariencia', 'idioma_general')) = 0, 'anon sigue sin ver las reglas internas');
DO $$ BEGIN
  UPDATE public.system_config SET value = '"ja"' WHERE key = 'idioma_general';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
RESET role;
SELECT pg_temp.esperar((SELECT value #>> '{}' FROM public.system_config WHERE key = 'idioma_general') = 'en', 'anon no cambia el idioma general');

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
