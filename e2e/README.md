# Pruebas de punta a punta (Playwright)

Abren el sistema en navegadores reales y prueban cada función como lo haría
una persona: instalación (`/instalar`), sitio público y solicitud, inicio de
sesión, panel de coordinación (agenda, fichas, pagos, reportes, exportación),
portal de terapeutas, pago en línea simulado y recuperación de contraseña.

Cada prueba corre en 6 combinaciones de navegador y pantalla: escritorio
(Chromium, Firefox y WebKit/Safari), celular Android (Pixel 7), iPhone 13 e
iPad. En todas se revisa que la página no tenga errores de JavaScript ni
se desborde a lo ancho.

**Corren solas en GitHub** (job `e2e` de `.github/workflows/ci.yml`) contra un
Supabase local con `supabase/seed.sql`. Lo que necesita cuentas reales se
simula: el pago en línea se prueba con avisos firmados como los de Stripe y
una llave de prueba; el correo llega al buzón local de Supabase (Mailpit);
el bot de WhatsApp no se prueba aquí.

## Correrlas en tu computadora

Necesitas Node 20.9+, Docker y la CLI de Supabase.

```bash
supabase init                      # solo si no existe supabase/config.toml
supabase start                     # aplica migraciones (y el seed si está activo)
# web/.env.local con las llaves de `supabase status`, más:
#   CLAVE_INSTALACION=clave-de-prueba-e2e
#   PAGOS_EN_LINEA=stripe  STRIPE_SECRET_KEY=sk_test_falsa  STRIPE_WEBHOOK_SECRET=whsec_prueba_e2e_1234567890
#   NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000  NEXT_PUBLIC_NICHO=psicologia-comunitaria
#   ASISTENTE_PROVEEDOR=demo   (asistente de IA con respuesta fija, sin red)
cd web && npm run build && npm start &
cd e2e && npm install && npx playwright install
export SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=<service_role> STRIPE_WEBHOOK_SECRET=whsec_prueba_e2e_1234567890
npx playwright test --project=escritorio-chromium   # o sin --project para todas
```

`00-instalacion` necesita una base **sin** datos de ejemplo (crea la primera
cuenta); en CI corre antes de cargar `seed.sql`. Nunca apuntes estas pruebas
a producción: crean pagos y solicitudes de prueba.

## Capturas para los manuales

`playwright.capturas.config.ts` no prueba nada: recorre el sistema y guarda las
capturas de `docs/img/` que usan los manuales. Los pasos están en el manual
técnico, sección 16.
