-- ============================================================
-- Migration 045: Endurecimiento de seguridad (versión open source)
-- Consultorio Abierto — Sistema Digital Integral
--
-- Resumen de bloques (cada uno explica el problema que corrige):
--   0. Valor 'cancel' en el enum audit_action (lo usaba la app y fallaba)
--   1. Helpers de autorización (is_active_superadmin, current_therapist_id)
--   2. Funciones SECURITY DEFINER: verificación de quién llama,
--      search_path fijo y EXECUTE revocado a quien no debe llamarlas (C1)
--   3. profiles: lxs usuarixs solo pueden editar columnas inofensivas (C2)
--   4. Storage: buckets privados y políticas por carpeta dueña (H1, H2)
--   5. Terapeutas públicos: vista con columnas públicas (H3)
--   6. audit_log: record_id como texto e INSERT solo vía service role (M4)
--   7. sessions_descartadas: solo accesible con service role
--
-- Supabase ejecuta cada migración dentro de una transacción.
-- ============================================================

-- ------------------------------------------------------------
-- 0. audit_action: la app registra acciones 'cancel' (cancelar
--    solicitudes) pero el enum no tenía ese valor, así que esos
--    INSERT fallaban en silencio. Se agrega el valor.
-- ------------------------------------------------------------
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'cancel';

-- ------------------------------------------------------------
-- 1. Helpers de autorización
--    SECURITY DEFINER para poder leer profiles desde políticas RLS
--    sin recursión. search_path fijo para que nadie pueda "secuestrar"
--    nombres de tablas creando objetos en otro esquema.
-- ------------------------------------------------------------

-- ¿Quien llama es un superadmin activo?
CREATE OR REPLACE FUNCTION public.is_active_superadmin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
  );
$$;

-- therapist_id de quien llama, solo si es terapeuta (rol admin) activo.
-- Se usa en las políticas de Storage para limitar a "su carpeta".
CREATE OR REPLACE FUNCTION public.current_therapist_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT therapist_id FROM public.profiles
  WHERE user_id = auth.uid() AND role = 'admin' AND is_active = true;
$$;

REVOKE EXECUTE ON FUNCTION public.is_active_superadmin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.current_therapist_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_superadmin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_therapist_id() TO authenticated, service_role;

-- ------------------------------------------------------------
-- 2. Funciones SECURITY DEFINER existentes (C1)
-- ------------------------------------------------------------

-- 2a. Helpers de 003: solo fijar search_path y cerrar a anon.
--     Los usan las políticas RLS de usuarios autenticados.
ALTER FUNCTION public.get_user_role() SET search_path = public, pg_temp;
ALTER FUNCTION public.get_therapist_id_for_user(uuid) SET search_path = public, pg_temp;
REVOKE EXECUTE ON FUNCTION public.get_user_role() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_therapist_id_for_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_therapist_id_for_user(uuid) TO authenticated, service_role;

