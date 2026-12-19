-- ============================================================
-- Migración 048 — Cobros en línea (opcionales) y datos de tutor
--
-- 1. cobros_en_linea: cada liga de pago que se genera para una persona
--    atendida (Stripe o Mercado Pago). El pago real se registra en
--    `payments` con la regla central (lib/domain/pagos.ts) SOLO cuando
--    el proveedor avisa que se pagó; esta tabla guarda la liga y su
--    estado para no registrar dos veces el mismo pago (idempotencia).
--    Las escrituras las hace el servidor con la llave de servicio
--    después de revisar permisos; por eso aquí solo hay políticas de
--    lectura.
-- 2. intake_submissions: nombre, teléfono y consentimiento de la madre,
--    padre o tutor cuando la solicitud es de una persona menor de edad.
--    Solo se usan si la instalación acepta menores en línea
--    (NEXT_PUBLIC_ACEPTA_MENORES=true; por defecto NO).
--
-- Deshacer:
--   DROP TABLE IF EXISTS public.cobros_en_linea;
--   ALTER TABLE public.intake_submissions
--     DROP COLUMN IF EXISTS guardian_name,
--     DROP COLUMN IF EXISTS guardian_phone,
--     DROP COLUMN IF EXISTS guardian_consent_at;
-- ============================================================

BEGIN;

-- 1. Cobros en línea ------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cobros_en_linea (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id    uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  -- Profesional que recibe el pago (para el reparto y para que lo vea)
  therapist_id  uuid NOT NULL REFERENCES public.therapists(id) ON DELETE RESTRICT,
  -- Sesión que se cobra (opcional: también se puede cobrar un adelanto)
  session_id    uuid REFERENCES public.sessions(id) ON DELETE SET NULL,
  amount        numeric(10,2) NOT NULL CHECK (amount > 0 AND amount <= 50000),
  currency      text NOT NULL DEFAULT 'MXN' CHECK (currency ~ '^[A-Z]{3}$'),
  proveedor     text NOT NULL CHECK (proveedor IN ('stripe', 'mercadopago')),
  -- Id del cobro en el proveedor (Checkout Session o preferencia)
  id_externo    text,
  -- Id del pago confirmado en el proveedor (para no registrarlo dos veces)
  id_pago_externo text UNIQUE,
  url           text,
  estado        text NOT NULL DEFAULT 'pendiente'
                CHECK (estado IN ('pendiente', 'pagado', 'fallido', 'cancelado')),
  -- Renglón de payments que se creó al confirmarse el pago
  payment_id    uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  created_by    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cobros_en_linea_patient   ON public.cobros_en_linea(patient_id);
CREATE INDEX IF NOT EXISTS idx_cobros_en_linea_therapist ON public.cobros_en_linea(therapist_id);
CREATE INDEX IF NOT EXISTS idx_cobros_en_linea_session   ON public.cobros_en_linea(session_id);
CREATE INDEX IF NOT EXISTS idx_cobros_en_linea_payment   ON public.cobros_en_linea(payment_id);
CREATE INDEX IF NOT EXISTS idx_cobros_en_linea_created   ON public.cobros_en_linea(created_by);

ALTER TABLE public.cobros_en_linea ENABLE ROW LEVEL SECURITY;

-- Lectura: coordinación (superadmin) y lectura ven todo; cada profesional
-- ve solo sus cobros. Nadie escribe con su sesión: lo hace el servidor.
DROP POLICY IF EXISTS cobros_lectura_coordinacion ON public.cobros_en_linea;
CREATE POLICY cobros_lectura_coordinacion ON public.cobros_en_linea
  FOR SELECT TO authenticated
  USING ((SELECT public.get_user_role()) IN ('superadmin', 'readonly'));

DROP POLICY IF EXISTS cobros_lectura_profesional ON public.cobros_en_linea;
CREATE POLICY cobros_lectura_profesional ON public.cobros_en_linea
  FOR SELECT TO authenticated
  USING (therapist_id = (SELECT public.current_therapist_id()));

-- Igual que todas las tablas con RLS (migración 047): si la cuenta tiene
-- verificación en dos pasos, necesita haber escrito el código.
DROP POLICY IF EXISTS requiere_dos_pasos ON public.cobros_en_linea;
CREATE POLICY requiere_dos_pasos ON public.cobros_en_linea
  AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.mfa_cumplido())) WITH CHECK ((SELECT public.mfa_cumplido()));

REVOKE ALL ON public.cobros_en_linea FROM anon;
GRANT SELECT ON public.cobros_en_linea TO authenticated;

-- 2. Datos de tutor en solicitudes -----------------------------------
ALTER TABLE public.intake_submissions
  ADD COLUMN IF NOT EXISTS guardian_name text CHECK (char_length(guardian_name) <= 160),
  ADD COLUMN IF NOT EXISTS guardian_phone text CHECK (char_length(guardian_phone) <= 30),
  ADD COLUMN IF NOT EXISTS guardian_consent_at timestamptz;

COMMENT ON COLUMN public.intake_submissions.guardian_consent_at IS
  'Cuándo la madre, padre o tutor aceptó el aviso de privacidad (solo solicitudes de menores, si la instalación las acepta).';

COMMIT;
