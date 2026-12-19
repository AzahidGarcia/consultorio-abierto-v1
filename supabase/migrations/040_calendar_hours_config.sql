-- Add calendar hour range to system_config defaults
INSERT INTO system_config (key, value, label, description)
VALUES
  ('calendar_start_hour', '8'::jsonb, 'Hora inicio calendario', 'Hora de inicio visible en la vista de calendario y espacios (24h, 0-12)'),
  ('calendar_end_hour', '22'::jsonb, 'Hora fin calendario', 'Hora de fin visible en la vista de calendario y espacios (24h, 13-27 para incluir madrugada)')
ON CONFLICT (key) DO NOTHING;
