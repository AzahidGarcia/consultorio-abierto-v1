-- ============================================================
-- Migración 052 — Idioma de cada cuenta e idioma general
--
-- 1. profiles.idioma: el idioma que eligió cada persona. Así la sigue en
--    cualquier equipo (antes solo vivía en una cookie del navegador).
--    NULL = no ha elegido: ve el idioma general.
--    Cada quien cambia el suyo con el selector (la app escribe con la
--    sesión de esa persona, así que pasa por RLS); coordinación puede
--    fijarlo al crear o editar una cuenta (desde el servidor, después de
--    validar que es superadmin).
-- 2. Idioma general de la plataforma: system_config, llave 'idioma_general'
--    (valor JSON de texto, por ejemplo "en"). Lo cambia coordinación en
--    Panel → Configuración; sin la llave se usa la variable
--    IDIOMA_POR_DEFECTO de la instalación. El sitio público lo lee sin
--    sesión, así que anon puede leer ESA llave y ninguna otra (igual que
--    'apariencia' en la 049). Escribirla sigue siendo solo de superadmin
--    (política superadmin_write de 025).
--
-- AL AGREGAR UN IDIOMA a la app (IDIOMAS en web/src/lib/idiomas/nucleo.ts)
-- hay que ampliar la lista del CHECK con una migración nueva. La prueba
-- web/tests/idiomas.test.ts compara esta lista con IDIOMAS y falla si no
-- coinciden.
--
-- Deshacer:
--   DROP POLICY IF EXISTS "anon_lee_idioma_general" ON public.system_config;
--   DELETE FROM public.system_config WHERE key = 'idioma_general';
--   REVOKE UPDATE (idioma) ON public.profiles FROM authenticated;
--   ALTER TABLE public.profiles DROP COLUMN IF EXISTS idioma;
-- ============================================================

BEGIN;

-- 1. Idioma de cada cuenta
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS idioma text NULL
  CONSTRAINT profiles_idioma_valido
  CHECK (idioma IN ('es-MX', 'es-419', 'en', 'en-GB', 'zh-CN', 'ja', 'pt-BR', 'pt-PT', 'de'));

COMMENT ON COLUMN public.profiles.idioma IS
  'Idioma que eligió la persona (NULL = usa el idioma general). Ver migración 052.';

-- Cada quien puede cambiar SU idioma: la política profiles_own_update (045)
-- ya limita el UPDATE a su propia fila; aquí solo se suma la columna a las
-- que el rol authenticated puede escribir (full_name, phone, last_seen_at).
GRANT UPDATE (idioma) ON public.profiles TO authenticated;

-- 2. Idioma general: el sitio público lo lee sin sesión
DROP POLICY IF EXISTS "anon_lee_idioma_general" ON public.system_config;
CREATE POLICY "anon_lee_idioma_general" ON public.system_config
  FOR SELECT TO anon
  USING (key = 'idioma_general');

COMMIT;
