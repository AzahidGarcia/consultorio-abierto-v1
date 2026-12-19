-- ============================================================
-- Migración 046 — Hallazgos de la auditoría de diciembre 2026
--
-- 1. La vista pública de terapeutas ya no se puede escribir.
-- 2. Una cuenta desactivada pierde sus permisos en la base de datos
--    (antes los conservaba si llamaba a la API de Supabase directo).
-- 3. Consentimiento del aviso de privacidad en las solicitudes y
--    registro en bitácora de cada exportación a CSV.
-- 4. Índices: los que faltaban en llaves foráneas que se consultan
--    seguido, y uno duplicado que solo hacía más lentas las escrituras.
--
-- Todo es reversible; al final de cada sección está cómo deshacerla.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. public_therapists (creada en 045) es una vista "simple", y en
--    Postgres las vistas simples se pueden actualizar. Como la vista se
--    ejecuta con los permisos de su dueño, se saltaba el RLS de
--    therapists: con la llave pública cualquiera podía hacer
--    UPDATE/INSERT/DELETE sobre terapeutas a través de la vista.
--    Supabase da ALL por defecto a anon/authenticated en objetos nuevos,
--    por eso el REVOKE ... FROM PUBLIC de la 045 no bastaba.
--    Deshacer: GRANT INSERT, UPDATE, DELETE ON public.public_therapists TO anon, authenticated;
-- ------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.public_therapists FROM anon, authenticated;
GRANT SELECT ON public.public_therapists TO anon, authenticated;
-- security_barrier evita que una función en un WHERE externo "vea"
-- filas que el filtro de la vista debería ocultar.
ALTER VIEW public.public_therapists SET (security_barrier = true);

-- ------------------------------------------------------------
-- 2. get_user_role() y get_therapist_id_for_user() devolvían el rol y el
--    terapeuta aunque la cuenta estuviera desactivada (is_active = false).
--    Todas las políticas RLS dependen de estas funciones, así que una
--    cuenta dada de baja seguía leyendo pacientes y notas con su token.
--    Ahora devuelven NULL si la cuenta no está activa, y NULL no
--    coincide con ningún rol en las políticas.
--    Deshacer: volver a la versión de 003 (sin "AND is_active").
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
  SELECT role FROM profiles WHERE user_id = auth.uid() AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.get_therapist_id_for_user(user_uuid uuid)
RETURNS uuid
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
  SELECT therapist_id FROM profiles WHERE user_id = user_uuid AND is_active = true;
$$;

-- ------------------------------------------------------------
-- 3. Consentimiento del aviso de privacidad (LFPDPPP, art. 9: los datos
--    de salud requieren consentimiento expreso y por escrito).
--    La API de /solicitud guarda aquí la fecha en que la persona marcó
--    la casilla. Las solicitudes anteriores quedan en NULL.
--    Deshacer: ALTER TABLE intake_submissions DROP COLUMN privacy_consent_at;
-- ------------------------------------------------------------
ALTER TABLE public.intake_submissions
  ADD COLUMN IF NOT EXISTS privacy_consent_at timestamptz;

COMMENT ON COLUMN public.intake_submissions.privacy_consent_at IS
  'Fecha en que la persona aceptó el aviso de privacidad en el formulario público.';

-- ------------------------------------------------------------
-- 3b. Nueva acción de bitácora 'export': cada descarga de CSV con datos
--     personales queda registrada (quién, cuándo, qué entidad).
--     (Un valor de enum no se puede quitar; si no se usa, no estorba.)
-- ------------------------------------------------------------
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'export';

-- ------------------------------------------------------------
-- 4. Índices.
--    patients.phone ya tiene un índice único (patients_phone_key), así que
--    idx_patients_phone era una copia que solo cuesta en cada escritura.
--    Las llaves foráneas sin índice hacen lentos los JOIN y los borrados
--    en cascada cuando las tablas crecen.
--    Deshacer: DROP INDEX de cada uno / CREATE INDEX idx_patients_phone ON patients(phone);
-- ------------------------------------------------------------
DROP INDEX IF EXISTS public.idx_patients_phone;

CREATE INDEX IF NOT EXISTS idx_payments_session_id          ON public.payments(session_id);
CREATE INDEX IF NOT EXISTS idx_payments_therapist_id        ON public.payments(therapist_id);
CREATE INDEX IF NOT EXISTS idx_recurrence_therapist_id      ON public.recurrence_schedules(therapist_id);
CREATE INDEX IF NOT EXISTS idx_profiles_therapist_id        ON public.profiles(therapist_id);
CREATE INDEX IF NOT EXISTS idx_pending_approvals_patient_id ON public.pending_approvals(patient_id);
CREATE INDEX IF NOT EXISTS idx_pending_approvals_session_id ON public.pending_approvals(session_id);
CREATE INDEX IF NOT EXISTS idx_bot_sessions_patient_id      ON public.bot_sessions(patient_id);
CREATE INDEX IF NOT EXISTS idx_intake_patient_id            ON public.intake_submissions(patient_id);

COMMIT;
