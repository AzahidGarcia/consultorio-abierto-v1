-- ============================================================
-- Migración 044 — Tabla de archivo sessions_descartadas
-- ============================================================
-- Crea tabla de archivo para sesiones fantasma u otros registros
-- que deben preservarse fuera de la tabla activa.
--
-- Esquema idéntico a sessions (sin constraints ni índices —
-- es solo archivo). Restauración: INSERT INTO sessions SELECT *
-- FROM sessions_descartadas ON CONFLICT (id) DO NOTHING.
-- ============================================================

CREATE TABLE IF NOT EXISTS sessions_descartadas AS
  SELECT * FROM sessions LIMIT 0;

COMMENT ON TABLE sessions_descartadas IS
  'Archivo de sesiones removidas de la tabla activa. Restaurables vía INSERT INTO sessions SELECT * FROM sessions_descartadas ON CONFLICT (id) DO NOTHING.';
