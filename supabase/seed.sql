-- ============================================================
-- supabase/seed.sql — Datos de ejemplo 100 % ficticios
-- Consultorio Abierto — Sistema Digital Integral
--
-- Se ejecuta DESPUÉS de todas las migraciones (supabase db reset lo
-- aplica automáticamente). Ningún nombre, correo, teléfono ni UUID
-- corresponde a personas reales.
--
-- ⚠️  SOLO PARA DESARROLLO LOCAL
-- Todas las cuentas usan la contraseña de desarrollo
--     cambia-esta-clave-123
-- y tienen must_change_password = true, así que el sistema obliga a
-- cambiarla en el primer inicio de sesión. Nunca cargues este archivo
-- en una base de datos de producción.
--
-- Usuarios (inicio de sesión por nombre de usuario):
--   admin        → superadmin (coordinación)
--   terapeuta1-4 → terapeutas (rol admin)
--   lectura      → solo lectura (reportes)
--   calendario   → rol calendario
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. Usuarios de autenticación (auth.users + auth.identities)
-- Los campos *_token se llenan con '' porque GoTrue no acepta NULL.
-- ------------------------------------------------------------
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, is_super_admin,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
SELECT
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  crypt('cambia-esta-clave-123', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, false,
  '', '', '', ''
FROM (VALUES
  ('80c57d23-08d4-4e76-9b03-6e7ae9564a74'::uuid, 'admin@example.org'),
  ('3fcd7b53-b2e6-4a76-9e81-f37dd8d1d6e6'::uuid, 'terapeuta1@example.org'),
  ('c107b96b-036a-4701-be10-d08f48b3a9b4'::uuid, 'terapeuta2@example.org'),
  ('af6df9dc-6cce-440b-b6fc-244f61b85a5f'::uuid, 'terapeuta3@example.org'),
  ('ae13ec30-e156-4db9-935a-1d55252681e2'::uuid, 'terapeuta4@example.org'),
  ('096ed192-de1b-4b13-b35e-a1eefbde1bb9'::uuid, 'lectura@example.org'),
  ('57f79513-f822-44e4-8c91-b889c3db439c'::uuid, 'calendario@example.org')
) AS u(id, email);

-- GoTrue necesita una identidad 'email' por usuario para permitir el login
INSERT INTO auth.identities (id, provider_id, user_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
SELECT gen_random_uuid(), u.id::text, u.id,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
FROM auth.users u
-- Solo a quien no tenga identidad (p. ej. la cuenta creada en /instalar)
WHERE NOT EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id = u.id);

-- ------------------------------------------------------------
-- 2. Espacios (consultorios). "Virtual" tiene capacidad ilimitada:
--    dos terapeutas distintos pueden usarlo a la misma hora.
-- ------------------------------------------------------------
INSERT INTO rooms (id, name, type, is_active, unlimited_capacity) VALUES
  ('e885ca33-cee0-4059-a2e2-dd1eb81014ea', 'Consultorio 1',  'consultorio', true, false),
  ('15ef0ec5-561a-47ff-baf4-110a510e2429', 'Consultorio 2',  'consultorio', true, false),
  ('e54509a8-63b9-41b5-acc1-78ad79e86d86', 'Sala de Juntas', 'sala_juntas', true, false),
  ('7cbad35d-310f-43a5-88ae-c5e5c2460db4', 'Virtual',        'otros',       true, true);

-- ------------------------------------------------------------
-- 3. Terapeutas (4)
-- ------------------------------------------------------------
INSERT INTO therapists (
  id, full_name, preferred_name, cedula, specialties, bio_short,
  schedule_days, schedule_times, whatsapp, email, status, is_public, user_id, color_hex
) VALUES
  ('1dce4552-3280-4a41-be4f-7b3b308128e6', 'Ana Ejemplo Pérez', 'Ana', '0000001',
   ARRAY['Ansiedad','Duelo'], 'Terapia cognitivo-conductual para personas adultas.',
   ARRAY['lunes','miércoles'], '{"lunes":["10:00","11:00"],"miércoles":["16:00","17:00"]}',
   '5215500000101', 'terapeuta1@example.org', 'active', true,
   '3fcd7b53-b2e6-4a76-9e81-f37dd8d1d6e6', '#64B5F6'),
  ('eb82835c-d2a5-4316-b8a8-1ef1aad0469a', 'Beto Muestra López', 'Beto', '0000002',
   ARRAY['Pareja','Autoestima'], 'Enfoque humanista e integrativo.',
   ARRAY['martes','jueves'], '{"martes":["12:00","13:00"],"jueves":["18:00"]}',
   '5215500000102', 'terapeuta2@example.org', 'active', true,
   'c107b96b-036a-4701-be10-d08f48b3a9b4', '#81C784'),
  ('0c7b5c5d-1aad-495d-80ae-fecaffec7919', 'Carla Prueba Díaz', 'Carla', '0000003',
   ARRAY['Adolescentes','Familia'], 'Terapia sistémica con adolescentes y familias.',
   ARRAY['viernes'], '{"viernes":["09:00","10:00","11:00"]}',
   '5215500000103', 'terapeuta3@example.org', 'active', true,
   'af6df9dc-6cce-440b-b6fc-244f61b85a5f', '#FFB74D'),
  ('9272bd32-cd1b-4ba7-85be-56d11a0b6737', 'Dani Ficticio Ruiz', 'Dani', '0000004',
   ARRAY['Depresión'], 'Acompañamiento psicodinámico breve.',
   ARRAY['sábado'], '{"sábado":["10:00","11:00"]}',
   '5215500000104', 'terapeuta4@example.org', 'active', false,
   'ae13ec30-e156-4db9-935a-1d55252681e2', '#BA68C8');

-- ------------------------------------------------------------
-- 4. Perfiles. Rol 'admin' = terapeuta (portal /terapeuta).
--    must_change_password = true obliga a cambiar la clave de desarrollo.
-- ------------------------------------------------------------
INSERT INTO profiles (user_id, full_name, role, therapist_id, is_active, username, email, phone, must_change_password) VALUES
  ('80c57d23-08d4-4e76-9b03-6e7ae9564a74', 'Coordinación Ejemplo', 'superadmin', NULL, true, 'admin', 'admin@example.org', '5215500000100', true),
  ('3fcd7b53-b2e6-4a76-9e81-f37dd8d1d6e6', 'Ana Ejemplo Pérez',    'admin', '1dce4552-3280-4a41-be4f-7b3b308128e6', true, 'terapeuta1', 'terapeuta1@example.org', '5215500000101', true),
  ('c107b96b-036a-4701-be10-d08f48b3a9b4', 'Beto Muestra López',   'admin', 'eb82835c-d2a5-4316-b8a8-1ef1aad0469a', true, 'terapeuta2', 'terapeuta2@example.org', '5215500000102', true),
  ('af6df9dc-6cce-440b-b6fc-244f61b85a5f', 'Carla Prueba Díaz',    'admin', '0c7b5c5d-1aad-495d-80ae-fecaffec7919', true, 'terapeuta3', 'terapeuta3@example.org', '5215500000103', true),
  ('ae13ec30-e156-4db9-935a-1d55252681e2', 'Dani Ficticio Ruiz',   'admin', '9272bd32-cd1b-4ba7-85be-56d11a0b6737', true, 'terapeuta4', 'terapeuta4@example.org', '5215500000104', true),
  ('096ed192-de1b-4b13-b35e-a1eefbde1bb9', 'Cuenta de Lectura',    'readonly', NULL, true, 'lectura', 'lectura@example.org', NULL, true),
  ('57f79513-f822-44e4-8c91-b889c3db439c', 'Cuenta de Calendario', 'calendar', NULL, true, 'calendario', 'calendario@example.org', NULL, true);

-- ------------------------------------------------------------
-- 5. Usuarixs / pacientes (10). Teléfonos con formato 52155000000NN.
--    is_free_tier es columna generada (session_fee = 0).
-- ------------------------------------------------------------
INSERT INTO patients (
  id, full_name, preferred_name, age_range, phone, email,
  emergency_contact_name, emergency_contact_phone, reason_for_consultation,
  therapist_id, session_fee, status, onboarding_completed,
  intake_source, session_frequency
) VALUES
  ('631c7c0b-bb5f-439c-ad0f-854cd752bbef', 'Paciente Uno Ejemplo',    'Uno',    '25-34', '5215500000001', 'uno@example.org',    'Contacto Uno',    '5215500000901', 'Ansiedad en el trabajo.',          '1dce4552-3280-4a41-be4f-7b3b308128e6', 200, 'active', true, 'web_form', 'weekly'),
  ('171be402-d456-48fd-bdcb-cd81a93ae5d3', 'Paciente Dos Ejemplo',    'Dos',    '18-24', '5215500000002', NULL,                 'Contacto Dos',    '5215500000902', 'Duelo reciente.',                  '1dce4552-3280-4a41-be4f-7b3b308128e6', 0, 'active', true, 'web_form', 'weekly'),
  ('ce9c3ccb-5122-4309-9c87-eb8a0aa8f8a0', 'Paciente Tres Ejemplo',   'Tres',   '35-44', '5215500000003', 'tres@example.org',   'Contacto Tres',   '5215500000903', 'Dificultades de comunicación.',    '1dce4552-3280-4a41-be4f-7b3b308128e6', 150, 'active', true, 'whatsapp_bot', 'biweekly'),
  ('a097acad-1abf-4c55-b3f4-706a7cb61a83', 'Paciente Cuatro Ejemplo', 'Cuatro', '25-34', '5215500000004', NULL,                 'Contacto Cuatro', '5215500000904', 'Autoestima.',                      'eb82835c-d2a5-4316-b8a8-1ef1aad0469a', 300, 'active', true, 'whatsapp_bot', 'weekly'),
  ('3d256742-6897-4f1d-8202-88a0dd22a621', 'Paciente Cinco Ejemplo',  'Cinco',  '45-54', '5215500000005', 'cinco@example.org',  'Contacto Cinco',  '5215500000905', 'Conflictos de pareja.',            'eb82835c-d2a5-4316-b8a8-1ef1aad0469a', 100, 'active', true, 'web_form', 'weekly'),
  ('61ee4d6d-4dd3-4c3a-9bc3-1e28061de40f', 'Paciente Seis Ejemplo',   'Seis',   '18-24', '5215500000006', NULL,                 'Contacto Seis',   '5215500000906', 'Orientación vocacional.',          '0c7b5c5d-1aad-495d-80ae-fecaffec7919', 150, 'active', true, 'web_form', 'weekly'),
  ('7006c4d1-62ad-490b-b8b4-8156f143913c', 'Paciente Siete Ejemplo',  'Siete',  '25-34', '5215500000007', 'siete@example.org',  'Contacto Siete',  '5215500000907', 'Estrés.',                          '0c7b5c5d-1aad-495d-80ae-fecaffec7919', 0, 'paused', true, 'web_form', 'monthly'),
  ('c559bbc5-8733-4626-a62c-c9a9ed036956', 'Paciente Ocho Ejemplo',   'Ocho',   '35-44', '5215500000008', NULL,                 'Contacto Ocho',   '5215500000908', 'Insomnio.',                        '9272bd32-cd1b-4ba7-85be-56d11a0b6737', 250, 'active', true, 'whatsapp_bot', 'weekly'),
  ('aae6e96c-7fd2-4820-8331-426f8e0c0887', 'Paciente Nueve Ejemplo',  'Nueve',  '55+',   '5215500000009', 'nueve@example.org',  'Contacto Nueve',  '5215500000909', 'Cambios de etapa de vida.',        '9272bd32-cd1b-4ba7-85be-56d11a0b6737', 200, 'discharged', true, 'web_form', 'weekly'),
  ('61c98a25-3cfc-4c2c-ad10-ef9745320dd8', 'Paciente Diez Ejemplo',   'Diez',   '25-34', '5215500000010', NULL,                 'Contacto Diez',   '5215500000910', 'Primera valoración.',              '1dce4552-3280-4a41-be4f-7b3b308128e6', 200, 'active', false, 'web_form', NULL);

UPDATE patients SET discharged_at = now() - interval '10 days'
WHERE id = 'aae6e96c-7fd2-4820-8331-426f8e0c0887';

-- ------------------------------------------------------------
-- 6. Sesiones: fechas relativas a "hoy" para que la demo siempre
--    tenga pasado (atendidas) y futuro (agendadas).
-- ------------------------------------------------------------
INSERT INTO sessions (patient_id, therapist_id, scheduled_at, status, duration_minutes, room_id, session_notes)
VALUES
  -- Pasadas, atendidas
  ('631c7c0b-bb5f-439c-ad0f-854cd752bbef', '1dce4552-3280-4a41-be4f-7b3b308128e6', date_trunc('hour', now()) - interval '7 days',  'attended', 60, 'e885ca33-cee0-4059-a2e2-dd1eb81014ea', 'Sesión de ejemplo: se trabajó respiración.'),
  ('171be402-d456-48fd-bdcb-cd81a93ae5d3', '1dce4552-3280-4a41-be4f-7b3b308128e6', date_trunc('hour', now()) - interval '6 days',  'attended', 60, '7cbad35d-310f-43a5-88ae-c5e5c2460db4', 'Sesión de ejemplo.'),
  ('a097acad-1abf-4c55-b3f4-706a7cb61a83', 'eb82835c-d2a5-4316-b8a8-1ef1aad0469a', date_trunc('hour', now()) - interval '5 days',  'attended', 60, '15ef0ec5-561a-47ff-baf4-110a510e2429', 'Sesión de ejemplo.'),
  ('61ee4d6d-4dd3-4c3a-9bc3-1e28061de40f', '0c7b5c5d-1aad-495d-80ae-fecaffec7919', date_trunc('hour', now()) - interval '4 days',  'attended', 60, 'e885ca33-cee0-4059-a2e2-dd1eb81014ea', NULL),
  ('c559bbc5-8733-4626-a62c-c9a9ed036956', '9272bd32-cd1b-4ba7-85be-56d11a0b6737', date_trunc('hour', now()) - interval '3 days',  'no_show',  60, '15ef0ec5-561a-47ff-baf4-110a510e2429', NULL),
  -- Futuras, agendadas
  ('631c7c0b-bb5f-439c-ad0f-854cd752bbef', '1dce4552-3280-4a41-be4f-7b3b308128e6', date_trunc('hour', now()) + interval '1 day',   'scheduled', 60, 'e885ca33-cee0-4059-a2e2-dd1eb81014ea', NULL),
  ('ce9c3ccb-5122-4309-9c87-eb8a0aa8f8a0', '1dce4552-3280-4a41-be4f-7b3b308128e6', date_trunc('hour', now()) + interval '2 days',  'scheduled', 60, '7cbad35d-310f-43a5-88ae-c5e5c2460db4', NULL),
  ('a097acad-1abf-4c55-b3f4-706a7cb61a83', 'eb82835c-d2a5-4316-b8a8-1ef1aad0469a', date_trunc('hour', now()) + interval '2 days',  'scheduled', 60, '15ef0ec5-561a-47ff-baf4-110a510e2429', NULL),
  ('3d256742-6897-4f1d-8202-88a0dd22a621', 'eb82835c-d2a5-4316-b8a8-1ef1aad0469a', date_trunc('hour', now()) + interval '3 days',  'confirmed', 60, '7cbad35d-310f-43a5-88ae-c5e5c2460db4', NULL),
  ('c559bbc5-8733-4626-a62c-c9a9ed036956', '9272bd32-cd1b-4ba7-85be-56d11a0b6737', date_trunc('hour', now()) + interval '4 days',  'scheduled', 60, '15ef0ec5-561a-47ff-baf4-110a510e2429', NULL);

-- Serie recurrente de ejemplo (semanal, lunes 10:00 en CDMX).
-- La app guarda time_of_day en UTC: 10:00 en CDMX (UTC-6) = 16:00 UTC.
INSERT INTO recurrence_schedules (patient_id, therapist_id, day_of_week, time_of_day, is_active, started_at, interval_weeks, total_instances)
VALUES ('631c7c0b-bb5f-439c-ad0f-854cd752bbef', '1dce4552-3280-4a41-be4f-7b3b308128e6', 1, '16:00', true, current_date, 1, 12);

-- ------------------------------------------------------------
-- 7. Pagos de las sesiones atendidas con cuota > 0.
--    Regla de ejemplo: cuota >= 150 → 80 % terapeuta / 20 % organización.
--    week_label usa el formato ISO "AAAA-Www" que genera la app.
-- ------------------------------------------------------------
INSERT INTO payments (session_id, patient_id, therapist_id, amount, payment_method, receipt_verified, week_label, therapist_share, association_share, verified_at)
SELECT s.id, s.patient_id, s.therapist_id, p.session_fee,
       CASE WHEN p.session_fee >= 250 THEN 'cash' ELSE 'transfer' END::payment_method,
       true, to_char(s.scheduled_at, 'IYYY-"W"IW'),
       CASE WHEN p.session_fee >= 150 THEN round(p.session_fee * 0.8, 2) ELSE p.session_fee END,
       CASE WHEN p.session_fee >= 150 THEN round(p.session_fee * 0.2, 2) ELSE 0 END,
       s.scheduled_at + interval '3 hours'
FROM sessions s
JOIN patients p ON p.id = s.patient_id
WHERE s.status = 'attended' AND p.session_fee > 0;

-- ------------------------------------------------------------
-- 8. Solicitudes pendientes de aprobación (2 ejemplos)
-- ------------------------------------------------------------
INSERT INTO pending_approvals (type, status, requested_by_user_id, requested_by_role, patient_id, payload_before, payload_requested, requester_notes)
VALUES
  ('fee_change', 'pending', '3fcd7b53-b2e6-4a76-9e81-f37dd8d1d6e6', 'admin',
   'ce9c3ccb-5122-4309-9c87-eb8a0aa8f8a0', '{"session_fee":150}'::jsonb,
   '{"new_fee":200,"reason":"Ajuste acordado en sesión (ejemplo)."}'::jsonb,
   'Solicitud de ejemplo.'),
  ('patient_discharge', 'pending', 'c107b96b-036a-4701-be10-d08f48b3a9b4', 'admin',
   '3d256742-6897-4f1d-8202-88a0dd22a621', NULL,
   '{"reason":"Objetivos terapéuticos alcanzados (ejemplo)."}'::jsonb,
   'Solicitud de ejemplo.');

-- ------------------------------------------------------------
-- 9. Eventos, solicitud de ingreso, recordatorio y donativo
-- ------------------------------------------------------------
INSERT INTO calendar_events (title, description, starts_at, ends_at, is_public, created_by) VALUES
  ('Taller de ejemplo: manejo del estrés', 'Evento público de demostración.',
   date_trunc('day', now()) + interval '10 days 18 hours', date_trunc('day', now()) + interval '10 days 20 hours',
   true, '80c57d23-08d4-4e76-9b03-6e7ae9564a74'),
  ('Reunión interna de equipo', 'Evento privado de demostración.',
   date_trunc('day', now()) + interval '5 days 15 hours', date_trunc('day', now()) + interval '5 days 16 hours',
   false, '80c57d23-08d4-4e76-9b03-6e7ae9564a74');

INSERT INTO intake_submissions (
  full_name, preferred_name, age_range, phone, email, emergency_contact_name,
  emergency_contact_phone, reason_for_consultation, preferred_therapist_id, preferred_days, status
) VALUES (
  'Persona Solicitante Ejemplo', 'Solicitante', '25-34', '5215500000011', 'solicitante@example.org',
  'Contacto Solicitante', '5215500000911', 'Quisiera iniciar un proceso (ejemplo).',
  '1dce4552-3280-4a41-be4f-7b3b308128e6', ARRAY['lunes','miércoles'], 'pending'
);

INSERT INTO user_reminders (user_id, title, body, due_at) VALUES
  ('80c57d23-08d4-4e76-9b03-6e7ae9564a74', 'Revisar pagos de la semana', 'Recordatorio de ejemplo.', now() + interval '1 day');

INSERT INTO donations (donor_name, amount, payment_method, reason, recorded_by) VALUES
  ('Donante Anónimo de Ejemplo', 500, 'transfer', 'Donativo de demostración', '80c57d23-08d4-4e76-9b03-6e7ae9564a74');

COMMIT;
