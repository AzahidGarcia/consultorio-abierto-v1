# Suite de pruebas — Consultorio Abierto

Scripts de verificación del sistema. Cada suite imprime una tabla `PASS/FAIL` y termina con código de salida `0` (todo OK) o `1` (algún fallo).

## Requisitos

```bash
cd scripts/tests
npm install   # instala node-fetch + dotenv (solo la primera vez)
```

## Variables de entorno

Copia `.env.example` a `.env` y completa:

```bash
cp .env.example .env
```

| Variable | Descripción |
|----------|-------------|
| `SUPABASE_URL` | URL del proyecto Supabase |
| `SUPABASE_SERVICE_KEY` | Service role key (para pruebas negativas sin pasar por auth) |
| `WEB_URL` | URL base del portal (p. ej. http://localhost:3000) |
| `ADMIN_USER` / `ADMIN_PASS` | Credenciales superadmin |
| `TERAPEUTA_USER` / `TERAPEUTA_PASS` | Credenciales de una cuenta terapeutx de prueba |
| `READONLY_USER` / `READONLY_PASS` | Credenciales de una cuenta readonly de prueba |
| `TEST_PATIENT_OWN` | UUID de un paciente que pertenece al terapeutx de prueba |
| `TEST_PATIENT_OTHER` | UUID de un paciente que NO pertenece al terapeutx de prueba |
| `TEST_THERAPIST_OWN` | UUID del therapists row del terapeutx de prueba |
| `TEST_THERAPIST_OTHER` | UUID de otro therapist distinto |
| `TEST_ROOM_ID` | UUID de un consultorio activo |
| `TEST_SERIES_OWN` | UUID de una recurrence_schedule del terapeutx de prueba (si existe) |
| `TEST_SERIES_OTHER` | UUID de una recurrence_schedule de otro terapeutx |

## Seguridad al correr contra un entorno real

Usa siempre cuentas de prueba creadas para esto, nunca cuentas personales.

| Suite | Seguro en producción | Notas |
|-------|---------------------|-------|
| C.1 smoke-roles | ✅ Solo lectura (GET) | No crea datos |
| C.2 permissions | ✅ Solo lectura + rechazos esperados | No modifica datos reales |
| C.3 business-rules | ⚠️ Crea datos de prueba prefijados `ZZ-TEST` y los limpia | Usar con cuenta de prueba |
| C.4 availability | ✅ Solo GET a /api/availability | No crea datos |
| C.5 integrity | ✅ Solo lectura a Supabase | Reporta, nunca borra |

## Cómo correr

```bash
# Suite individual
node smoke-roles.js
node permissions.js
node business-rules.js
node availability.js
node integrity.js

# Todas (seguras para producción únicamente)
node run-all.js --safe-only

# Todas incluyendo las que crean datos de prueba
node run-all.js
```

## Leer la salida

Cada prueba imprime:
```
[PASS] Nombre del caso de prueba
[FAIL] Nombre del caso de prueba — esperado 403, recibido 200
```

Al final un resumen:
```
══════════════════════════
RESULTADO: 12 PASS / 0 FAIL
Código de salida: 0
══════════════════════════
```
