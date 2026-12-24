-- ============================================================
-- Migration 051: sesiones, series y pagos: la base cumple lo que ya cumple la app
-- Consultorio Abierto — Sistema Digital Integral
--
-- El problema (igual que en la 050): las políticas "*_admin_own" de 003 eran
-- FOR ALL. Con su sesión y la llave pública, una profesional podía escribir
-- directo en la base y mover una cita, editar o borrar un pago ya registrado,
-- o marcar como verificada una transferencia, sin pasar por coordinación.
--
-- Lo que una profesional SÍ hace desde la app, y sigue funcionando:
--   - marcar asistencia o cancelar, y escribir las notas de su sesión
--   - crear y cancelar la serie semanal de una persona que atiende
--   - registrar el efectivo o el comprobante de una sesión suya
--
-- Lo que ya no puede hacer escribiendo directo:
--   - cambiar fecha, duración, sala o persona de una sesión (se solicita)
--   - crear sesiones sueltas (se solicitan) o borrar sesiones y series
--   - editar o borrar pagos, ni dar por verificada una transferencia
--
-- Lo que esta migración NO revisa: el monto y el reparto al registrar un pago.
-- Los calcula la app (lib/domain/pagos.ts), donde vive esa regla; aquí solo se
-- exige que el reparto sume el monto. Coordinación los revisa en Pagos.
--
-- Deshacer: borrar las políticas y el trigger de abajo y volver a crear
-- "sessions_admin_own", "recurrence_admin_own" y "payments_admin_own" (003).
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. Sesiones
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "sessions_admin_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_admin_select_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_admin_insert_serie" ON public.sessions;
DROP POLICY IF EXISTS "sessions_admin_update_own" ON public.sessions;

CREATE POLICY "sessions_admin_select_own" ON public.sessions
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

-- Solo las sesiones de una serie suya, para una persona que ella atiende
CREATE POLICY "sessions_admin_insert_serie" ON public.sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
    AND status = 'scheduled'
    AND EXISTS (
      SELECT 1 FROM public.recurrence_schedules r
      WHERE r.id = sessions.recurrence_group_id
        AND r.patient_id = sessions.patient_id
        AND r.therapist_id = sessions.therapist_id
        AND r.is_active
    )
  );

CREATE POLICY "sessions_admin_update_own" ON public.sessions
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()))
  WITH CHECK (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

-- RLS decide qué filas; el trigger, qué columnas (mismo patrón que proteger_ficha)
CREATE OR REPLACE FUNCTION public.proteger_sesion()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  permitidas text[] := ARRAY[
    'status', 'cancelled_at', 'cancelled_reason', 'late_cancel_charged', 'payment_due',
    'session_notes', 'session_notes_author_id', 'session_notes_updated_at'
  ];
BEGIN
  IF coalesce(auth.role(), '') = 'authenticated'
     AND public.get_user_role() = 'admin'
     AND (to_jsonb(NEW) - permitidas) IS DISTINCT FROM (to_jsonb(OLD) - permitidas) THEN
    RAISE EXCEPTION 'Este cambio lo aprueba coordinación. Envía una solicitud.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.proteger_sesion() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS proteger_sesion ON public.sessions;
CREATE TRIGGER proteger_sesion
  BEFORE UPDATE ON public.sessions
  FOR EACH ROW EXECUTE FUNCTION public.proteger_sesion();

-- ------------------------------------------------------------
-- 2. Series semanales: igual que antes, pero sin borrar y solo de
--    personas que ella atiende
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "recurrence_admin_own" ON public.recurrence_schedules;
DROP POLICY IF EXISTS "recurrence_admin_select_own" ON public.recurrence_schedules;
DROP POLICY IF EXISTS "recurrence_admin_insert_own" ON public.recurrence_schedules;
DROP POLICY IF EXISTS "recurrence_admin_update_own" ON public.recurrence_schedules;

CREATE POLICY "recurrence_admin_select_own" ON public.recurrence_schedules
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

CREATE POLICY "recurrence_admin_insert_own" ON public.recurrence_schedules
  FOR INSERT TO authenticated
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.patients p
      WHERE p.id = recurrence_schedules.patient_id
        AND p.therapist_id = recurrence_schedules.therapist_id
    )
  );

CREATE POLICY "recurrence_admin_update_own" ON public.recurrence_schedules
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()))
  WITH CHECK (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

-- ------------------------------------------------------------
-- 3. Pagos: ver los propios y registrar el de una sesión suya.
--    Sin UPDATE ni DELETE: corregir un pago es de coordinación.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "payments_admin_own" ON public.payments;
DROP POLICY IF EXISTS "payments_admin_select_own" ON public.payments;
DROP POLICY IF EXISTS "payments_admin_insert_sesion" ON public.payments;

CREATE POLICY "payments_admin_select_own" ON public.payments
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin' AND therapist_id = get_therapist_id_for_user(auth.uid()));

CREATE POLICY "payments_admin_insert_sesion" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (
    get_user_role() = 'admin'
    AND therapist_id = get_therapist_id_for_user(auth.uid())
    -- la transferencia la verifica coordinación; el efectivo se declara en persona
    AND (payment_method = 'cash' OR NOT receipt_verified)
    AND abs(coalesce(therapist_share, 0) + coalesce(association_share, 0) - amount) < 0.01
    AND EXISTS (
      SELECT 1 FROM public.sessions s
      WHERE s.id = payments.session_id
        AND s.patient_id = payments.patient_id
        AND s.therapist_id = payments.therapist_id
    )
  );

COMMIT;
