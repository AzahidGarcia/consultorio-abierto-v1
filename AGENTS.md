# AGENTS.md — guía corta para programadores y agentes de IA

Lee esto primero; abre otros archivos solo si la tarea lo pide.

## Qué es

Sistema de código abierto para prácticas con citas (psicología, nutrición, tutorías...):
sitio público con solicitud de atención, agenda, expedientes, pagos con reparto, aprobaciones,
documentos, asistente de IA interno y bot de WhatsApp opcional. Cambia de nicho sin tocar código.

## Stack

- `web/`: Next.js 16 (App Router) + React 19 + Tailwind 4 + TypeScript. Ojo: Next 16 cambia APIs;
  ver `web/AGENTS.md` y `node_modules/next/dist/docs/` antes de usar una API de Next.
- Base de datos: Supabase (Postgres + RLS + Auth + Storage). Sin ORM: `@supabase/ssr`.
- `bot/`: Python 3.11 + FastAPI (WhatsApp vía Evolution API). Opcional.
- Pruebas: `node --test` (reglas puras), Playwright (`e2e/`), SQL de RLS (`supabase/tests/`).

## Roles (quien decide de verdad: `web/src/proxy.ts` + RLS)

| Rol | Quién es | Rutas |
|---|---|---|
| `superadmin` | coordinación | `/admin/*` |
| `admin` | profesional (terapeuta); lo sensible pasa por Aprobaciones | `/terapeuta/*` |
| `readonly` | solo lectura | `/admin/reportes` |
| `calendar` | solo calendario | `/calendario` |

Todos pueden abrir `/seguridad` (verificación en dos pasos).

## Mapa de carpetas

| Carpeta | Qué hay |
|---|---|
| `web/src/app/(public)` | Sitio público y formulario de solicitud |
| `web/src/app/(admin)`, `(terapeuta)`, `(calendario)` | Panel por rol (layouts con la navegación) |
| `web/src/app/api/*` | API: cada ruta revisa sesión y rol (`lib/auth.ts`) |
| `web/src/lib/domain/` | Reglas de dinero y tiempo (pagos, reparto, semanas CDMX) |
| `web/src/lib/asistente/` | Asistente de IA: `nucleo.ts` (puro, probado) y `contexto.ts` (por rol) |
| `web/src/lib/pagos-en-linea/` | Stripe y Mercado Pago (opcional) |
| `web/src/config/` | `nichos.ts` (palabras por tipo de práctica), `site.ts` (marca), `apariencia.ts` (temas) |
| `web/src/lib/idiomas/`, `web/src/idiomas/` | Traductor de las pantallas y un catálogo por idioma (la clave es el texto en español) |
| `web/src/components/` | UI: `ui/` (base), `layout/`, `modules/` (por pantalla), `asistente/`, `apariencia/` |
| `web/tests/` | Pruebas unitarias de reglas puras |
| `supabase/migrations/` | Esquema, RLS y funciones SQL numeradas (la última definición manda) |
| `supabase/instalacion-completa.sql` | Todas las migraciones en un archivo (generado) |
| `e2e/` | Playwright en 6 navegadores/pantallas (`pruebas/`, `capturas/`) |
| `scripts/mapa/` | Genera `docs/MAPA.md` e `impacto` |
| `scripts/tests/` | Pruebas de API contra un Supabase de pruebas |
| `docs/` | Manuales, decisiones, operación y mapa |

## Dónde viven las reglas de negocio

Cada regla vive en un solo lugar y lo demás la llama: `lib/domain/pagos.ts` (registrar pago),
`lib/domain/reglas-pago.ts` (reparto), `lib/domain/tiempo.ts` (fechas), `lib/conflict-checker.ts`,
`lib/availability.ts`, `lib/auth.ts` (permisos) y funciones SQL en `supabase/migrations/`.
Antes de cambiar una: `npm run impacto -- <funcion>` y revisa `docs/MAPA.md`.

## Comandos

