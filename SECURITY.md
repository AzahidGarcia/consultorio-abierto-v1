# Seguridad

Si encuentras una vulnerabilidad, por favor **no abras un issue público**.
Usa la opción "Report a vulnerability" (GitHub Security Advisories) de este repositorio
para avisar en privado. Incluye pasos para reproducirla y el impacto que ves.

Antes de desplegar en producción:

- Nunca subas archivos `.env` / `.env.local` ni llaves `service_role`.
- Cambia todas las contraseñas de los usuarios de `supabase/seed.sql`
  (son solo para desarrollo local) o no corras el seed en producción.
- Revisa que tus buckets de Storage sean privados (las migraciones los crean así).

