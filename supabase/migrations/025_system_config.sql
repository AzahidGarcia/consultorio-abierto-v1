-- System configuration table: superadmin-editable business rules
CREATE TABLE system_config (
  key         TEXT PRIMARY KEY,
  value       JSONB NOT NULL,
  label       TEXT NOT NULL,
  description TEXT,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by  UUID REFERENCES auth.users(id)
);

ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read config (needed by server-side routes)
CREATE POLICY "authenticated_read" ON system_config
  FOR SELECT TO authenticated USING (true);

-- Only superadmin can modify
CREATE POLICY "superadmin_write" ON system_config
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true)
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true)
  );

INSERT INTO system_config (key, value, label, description) VALUES
  ('transfer_therapist_pct', '80', 'Terapeuta en transferencia (%)',
   'Porcentaje del monto que recibe el terapeuta en pagos por transferencia. La organización recibe el complemento.'),
  ('cash_therapist_pct', '100', 'Terapeuta en efectivo (%)',
   'Porcentaje del monto que recibe el terapeuta en pagos en efectivo. La organización recibe el complemento.'),
  ('session_duration_minutes', '50', 'Duración de sesión (minutos)',
   'Duración estándar de una sesión clínica. Se usa como valor por defecto al agendar.'),
  ('note_min_chars', '100', 'Mínimo de caracteres en nota clínica',
   'Número mínimo de caracteres que debe tener una nota clínica para considerarse válida y liberar el pago.'),
  ('approval_expiry_hours', '48', 'Vigencia de solicitudes (horas)',
   'Horas de vigencia de una solicitud de aprobación pendiente antes de expirar automáticamente.'),
  ('cancellation_notice_hours', '48', 'Aviso de cancelación (horas)',
   'Horas de anticipación requeridas para que una cancelación no genere cargo al paciente.');