-- 2b. safe_change_role: antes CUALQUIER usuarix (incluso anon) podía
--     llamarla y volverse superadmin. Ahora:
--       - solo un superadmin activo (o el service role) puede llamarla
--       - nadie puede cambiar su propio rol
--       - se conserva la protección del "último superadmin activo"
--     La firma no cambia: (target_user_id uuid, new_role user_role).
CREATE OR REPLACE FUNCTION public.safe_change_role(
  target_user_id  uuid,
  new_role        user_role
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_current_role          user_role;
  v_actor_role            text;
  active_superadmin_count int;
BEGIN
  -- Verificación de quién llama
  IF NOT (coalesce(auth.role(), '') = 'service_role' OR public.is_active_superadmin()) THEN
    RAISE EXCEPTION 'No autorizado para cambiar roles.' USING ERRCODE = '42501';
  END IF;

  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'No puedes cambiar tu propio rol.' USING ERRCODE = '42501';
  END IF;

  -- Bloquea las filas de superadmins para evitar carreras entre dos cambios simultáneos
  PERFORM 1 FROM profiles WHERE role = 'superadmin' FOR UPDATE;

  SELECT role INTO v_current_role FROM profiles WHERE user_id = target_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado con id %', target_user_id;
  END IF;

  -- No se puede dejar el sistema sin superadmins activos
  IF v_current_role = 'superadmin' AND new_role <> 'superadmin' THEN
    SELECT COUNT(*) INTO active_superadmin_count
    FROM profiles
    WHERE role = 'superadmin' AND is_active = true AND user_id <> target_user_id;

    IF active_superadmin_count = 0 THEN
      RAISE EXCEPTION 'No se puede quitar el rol al único superadmin activo.';
    END IF;
  END IF;

  UPDATE profiles SET role = new_role WHERE user_id = target_user_id;

  -- Auditoría: el actor es quien llama (auth.uid()), no un parámetro
  SELECT role::text INTO v_actor_role FROM profiles WHERE user_id = auth.uid();
  INSERT INTO audit_log (
    table_name, record_id, action,
    changed_by_user_id, changed_by_role,
    payload_before, payload_after
  ) VALUES (
    'profiles', target_user_id::text, 'role_change',
    auth.uid(), coalesce(v_actor_role, auth.role()),
    jsonb_build_object('role', v_current_role),
    jsonb_build_object('role', new_role)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.safe_change_role(uuid, user_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.safe_change_role(uuid, user_role) TO authenticated, service_role;

-- 2c. approve_patient_discharge (versión final de 028) y
--     approve_reschedule_permanent (versión final de 030).
--     La app web aplica estas aprobaciones en TypeScript y hoy no las
--     llama, pero se conservan para integraciones. Cambios:
--       - solo superadmin activo o service role
--       - el revisor es auth.uid(); el parámetro reviewer_user_id solo
--         se usa cuando llama el service role (no hay usuarix en sesión)
CREATE OR REPLACE FUNCTION public.approve_patient_discharge(
  approval_id         uuid,
  reviewer_user_id    uuid,
  reviewer_notes_text text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_approval      pending_approvals%ROWTYPE;
  v_patient_id    uuid;
  v_now           timestamptz := now();
BEGIN
  IF NOT (coalesce(auth.role(), '') = 'service_role' OR public.is_active_superadmin()) THEN
    RAISE EXCEPTION 'No autorizado.' USING ERRCODE = '42501';
  END IF;
  -- Con sesión de usuarix, el revisor siempre es quien llama
  reviewer_user_id := coalesce(auth.uid(), reviewer_user_id);

  SELECT * INTO v_approval FROM pending_approvals WHERE id = approval_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Aprobación no encontrada: %', approval_id;
  END IF;
  IF v_approval.status <> 'pending' THEN
    RAISE EXCEPTION 'La aprobación % ya fue procesada (estado: %)', approval_id, v_approval.status;
  END IF;
  IF v_approval.type <> 'patient_discharge' THEN
    RAISE EXCEPTION 'Esta función solo maneja altas de paciente, no tipo %', v_approval.type;
  END IF;

  v_patient_id := v_approval.patient_id;

  UPDATE pending_approvals
  SET status = 'approved', reviewer_notes = reviewer_notes_text,
      reviewed_by_user_id = reviewer_user_id, reviewed_at = v_now
  WHERE id = approval_id;

  UPDATE patients SET status = 'discharged', discharged_at = v_now WHERE id = v_patient_id;

  UPDATE sessions
  SET status = 'cancelled_free', cancelled_at = v_now, cancelled_reason = 'Alta de paciente aprobada'
  WHERE patient_id = v_patient_id
    AND scheduled_at > v_now
    AND status NOT IN ('cancelled', 'cancelled_free', 'cancelled_billed', 'attended', 'no_show');

  UPDATE recurrence_schedules SET is_active = false, ended_at = v_now::date
  WHERE patient_id = v_patient_id AND is_active = true;

  INSERT INTO audit_log (
    table_name, record_id, action, changed_by_user_id, changed_by_role,
    payload_before, payload_after
  ) VALUES (
    'patients', v_patient_id::text, 'approve', reviewer_user_id, 'superadmin',
    jsonb_build_object('status', 'active'),
    jsonb_build_object('status', 'discharged', 'discharged_at', v_now)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_reschedule_permanent(
  approval_id         uuid,
  reviewer_user_id    uuid,
  reviewer_notes_text text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_approval        pending_approvals%ROWTYPE;
  v_patient_id      uuid;
  v_therapist_id    uuid;
  v_old_recurrence  recurrence_schedules%ROWTYPE;
  v_new_day         int;
  v_new_time        time;
  v_new_recur_id    uuid;
  v_now             timestamptz := now();
BEGIN
  IF NOT (coalesce(auth.role(), '') = 'service_role' OR public.is_active_superadmin()) THEN
    RAISE EXCEPTION 'No autorizado.' USING ERRCODE = '42501';
  END IF;
  reviewer_user_id := coalesce(auth.uid(), reviewer_user_id);

  SELECT * INTO v_approval FROM pending_approvals WHERE id = approval_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Aprobación no encontrada: %', approval_id;
  END IF;
  IF v_approval.status <> 'pending' THEN
    RAISE EXCEPTION 'La aprobación % ya fue procesada (estado: %)', approval_id, v_approval.status;
  END IF;
  IF v_approval.type <> 'reschedule_permanent' THEN
    RAISE EXCEPTION 'Esta función solo maneja reagendas permanentes, no tipo %', v_approval.type;
  END IF;

  v_patient_id := v_approval.patient_id;
  v_new_day  := (v_approval.payload_requested->>'day_of_week')::int;
  v_new_time := (v_approval.payload_requested->>'time_of_day')::time;

  SELECT * INTO v_old_recurrence FROM recurrence_schedules
  WHERE patient_id = v_patient_id AND is_active = true;
  IF NOT FOUND THEN
    SELECT therapist_id INTO v_therapist_id FROM patients WHERE id = v_patient_id;
  ELSE
    v_therapist_id := v_old_recurrence.therapist_id;
  END IF;

  UPDATE pending_approvals
  SET status = 'approved', reviewer_notes = reviewer_notes_text,
      reviewed_by_user_id = reviewer_user_id, reviewed_at = v_now
  WHERE id = approval_id;

  UPDATE recurrence_schedules
  SET is_active = false, series_status = 'cancelled', ended_at = v_now::date
  WHERE patient_id = v_patient_id AND is_active = true;

  INSERT INTO recurrence_schedules (
    patient_id, therapist_id, day_of_week, time_of_day, is_active, started_at,
    interval_weeks, total_instances
  ) VALUES (
    v_patient_id, v_therapist_id, v_new_day, v_new_time, true, v_now::date,
    COALESCE(v_old_recurrence.interval_weeks, 1), COALESCE(v_old_recurrence.total_instances, 52)
  )
  RETURNING id INTO v_new_recur_id;

  UPDATE sessions
  SET
    scheduled_at = (
      date_trunc('day', scheduled_at)
      + (v_new_day - EXTRACT(DOW FROM scheduled_at)::int + 7) % 7 * interval '1 day'
      + v_new_time
    ),
    status                  = 'rescheduled',
    is_recurrence_exception = true,
    original_scheduled_at   = scheduled_at,
    recurrence_group_id     = CASE WHEN recurrence_group_id IS NOT NULL THEN v_new_recur_id ELSE NULL END
  WHERE patient_id   = v_patient_id
    AND scheduled_at > v_now
    AND status NOT IN ('cancelled', 'cancelled_free', 'cancelled_billed', 'attended', 'no_show');

  INSERT INTO audit_log (
    table_name, record_id, action, changed_by_user_id, changed_by_role,
    payload_before, payload_after
  ) VALUES (
    'recurrence_schedules', v_new_recur_id::text, 'approve', reviewer_user_id, 'superadmin',
    v_approval.payload_before, v_approval.payload_requested
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.approve_patient_discharge(uuid, uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.approve_reschedule_permanent(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_patient_discharge(uuid, uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.approve_reschedule_permanent(uuid, uuid, text) TO authenticated, service_role;

-- 2d. expire_pending_approvals: pensada para pg_cron / tareas del servidor.
--     Nadie desde el navegador debe poder dispararla.
ALTER FUNCTION public.expire_pending_approvals() SET search_path = public, pg_temp;
REVOKE EXECUTE ON FUNCTION public.expire_pending_approvals() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_pending_approvals() TO service_role;

-- 2e. Función de trigger: no se llama directamente (los triggers no
--     revisan EXECUTE al dispararse), así que se cierra a todos.
ALTER FUNCTION public.cancel_approval_if_session_cancelled() SET search_path = public, pg_temp;
REVOKE EXECUTE ON FUNCTION public.cancel_approval_if_session_cancelled() FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------
-- 3. profiles (C2)
--    La política "profiles_own_update" permitía que cada usuarix
--    cambiara en su propia fila therapist_id, is_active,
--    must_change_password, email, username, etc. Se usan privilegios
--    por columna: el rol authenticated solo puede actualizar columnas
--    inofensivas. Todo cambio administrativo (rol, activo, email,
--    therapist_id, must_change_password) lo hace el servidor con el
--    service role, después de validar permisos en la API.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_own_update" ON public.profiles;

REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (full_name, phone, last_seen_at) ON public.profiles TO authenticated;

CREATE POLICY "profiles_own_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ------------------------------------------------------------
-- 4. Storage (H1, H2)
--    Antes: 'payment-receipts' y 'therapist-docs' eran públicos (cualquiera
--    con la URL veía comprobantes y documentos) y cualquier usuarix
--    autenticadx podía leer todos los documentos de terapeutas.
--    Ahora: buckets privados; la app sirve URLs firmadas de corta
--    duración tras validar permisos. Convención de carpetas:
--      payment-receipts/<therapist_id>/...   (subidas del bot: <patient_id>/...)
--      therapist-docs/<therapist_id>/...
--      patient-documents/<patient_id>/...
--    Límite de tamaño: 4 MB (igual que la validación del servidor).
-- ------------------------------------------------------------
UPDATE storage.buckets
SET public = false, file_size_limit = 4194304
WHERE id IN ('payment-receipts', 'therapist-docs');

-- Bucket único para documentos de pacientes (antes había dos nombres:
-- 'patient-docs' en la web y 'patient-documents' en el bot).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'patient-documents', 'patient-documents', false, 4194304,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 4194304;

-- Políticas antiguas demasiado abiertas
DROP POLICY IF EXISTS "public_receipts_read" ON storage.objects;
DROP POLICY IF EXISTS "therapist_docs_read_own" ON storage.objects;
DROP POLICY IF EXISTS "therapist_docs_upload_signed" ON storage.objects;
-- (se conservan superadmin_receipts_all y superadmin_therapist_docs_all)

-- payment-receipts: cada terapeuta solo su carpeta
CREATE POLICY "receipts_therapist_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'payment-receipts'
         AND (storage.foldername(name))[1] = public.current_therapist_id()::text);

CREATE POLICY "receipts_therapist_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'payment-receipts'
              AND (storage.foldername(name))[1] = public.current_therapist_id()::text);

-- therapist-docs: cada terapeuta lee y sube (versión firmada) solo en su carpeta
CREATE POLICY "therapist_docs_select_own_folder" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'therapist-docs'
         AND (storage.foldername(name))[1] = public.current_therapist_id()::text);

CREATE POLICY "therapist_docs_insert_own_folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'therapist-docs'
              AND (storage.foldername(name))[1] = public.current_therapist_id()::text);

CREATE POLICY "therapist_docs_update_own_folder" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'therapist-docs'
         AND (storage.foldername(name))[1] = public.current_therapist_id()::text)
  WITH CHECK (bucket_id = 'therapist-docs'
              AND (storage.foldername(name))[1] = public.current_therapist_id()::text);

-- patient-documents: superadmin todo; terapeuta solo carpetas de sus pacientes
CREATE POLICY "patient_documents_superadmin_all" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'patient-documents' AND public.is_active_superadmin())
  WITH CHECK (bucket_id = 'patient-documents' AND public.is_active_superadmin());

CREATE POLICY "patient_documents_therapist_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'patient-documents'
         AND (storage.foldername(name))[1] IN (
           SELECT id::text FROM public.patients WHERE therapist_id = public.current_therapist_id()
         ));

CREATE POLICY "patient_documents_therapist_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'patient-documents'
              AND (storage.foldername(name))[1] IN (
                SELECT id::text FROM public.patients WHERE therapist_id = public.current_therapist_id()
              ));

-- NOTA para instalaciones existentes: si ya tienes archivos en un bucket
-- 'patient-docs', cópialos a 'patient-documents' con la API de Storage
-- (mover filas de storage.objects no mueve los archivos físicos).
-- La app intenta leer del bucket antiguo como respaldo.

-- ------------------------------------------------------------
-- 5. Terapeutas públicos (H3)
--    La política anon sobre therapists exponía todas las columnas
--    (email, whatsapp, user_id, calendar_id). Ahora anon no lee la
--    tabla base; lee una vista con solo columnas públicas.
--    La vista corre con los permisos de su dueño (sin security_invoker),
--    por eso el filtro is_public/status va dentro de la vista.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "therapists_anon_public" ON public.therapists;
REVOKE ALL ON public.therapists FROM anon;

CREATE OR REPLACE VIEW public.public_therapists AS
  SELECT id, full_name, preferred_name, cedula, photo_url, specialties,
         bio_short, schedule_days, color_hex
  FROM public.therapists
  WHERE is_public = true AND status = 'active';

REVOKE ALL ON public.public_therapists FROM PUBLIC;
GRANT SELECT ON public.public_therapists TO anon, authenticated, service_role;

-- ------------------------------------------------------------
-- 6. audit_log (M4)
--    record_id era uuid, pero la app registra también usernames,
--    teléfonos y claves de configuración: esos INSERT fallaban en
--    silencio. Se cambia a text.
--    Además cualquier usuarix autenticadx podía insertar registros
--    falsos (WITH CHECK (true)). Ahora solo escriben el service role
--    (la app, vía createAdminClient) y las funciones SECURITY DEFINER.
-- ------------------------------------------------------------
ALTER TABLE public.audit_log ALTER COLUMN record_id TYPE text USING record_id::text;

DROP POLICY IF EXISTS "audit_log_authenticated_insert" ON public.audit_log;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.audit_log FROM anon, authenticated;

-- ------------------------------------------------------------
-- 7. sessions_descartadas (044): tabla de archivo creada sin RLS,
--    por lo que era legible vía API con la anon key. Solo service role.
-- ------------------------------------------------------------
ALTER TABLE public.sessions_descartadas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sessions_descartadas FROM anon, authenticated;