```bash
cd web && npm install            # instalar (Node >= 20.9; CI usa Node 22)
cd web && npm run dev            # desarrollo en http://localhost:3000 (necesita web/.env.local)
cd web && npm test               # pruebas unitarias
cd web && npx tsc --noEmit       # tipos (no hay lint aparte: tipos + build)
cd web && npm run build          # build de producción
npm run mapa                     # (raíz) regenera docs/MAPA.md; npm run mapa:check lo revisa
npm run impacto -- registrarPago # (raíz) quién llama a una función, directa e indirectamente
npm run sql:instalacion          # (raíz) regenera supabase/instalacion-completa.sql; :check lo revisa
cd e2e && npx playwright test --project=escritorio-chromium   # e2e: ver e2e/README.md (Supabase local)
psql "$DB_URL" -f supabase/tests/rls_test.sql                 # permisos RLS
```

## Convenciones

- Español en textos, nombres nuevos y comentarios. Código sencillo y comentado (el porqué).
- Migraciones: archivo nuevo con el siguiente número (`050_...sql`); nunca edites una vieja.
  Después corre `npm run sql:instalacion` y sube el archivo generado.
- Todo texto visible pasa por `t()` / `tn()` (`useT()` en cliente, `await getT()` en servidor), con frases completas y
  `{variables}`. Después: `node scripts/idiomas/extrae-textos.mjs`. Guía: `scripts/idiomas/README.md`.
- UI: solo tokens de apariencia (`bg-brand-*`, `text-brand-*`, `rounded-tema`, `font-titulos`),
  nunca colores fijos. Palabras del nicho como variable (`t('Agregar {persona}')`), nunca "paciente" a mano.
- Llaves y secretos solo en variables de entorno del servidor (`web/.env.example` las lista).
  Nada secreto con prefijo `NEXT_PUBLIC_`.
- Regla nueva o cambiada → prueba en `web/tests/` y `npm run mapa` en el mismo commit.

## Qué NO hacer

- No uses `SUPABASE_SERVICE_ROLE_KEY` ni el cliente de servicio en el navegador.
- No corras `supabase/seed.sql` en producción (usuarios y contraseña de ejemplo).
- No te saltes Aprobaciones ni RLS (p. ej. escribir con service role lo que un rol no puede).
- No le des herramientas, acciones ni acceso a datos al asistente de IA (ver abajo).
- No pongas datos reales de personas en pruebas, capturas ni issues.

## Asistente de IA interno

Solo responde texto: sin herramientas, sin base de datos, sin memoria entre peticiones.
Proveedor por variables `ASISTENTE_*` (openai/compatibles y locales, anthropic, gemini, demo).
El modelo solo recibe la guía de las pantallas del rol de la sesión. Defensas en
`web/src/app/api/asistente/route.ts` (Origin, JSON, 64 KB, límite por persona, no-store) y
pruebas en `web/tests/asistente*.test.ts` y `e2e/pruebas/27-asistente.spec.ts`.
Proveedores, variables y tabla de defensas: `docs/manual-tecnico.md`, sección "Asistente de IA".

## Cómo verificar un cambio

1. `cd web && npx tsc --noEmit && npm test && npm run build`
2. `npm run mapa:check` y `npm run sql:instalacion:check` (en la raíz)
3. Si tocaste permisos o SQL: `supabase/tests/rls_test.sql`; si tocaste pantallas: e2e del área
4. Revisa con cada rol que corresponda (usuarios de ejemplo en `supabase/seed.sql`)

## Para leer más (solo si hace falta)

- `docs/MAPA.md`: quién llama a cada regla (generado)
- `docs/DECISIONES.md`: valores por defecto y por qué
- `docs/manual-tecnico.md`: instalación, variables, nichos, pagos, apariencia, asistente
- `docs/manual-usuario.md`: uso por rol; `docs/OPERACION.md`: respaldos y monitoreo
- `SECURITY.md`: reportar vulnerabilidades
