-- ============================================================
-- Datos de demostración para las capturas de los manuales.
-- Se carga DESPUÉS de supabase/seed.sql, solo en una base local.
-- Todos los nombres son inventados: no corresponden a personas reales.
-- Los correos usan example.org y los teléfonos son ficticios.
-- ============================================================
BEGIN;

-- Nombres más naturales que "Paciente Uno Ejemplo" para que las pantallas se lean bien
UPDATE patients p SET full_name = v.nombre, preferred_name = v.corto
FROM (VALUES
  ('631c7c0b-bb5f-439c-ad0f-854cd752bbef', 'Lucía Herrera Campos',   'Lucía'),
  ('171be402-d456-48fd-bdcb-cd81a93ae5d3', 'Mateo Rivas Ortega',     'Mateo'),
  ('ce9c3ccb-5122-4309-9c87-eb8a0aa8f8a0', 'Sofía Navarro Ruiz',     'Sofía'),
  ('a097acad-1abf-4c55-b3f4-706a7cb61a83', 'Andrés Molina Vega',     'Andrés'),
  ('3d256742-6897-4f1d-8202-88a0dd22a621', 'Valeria Castro Ibarra',  'Vale'),
  ('61ee4d6d-4dd3-4c3a-9bc3-1e28061de40f', 'Emiliano Soto Reyes',    'Emi'),
  ('7006c4d1-62ad-490b-b8b4-8156f143913c', 'Renata Flores Luna',     'Renata'),
  ('c559bbc5-8733-4626-a62c-c9a9ed036956', 'Joaquín Peña Duarte',    'Joaquín'),
  ('aae6e96c-7fd2-4820-8331-426f8e0c0887', 'Elena Guzmán Arias',     'Elena'),
  ('61c98a25-3cfc-4c2c-ad10-ef9745320dd8', 'Tomás Aguilar Salas',    'Tomás')
) AS v(id, nombre, corto)
WHERE p.id = v.id::uuid;

-- Correos y contactos de emergencia coherentes con los nombres (siguen siendo ficticios)
UPDATE patients SET
  email = CASE WHEN email IS NULL THEN NULL
               ELSE lower(translate(preferred_name, 'áéíóúÁÉÍÓÚñ', 'aeiouAEIOUn')) || '@example.org' END,
  emergency_contact_name = 'Familiar de ' || preferred_name;

UPDATE therapists t SET full_name = v.nombre
FROM (VALUES
  ('1dce4552-3280-4a41-be4f-7b3b308128e6', 'Ana Morales Pérez'),
  ('eb82835c-d2a5-4316-b8a8-1ef1aad0469a', 'Beto Linares López'),
  ('0c7b5c5d-1aad-495d-80ae-fecaffec7919', 'Carla Fuentes Díaz'),
  ('9272bd32-cd1b-4ba7-85be-56d11a0b6737', 'Dani Cervantes Ruiz')
) AS v(id, nombre)
WHERE t.id = v.id::uuid;
UPDATE profiles pr SET full_name = t.full_name FROM therapists t WHERE pr.therapist_id = t.id;
UPDATE profiles SET full_name = 'Mariana Coordinación' WHERE username = 'admin';

UPDATE intake_submissions SET full_name = 'Paula Domínguez Mora', preferred_name = 'Paula',
  reason_for_consultation = 'Me gustaría empezar un proceso por estrés en el trabajo.'
WHERE email = 'solicitante@example.org';

-- Sesiones repartidas en la semana actual (lunes a sábado, hora de CDMX) para que
-- agenda y calendario se vean como en un consultorio real. Las que ya pasaron
-- quedan como atendidas con una nota; las futuras, agendadas o confirmadas.
WITH base AS (SELECT date_trunc('week', now() AT TIME ZONE 'America/Mexico_City') AS lunes),
citas AS (
  SELECT v.paciente::uuid AS paciente, v.terapeuta::uuid AS terapeuta, v.sala::uuid AS sala, v.estado,
         ((SELECT lunes FROM base) + v.dia * interval '1 day' + v.hora * interval '1 hour') AT TIME ZONE 'America/Mexico_City' AS cuando
  FROM (VALUES
    -- Ana: Mateo, Sofía, Tomás
    ('171be402-d456-48fd-bdcb-cd81a93ae5d3', '1dce4552-3280-4a41-be4f-7b3b308128e6', 1, 12, 'confirmed', '7cbad35d-310f-43a5-88ae-c5e5c2460db4'),
    ('ce9c3ccb-5122-4309-9c87-eb8a0aa8f8a0', '1dce4552-3280-4a41-be4f-7b3b308128e6', 2, 17, 'scheduled', 'e885ca33-cee0-4059-a2e2-dd1eb81014ea'),
    ('61c98a25-3cfc-4c2c-ad10-ef9745320dd8', '1dce4552-3280-4a41-be4f-7b3b308128e6', 3, 11, 'confirmed', 'e885ca33-cee0-4059-a2e2-dd1eb81014ea'),
    ('171be402-d456-48fd-bdcb-cd81a93ae5d3', '1dce4552-3280-4a41-be4f-7b3b308128e6', 4, 13, 'scheduled', '7cbad35d-310f-43a5-88ae-c5e5c2460db4'),
    -- Beto: Andrés, Vale
    ('a097acad-1abf-4c55-b3f4-706a7cb61a83', 'eb82835c-d2a5-4316-b8a8-1ef1aad0469a', 0, 12, 'scheduled', '15ef0ec5-561a-47ff-baf4-110a510e2429'),
    ('3d256742-6897-4f1d-8202-88a0dd22a621', 'eb82835c-d2a5-4316-b8a8-1ef1aad0469a', 2, 18, 'confirmed', '15ef0ec5-561a-47ff-baf4-110a510e2429'),
    ('a097acad-1abf-4c55-b3f4-706a7cb61a83', 'eb82835c-d2a5-4316-b8a8-1ef1aad0469a', 3, 16, 'scheduled', '15ef0ec5-561a-47ff-baf4-110a510e2429'),
    -- Carla: Emiliano
    ('61ee4d6d-4dd3-4c3a-9bc3-1e28061de40f', '0c7b5c5d-1aad-495d-80ae-fecaffec7919', 1, 9,  'scheduled', 'e885ca33-cee0-4059-a2e2-dd1eb81014ea'),
    ('61ee4d6d-4dd3-4c3a-9bc3-1e28061de40f', '0c7b5c5d-1aad-495d-80ae-fecaffec7919', 4, 10, 'confirmed', 'e885ca33-cee0-4059-a2e2-dd1eb81014ea'),
    -- Dani: Joaquín
    ('c559bbc5-8733-4626-a62c-c9a9ed036956', '9272bd32-cd1b-4ba7-85be-56d11a0b6737', 5, 11, 'scheduled', '7cbad35d-310f-43a5-88ae-c5e5c2460db4')
  ) AS v(paciente, terapeuta, dia, hora, estado, sala)
)
INSERT INTO sessions (patient_id, therapist_id, scheduled_at, status, duration_minutes, room_id, session_notes)
SELECT paciente, terapeuta, cuando,
       (CASE WHEN cuando < now() THEN 'attended' ELSE estado END)::session_status,
       50, sala,
       CASE WHEN cuando < now()
            THEN 'Sesión de ejemplo: se revisaron avances de la semana y se acordó una tarea breve para la próxima sesión.'
       END
FROM citas;

COMMIT;
