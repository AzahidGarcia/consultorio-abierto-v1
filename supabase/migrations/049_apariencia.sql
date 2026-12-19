-- ============================================================
-- Migración 049 — Apariencia del sitio (Panel → Apariencia)
--
-- La apariencia (colores, fuentes, esquinas y orden de las secciones
-- de inicio) se guarda en system_config con la llave 'apariencia'.
-- El sitio público la lee sin sesión, así que anon necesita leer
-- ESA llave y ninguna otra: el resto de system_config son reglas
-- internas (porcentajes, plazos) que siguen solo para usuarios con sesión.
-- Escribirla sigue siendo solo de superadmin (política superadmin_write de 025).
--
-- Deshacer:
--   DROP POLICY IF EXISTS "anon_lee_apariencia" ON public.system_config;
--   REVOKE SELECT ON public.system_config FROM anon;
--   DELETE FROM public.system_config WHERE key = 'apariencia';
-- ============================================================

BEGIN;

GRANT SELECT ON public.system_config TO anon;

DROP POLICY IF EXISTS "anon_lee_apariencia" ON public.system_config;
CREATE POLICY "anon_lee_apariencia" ON public.system_config
  FOR SELECT TO anon
  USING (key = 'apariencia');

COMMIT;
