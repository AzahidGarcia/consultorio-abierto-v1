# Manual técnico · Consultorio Abierto

**Español** · [English](en/manual-tecnico.md) · [简体中文](zh-CN/manual-tecnico.md) · [日本語](ja/manual-tecnico.md) · [Português](pt-BR/manual-tecnico.md) · [Deutsch](de/manual-tecnico.md)

Para quien instala, despliega o mantiene Consultorio Abierto. Trae diagramas de
la arquitectura y los flujos, y capturas reales de la instalación guiada. Las secciones 4
y 14 se pueden seguir sin programar (solo con el navegador); el resto supone que
sabes usar una terminal y Git, no que conoces este código. La versión corta del
camino sin programar está en el README.

**Índice**

1. [Cómo está armado](#1-cómo-está-armado)
2. [Stack gratuito y sus límites](#2-stack-gratuito-y-sus-límites)
3. [Instalación local](#3-instalación-local)
4. [Instalación en producción, paso a paso](#4-instalación-en-producción-paso-a-paso)
5. [Variables de entorno](#5-variables-de-entorno)
6. [Correo: recuperar contraseña](#6-correo-recuperar-contraseña)
7. [Verificación en dos pasos](#7-verificación-en-dos-pasos)
8. [Respaldos y recuperación](#8-respaldos-y-recuperación)
9. [Mapa de dependencias y `npm run impacto`](#9-mapa-de-dependencias-y-npm-run-impacto)
10. [Pruebas y revisión automática](#10-pruebas-y-revisión-automática)
11. [Bot de WhatsApp (opcional)](#11-bot-de-whatsapp-opcional)
12. [Problemas comunes](#12-problemas-comunes)
13. [Agregar un nicho (tipo de práctica)](#13-agregar-un-nicho-tipo-de-práctica)
14. [Pago en línea (opcional)](#14-pago-en-línea-opcional)
15. [Opciones de privacidad](#15-opciones-de-privacidad)
16. [Capturas de los manuales](#16-capturas-de-los-manuales)
17. [Glosario técnico](#17-glosario-técnico)
18. [Apariencia: temas y tokens de diseño](#18-apariencia-temas-y-tokens-de-diseño)
19. [Cómo pedirle a una IA que te ayude a editarlo o adaptarlo a tu negocio](#19-cómo-pedirle-a-una-ia-que-te-ayude-a-editarlo-o-adaptarlo-a-tu-negocio)
20. [Asistente de IA](#asistente-de-ia)
21. [Idiomas](#idiomas)
22. [Requisitos y dispositivos compatibles](#requisitos-y-dispositivos-compatibles-resumen)

### Ruta rápida: ¿por dónde empiezo?

```mermaid
flowchart TD
  A[Quiero usar Consultorio Abierto] --> B{¿Sabes usar una terminal y Git?}
  B -- No --> C["Camino sin programar (README)<br/>Supabase + hosting con botón"]
  C --> D["4.1 Crear Supabase y pegar instalacion-completa.sql"]
  D --> E["4.3 Desplegar la web con el botón del hosting"]
  E --> F["4.2 Abrir /instalar y crear la primera cuenta"]
  B -- Sí --> G{¿Para probar o para producción?}
  G -- Probar --> H["3. Instalación local con Supabase CLI y Docker"]
  G -- Producción --> I["4. Instalación en producción con la CLI"]
  F --> J["Opcional: 6. Correo · 7. Dos pasos · 14. Pago en línea · 11. Bot"]
  I --> J
```

> [!WARNING]
> Nunca corras `supabase/seed.sql` en producción (crea cuentas de ejemplo con una
> contraseña conocida) y nunca pongas la llave `service_role` en el navegador ni en
> un repositorio público.

---

## 1. Cómo está armado

```mermaid
flowchart LR
  N[Navegador<br/>celular, tableta o PC] --> W
  subgraph W["web/ · Next.js 16 (App Router)"]
    PX[proxy.ts<br/>sesión, rol y dos pasos] --> PG[Páginas<br/>público · /admin · /terapeuta · /calendario]
    PX --> API["/api/*<br/>revisan rol y pertenencia"]
  end
  subgraph S["Supabase (un proyecto)"]
    DB[(Postgres<br/>tablas · RLS · funciones)]
    AU[Auth<br/>cuentas · TOTP · correos]
    ST[Storage<br/>buckets privados]
  end
  PG --> DB
  API --> DB
  API --> AU
  API --> ST
  BOT["bot/ (opcional)<br/>FastAPI + tareas programadas"] --> DB
  WA[WhatsApp<br/>Evolution API] <--> BOT
  PAY["Stripe o Mercado Pago<br/>(opcional)"] -- avisos firmados --> API
```

**Cómo viaja una petición protegida.** La sesión se revisa dos veces: en el código
y en la base de datos.

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as proxy.ts
  participant R as Ruta /api
  participant D as Postgres (RLS)
  B->>P: Petición con cookie de sesión
  P->>P: ¿Sesión válida? ¿Rol permitido? ¿Dos pasos al día?
  P-->>B: Redirige a /login o /verificar-2fa si falta algo
  P->>R: Continúa
  R->>R: Revisa rol y que el registro le pertenezca
  R->>D: Consulta con el JWT de la persona
  D->>D: RLS filtra filas por rol y terapeuta
  D-->>R: Solo las filas permitidas
  R-->>B: Respuesta
```

**Tablas principales** (simplificado; el detalle está en `supabase/migrations/`):

```mermaid
erDiagram
  profiles ||--o| therapists : "cuenta de"
  therapists ||--o{ patients : atiende
  patients ||--o{ sessions : tiene
  therapists ||--o{ sessions : da
  rooms ||--o{ sessions : "se usa en"
  patients ||--o{ recurrence_schedules : "serie de"
  sessions ||--o{ payments : "se paga con"
  patients ||--o{ cobros_en_linea : "liga de pago"
  pending_approvals }o--|| patients : "sobre"
  intake_submissions }o--o| therapists : "prefiere"
  profiles ||--o{ audit_log : "queda en bitácora"
```

- **Dos capas de permisos.** Cada ruta de `/api` revisa rol y pertenencia en
  TypeScript, y además Postgres aplica RLS: las consultas con sesión viajan con el
  JWT de la persona. Si una capa falla, la otra sigue protegiendo.
- **Reglas de negocio en un solo lugar.** Pagos (`web/src/lib/domain/pagos.ts`,
  `reglas-pago.ts`), fechas (`tiempo.ts`), agenda (`conflict-checker.ts`,
  `availability.ts`), permisos (`auth.ts`) y verificación en dos pasos (`mfa.ts`).
  Todo lo demás las llama. Ver la sección 9.
- **Marca y textos** en `web/src/config/site.ts`.
- **Sin servidor propio:** la web corre en un servicio serverless y todo lo demás
  en Supabase. El bot es la única pieza que necesita un proceso encendido.

---

## 2. Stack gratuito y sus límites

Cifras leídas en las páginas oficiales el 18 de diciembre de 2026. Revísalas antes
de decidir: cambian sin aviso.

| Pieza | Servicio | Qué da gratis | Qué hay que saber |
|---|---|---|---|
| Base, Auth y archivos | Supabase Free | 500 MB de base, 1 GB de archivos, 5 GB de transferencia, 50,000 usuarios activos al mes, 2 proyectos activos | **Sin respaldos automáticos** (sección 8). El proyecto **se pausa tras 1 semana sin actividad**. La verificación en dos pasos con app (TOTP) es gratis; por SMS no. |
| Correo de cuenta | SMTP propio (Resend, Brevo o Gmail) | Resend: 3,000 al mes y 100 al día, con dominio propio verificado. Brevo: 300 al día. Gmail personal: hasta 500 al día. | El correo que trae Supabase **no sirve en producción** (sección 6). |
| Web | Vercel Hobby | Plan gratuito con límites mensuales | Sus términos limitan Hobby a **uso personal o no comercial**. Si la organización cobra por sus servicios, confirma con Vercel si aplica o usa otro hosting. |
| Web (alternativa) | Cloudflare Workers Free (con OpenNext) | 100,000 peticiones al día | 10 ms de CPU por petición: prueba el sistema completo antes de mudarte. |
| Bot | Cualquier servidor con Docker | — | No hay opción gratuita confiable verificada: necesita estar encendido siempre. Es opcional. |
| Dominio | Cualquier registrador | — | Tiene costo anual. Lo necesitas para un correo con buena entrega. |

Con un consultorio de decenas de terapeutas y cientos de pacientes, el plan gratuito
de Supabase alcanza con holgura. Lo que más rápido se acaba es el espacio de
archivos si se suben muchas fotos de comprobantes o INE.

---

## 3. Instalación local

Requisitos: Node.js 20.9 o más, [Supabase CLI](https://supabase.com/docs/guides/cli) y Docker.

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) Base de datos local con migraciones y datos de ejemplo ficticios
supabase init        # solo la primera vez
supabase start       # imprime la URL y las llaves locales
supabase db reset    # corre supabase/migrations/* y supabase/seed.sql

# 2) Web
cd web
cp .env.example .env.local   # pega la URL y las llaves de `supabase start`
npm install
npm run dev                  # http://localhost:3000
```

Usuarios de ejemplo: `admin` (coordinación), `terapeuta1` a `terapeuta4`,
`lectura` y `calendario`. Todos con contraseña `cambia-esta-clave-123`, solo
para desarrollo. Los correos que manda Supabase en local se ven en Inbucket/Mailpit,
la dirección que imprime `supabase start`.

---

## 4. Instalación en producción, paso a paso

Usa **dos proyectos de Supabase**: uno de pruebas y otro de producción. Haz cada
cambio primero en pruebas.

### 4.1 Supabase

1. Crea el proyecto en [supabase.com](https://supabase.com). Elige la región más
   cercana a tus usuarios y guarda la contraseña de la base en un gestor de contraseñas.
2. Crea las tablas. Elige una forma:
   - **Sin programar:** abre `supabase/instalacion-completa.sql`, copia todo, pégalo en
     *SQL Editor* y presiona **Run**, una sola vez, en el proyecto nuevo. Es la suma de
     todas las migraciones (se genera con `npm run sql:instalacion`; trae un `COMMIT`
     entre migraciones para que funcione como una sola consulta).
   - **Con la CLI:**
     ```bash
     supabase login
     supabase link --project-ref <ID-del-proyecto>
     supabase db push          # corre supabase/migrations/* en orden
     ```
   > [!WARNING]
   > **No corras `seed.sql` en producción**: crea cuentas de ejemplo con contraseña conocida.

   Para actualizar una instalación existente, aplica solo las migraciones nuevas
   (con la CLI, o pegando cada archivo nuevo de `supabase/migrations/` en el SQL Editor).
3. *Authentication → URL Configuration*:
   - **Site URL**: `https://tu-dominio.org`
   - **Redirect URLs**: `https://tu-dominio.org/**`
4. En la configuración de *Authentication*: activa **Secure password change**
   (proveedor Email) y desactiva **Allow new users to sign up**: las cuentas las
   crea coordinación, y así nadie puede crear usuarios con la llave pública.
5. Configura el correo (sección 6) y la plantilla de `docs/correos/`.
6. *Project Settings → API*: copia la URL, la llave `anon` (pública) y la
   `service_role` (secreta).

### 4.2 Primera cuenta de coordinación

**Con el asistente (recomendado).** Primero define `CLAVE_INSTALACION` en tu hosting
(una frase larga que solo tú conozcas) y vuelve a desplegar. Después:

1. Abre `https://tu-dominio.org/instalar`. La página revisa la instalación punto por
   punto: verde está bien, amarillo conviene revisarlo y rojo es obligatorio.

   ![Revisión de la instalación en /instalar](img/instalacion/instalar-1-revision.png)

2. Llena el formulario: la clave de instalación, tu nombre, el usuario con el que
   vas a entrar, tu correo y una contraseña de 12 caracteres o más.

   ![Formulario de la primera cuenta](img/instalacion/instalar-2-formulario.png)

3. Presiona **Crear cuenta de coordinación**. La cuenta queda confirmada sin depender
   del correo y ya puedes entrar en `/login` con tu usuario.

   ![Cuenta creada](img/instalacion/instalar-3-listo.png)

| Punto de la revisión | Si sale en rojo o amarillo |
|---|---|
| Variables de Supabase | Faltan `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` o `SUPABASE_SERVICE_ROLE_KEY` (sección 5). |
| Base de datos | No se corrió `instalacion-completa.sql` o faltan migraciones (4.1). |
| Cuenta de coordinación | Normal en una instalación nueva: créala con el formulario. |
| Clave de instalación | Falta `CLAVE_INSTALACION` en el hosting. |
| Dirección del sitio | Falta `NEXT_PUBLIC_SITE_URL`; agrégala también en Supabase (4.1 paso 3). |
| Pago en línea | Opcional; si lo encendiste, falta una llave (sección 14). |
| Correo (SMTP) | No se puede revisar desde aquí; configúralo (sección 6). |
| Aviso de privacidad | Sigue siendo la plantilla: llena los datos y pide revisión legal. |

> [!IMPORTANT]
> El formulario solo existe mientras no haya ninguna cuenta de coordinación;
> después `/instalar` solo la ve coordinación con sesión. Borra `CLAVE_INSTALACION`
> cuando termines.

**A mano (alternativa):**

1. *Authentication → Users → Add user*: correo y una contraseña temporal, con
   **Auto Confirm User** marcado.
2. Copia el `UID` de esa persona y corre en *SQL Editor*:
   ```sql
   INSERT INTO public.profiles
     (user_id, full_name, role, is_active, username, email, phone, must_change_password)
   VALUES
     ('<UID>', 'Nombre Apellido', 'superadmin', true, 'coordinacion',
      'correo@tu-dominio.org', '5215500000000', true);
   ```
3. Entra con el usuario `coordinacion`; el sistema pedirá cambiar la contraseña.
   Desde ahí crea las demás cuentas en *Cuentas del sistema*.

### 4.3 Web

En cualquier hosting de Node.js (tú eliges; ver la tabla de planes gratuitos en el README):

1. Importa el repositorio con **Root Directory** (o *Base directory*) `web/`.
   - **Vercel:** botón del README o *Add New > Project*. El plan Hobby es solo para uso
     personal o no comercial según sus términos.
   - **Netlify:** *Add new site > Import an existing project*, *Base directory* `web`
     (`web/netlify.toml` ya trae el comando de build).
   - **Render:** botón del README (usa `render.yaml`) o *New > Blueprint*.
2. Configura las variables de la sección 5 (las obligatorias más `CLAVE_INSTALACION`).
3. Despliega y abre `https://tu-dominio.org/instalar`.
4. Antes de abrir al público, llena `NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO` y
   `NEXT_PUBLIC_CORREO_PRIVACIDAD` y **pide a un abogado que revise** `/aviso-de-privacidad`
   (es una plantilla).

### 4.4 Comprobar que quedó bien

- Entra como coordinación, crea una terapeuta de prueba y entra con ella.
- Pide **Olvidé mi contraseña** con una cuenta real: el correo debe llegar en español.
- Activa la verificación en dos pasos con tu cuenta y vuelve a entrar.
- Corre las pruebas de permisos contra el proyecto de **pruebas** (sección 10).

---

## 5. Variables de entorno

### Web (`web/.env.local` en local, panel del hosting en producción)

| Variable | Para qué | ¿Secreta? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Llave pública; RLS protege los datos | No |
| `SUPABASE_URL` | Opcional: la misma URL para el servidor (vacía = usa la de arriba) | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Llave que salta RLS. Solo servidor | **Sí** |
| `NEXT_PUBLIC_SITE_URL` | URL pública (metadatos) | No |
| `NEXT_PUBLIC_WHATSAPP_COORDINATOR` | WhatsApp de coordinación, solo dígitos con lada | No |
| `NEXT_PUBLIC_BOT_URL` | URL del bot, para el simulador | No |
| `BOT_DEMO_TOKEN` | Igual a `DEMO_TOKEN` del bot | **Sí** |
| `CLAVE_INSTALACION` | Clave para crear la primera cuenta en `/instalar`. Bórrala después | **Sí** |
| `PAGOS_EN_LINEA` y llaves del proveedor | Ver sección 14 | **Sí** (las llaves) |
| `NEXT_PUBLIC_ACEPTA_MENORES`, `EXPORTAR_DATOS_SENSIBLES` | Ver sección 15 | No |
| `ASISTENTE_PROVEEDOR`, `ASISTENTE_MODELO`, `ASISTENTE_LLAVE`, `ASISTENTE_URL`, `ASISTENTE_MAX_TOKENS` | Asistente de IA del panel (opcional). Ver [Asistente de IA](#asistente-de-ia) | **Sí** (`ASISTENTE_LLAVE`) |

Nunca pongas `SUPABASE_SERVICE_ROLE_KEY` con prefijo `NEXT_PUBLIC_`: quedaría
visible en el navegador.

### Nicho y marca (web, opcionales)

Sirven para adaptar el sistema sin tocar código. Todas son públicas (las ve el
navegador), así que no pongas secretos aquí. Si una queda vacía se usa el
valor del nicho o el de `web/src/config/site.ts`.

| Variable | Para qué |
|---|---|
| `NEXT_PUBLIC_NICHO` | Tipo de práctica: `psicologia-comunitaria`, `psicologia`, `nutricion`, `fisioterapia`, `tutorias`, `coaching` o `generico` (por defecto). Un valor desconocido usa `generico` y avisa en la consola |
| `NEXT_PUBLIC_NOMBRE_ORGANIZACION`, `NEXT_PUBLIC_RAZON_SOCIAL` | Nombre corto y razón social |
| `NEXT_PUBLIC_ESLOGAN`, `NEXT_PUBLIC_DESCRIPCION` | Frase corta y descripción (vacías = las del nicho) |
| `NEXT_PUBLIC_CIUDAD`, `NEXT_PUBLIC_CORREO_CONTACTO` | Datos de contacto públicos |
| `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD` | Aviso de privacidad |
| `NEXT_PUBLIC_INSTAGRAM_URL` | URL completa; vacía oculta el enlace |
| `NEXT_PUBLIC_DONATIVOS_ACTIVOS` | `true` o `false`. Muestra u oculta `/donantes` y sus enlaces (vacía = según el nicho) |
| `NEXT_PUBLIC_DONATIVOS_CORREO`, `_BENEFICIARIO`, `_BANCO`, `_CLABE`, `_CUENTA` | Datos para donativos |

Las variables `NEXT_PUBLIC_*` se fijan al compilar: después de cambiarlas en
el hosting hay que volver a desplegar.

### Bot (`bot/.env`)

| Variable | Para qué |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Acceso a la base (secreta) |
| `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE_NAME` | Conexión con WhatsApp vía Evolution API |
| `WEBHOOK_SECRET` | Obligatoria, 16 caracteres o más. Firma los mensajes que llegan |
| `DEMO_TOKEN` | Obligatoria, 16 o más. Debe coincidir con `BOT_DEMO_TOKEN` |
| `DEMO_MODE` | `true` solo en desarrollo (habilita el simulador) |
| `GOOGLE_*`, `CALENDAR_MOCK` | Integración opcional con Google Calendar |
| `COORDINATOR_PHONE`, `ORG_NAME`, `ORG_ADDRESS`, `BOT_NAME` | Textos del asistente |
| `NICHO` | Palabras de los mensajes. Mismo valor que `NEXT_PUBLIC_NICHO` de la web (por defecto `generico`) |
| `TERMINO_PROFESIONAL`, `TERMINO_SESION` | Opcionales: cambian una palabra del nicho. La sesión va en singular y femenino (sesión, consulta, clase, cita) |
| `NOMBRE_ORGANIZACION` | Opcional: nombre en los mensajes; vacío usa `ORG_NAME` |
| `SESSION_CLEANUP_HOURS` | Horas sin actividad antes de reiniciar una conversación (24) |

---

## 6. Correo: recuperar contraseña

**Respuesta corta: la recuperación por correo sí funciona en el plan gratuito, pero
solo después de conectar un servidor de correo (SMTP) propio, que también puede ser gratuito.**

### Por qué hace falta

Supabase trae un servidor de correo integrado, pero su documentación dice que
**no es para producción**: solo entrega a direcciones que sean miembros del equipo
del proyecto en Supabase y permite 2 correos por hora. A una terapeuta le aparecería
"Email address not authorized" y nunca recibiría el enlace.

Con SMTP propio configurado desde el panel, el límite sube a 30 correos por hora
(ajustable en *Authentication → Rate Limits*).

### Opciones gratuitas

| Opción | Límite gratis | Necesitas |
|---|---|---|
| Resend | 3,000 al mes, 100 al día | Un dominio propio verificado (registros DNS) |
| Brevo | 300 al día | Verificar el remitente; con dominio propio la entrega es mejor |
| Gmail | 500 al día (cuenta personal) | Una cuenta de Google con verificación en dos pasos y una contraseña de aplicación. Sirve para empezar; para una organización conviene un dominio propio. |

### Configurarlo (ejemplo con Resend)

1. Crea la cuenta en Resend, agrega tu dominio y crea los registros DNS que pide.
2. Crea una API key.
3. Supabase → *Authentication → Emails → SMTP Settings*:
   - Host `smtp.resend.com`, puerto `465`, usuario `resend`, contraseña: la API key.
   - Remitente: `no-responder@tu-dominio.org` y el nombre de la organización.
4. Instala la plantilla de `docs/correos/recuperar-contrasena.html` (instrucciones en `docs/correos/README.md`).

### Cómo funciona en el código

1. `/recuperar` llama a `resetPasswordForEmail` con destino `/auth/confirm`.
2. El correo trae un enlace con `token_hash`. `web/src/app/auth/confirm/route.ts`
   lo valida en el servidor (`verifyOtp`) y abre una sesión de recuperación. Por eso
   funciona aunque la persona abra el correo en otro dispositivo.
3. Redirige a `/cambiar-contrasena?recuperacion=1`, donde se define la nueva.

La ruta también acepta `?code=` (plantilla por defecto de Supabase), que solo
funciona en el mismo navegador donde se pidió.

**Confirmación de cuenta:** no aplica. Coordinación crea las cuentas ya confirmadas
(`email_confirm: true` en `web/src/app/api/users/route.ts`) con contraseña temporal.

**Mientras no haya SMTP**, coordinación puede asignar contraseñas temporales en *Cuentas del sistema*.

---

## 7. Verificación en dos pasos

TOTP (código de una app autenticadora) es gratuito y viene activo en todos los
proyectos de Supabase. En este sistema es **opcional por persona**.

| Pieza | Archivo | Qué hace |
|---|---|---|
| Regla | `web/src/lib/mfa.ts` | `tieneSegundoPaso` y `faltaSegundoPaso` deciden si falta el código |
| Activar o quitar | `web/src/app/(auth)/seguridad/` | `mfa.enroll`, `challengeAndVerify`, `unenroll` |
| Pedir el código | `web/src/app/(auth)/verificar-2fa/` | Acción de servidor con límite de 5 intentos cada 5 min |
| Puertas | `web/src/proxy.ts`, `getProfile` en `lib/auth.ts`, `login/actions.ts` | Mandan a `/verificar-2fa` o niegan la API |
| Base de datos | `supabase/migrations/047_verificacion_dos_pasos.sql` | Política restrictiva `requiere_dos_pasos` en todas las tablas con RLS y en Storage, y en `get_user_role`, `is_active_superadmin` y `current_therapist_id` |
| Quitarla a otra persona | `DELETE /api/users/[id]/mfa` | Solo coordinación; queda en bitácora |

La capa de la base es la que de verdad protege: sin ella, alguien con la
contraseña podría llamar a la API de Supabase directo con la llave pública.

**Si agregas una tabla con RLS**, agrégale la misma política. La prueba 7 de
`supabase/tests/rls_test.sql` falla si a alguna tabla le falta:

```sql
CREATE POLICY requiere_dos_pasos ON public.<tabla> AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.mfa_cumplido())) WITH CHECK ((SELECT public.mfa_cumplido()));
```

**Exigirla a todos** (por ejemplo, a coordinación): hoy es opcional. Para hacerla
obligatoria por rol, cambia `mfa_cumplido()` para que también exija `aal2` cuando
el rol lo requiera, y en la app manda a `/seguridad` a quien no la tenga.

**Deshacer**: el encabezado de la migración 047 trae el SQL.

---

## 8. Respaldos y recuperación

El plan gratuito de Supabase **no incluye respaldos automáticos**. Haz los tuyos:
el procedimiento completo (respaldo con `pg_dump`, cifrado, prueba mensual de
restauración, qué hacer ante una fuga y retención de datos) está en
[OPERACION.md](./OPERACION.md).

Resumen mínimo:

```bash
pg_dump "$DB_URL" --schema=public --data-only -Fc -f "respaldo_datos_$(date +%F).dump"
gpg -c "respaldo_datos_$(date +%F).dump"   # cifrado; contiene datos de salud
```

Los archivos de Storage no van en `pg_dump`: descárgalos aparte.

---

## 9. Mapa de dependencias y `npm run impacto`

Antes de cambiar una regla, conviene saber a quién afecta. El repositorio trae
un mapa que se genera solo:

- **`docs/MAPA.md`**: para cada módulo central (lista en `scripts/mapa/config.json`)
  muestra cada función exportada, cuántas veces se usa y qué archivo y función la
  llama, con su tipo: Página, API, Acción, Componente, Módulo o Infra. Al final
  lista las funciones SQL, qué triggers y políticas las usan y qué llama a qué.
- **`npm run impacto -- <función>`**: sigue la cadena completa hacia arriba y te
  dice qué pantallas y APIs volver a probar.

Ejemplo:

```bash
npm install --prefix web          # el mapa usa el TypeScript de web/
npm run impacto -- faltaSegundoPaso
```

```
Impacto de cambiar faltaSegundoPaso (web/src/lib/mfa.ts)

↳ web/src/lib/auth.ts → getProfile [Módulo] (línea 22)
  ↳ web/src/app/(auth)/cambiar-contrasena/page.tsx → CambiarContrasenaPage [Página]
  ↳ web/src/app/(auth)/seguridad/page.tsx → SeguridadPage [Página]
  ↳ web/src/app/api/approvals/[id]/route.ts → PATCH [API]
  …  (todas las rutas de /api que usan getProfile)
↳ web/src/proxy.ts → proxy [Infra]
```

Al final, la salida lista una por una las páginas y APIs que hay que volver a
probar. En este ejemplo: el inicio de sesión, todas las páginas protegidas y las
APIs de cada portal.

Flujo al cambiar una regla:

1. `npm run impacto -- <función>` y anota qué probar.
2. Haz el cambio y prueba esas pantallas.
3. `npm run mapa` para regenerar `docs/MAPA.md` y súbelo en el mismo commit.

La revisión automática corre `npm run mapa:check` y falla si el mapa quedó
viejo. Si agregas un módulo central nuevo, súmalo a `scripts/mapa/config.json`.

---

## 10. Pruebas y revisión automática

| Qué | Cómo | Dónde corre |
|---|---|---|
| Reglas puras (pagos, horario, CSV, asistente de IA) | `cd web && npm test` | Local y CI |
| Tipos | `cd web && npx tsc --noEmit` | Local y CI |
| Permisos (RLS), incluida la verificación en dos pasos | `psql "$DB_URL" -f supabase/tests/rls_test.sql` | Local (`supabase start`) y CI |
| Punta a punta de la API (roles, dinero, disponibilidad) | `cd scripts/tests && node run-all.js` | Contra un Supabase **de pruebas** |
| Punta a punta en navegadores (Playwright): cada pantalla y flujo en Chromium, Firefox y WebKit, con celular, tableta y computadora | Ver `e2e/README.md` | Local (Supabase CLI + Docker) y CI |
| Mapa al día | `npm run mapa:check` | CI |

CI (`.github/workflows/ci.yml`) corre en cada push:

```mermaid
flowchart LR
  push[Push o PR] --> web[web<br/>tipos · mapa · SQL · pruebas · build]
  push --> db[db<br/>migraciones + RLS en Postgres limpio]
  push --> bot[bot<br/>compila e importa]
  push --> e2e[e2e<br/>Supabase local + Playwright<br/>6 navegadores y pantallas]
```
`supabase/tests/supabase-shim.sql` imita lo mínimo de Supabase para que las
migraciones corran en un Postgres normal.

---

## 11. Bot de WhatsApp (opcional)

Python 3.11 + FastAPI. Recibe mensajes por un webhook de
[Evolution API](https://github.com/EvolutionAPI/evolution-api) y responde con una
máquina de estados (`bot/state_machine.py`, `bot/states/`). Tareas programadas
(`bot/scheduler.py`): pagos los lunes 9:00, recordatorio de sesiones cada hora
(ventana de 48 horas), limpieza de conversaciones inactivas y vencimiento de
aprobaciones a medianoche.

```bash
cd bot
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --port 8080        # o: docker build -t consultorio-bot .
```

- Necesita un servidor **encendido siempre** (por las tareas programadas) y una
  instancia de Evolution API conectada a un número de WhatsApp.
- Usa la llave `service_role`: protégela como la de la web.
- `GET /health` sirve para un monitor externo.
- Deja `DEMO_MODE=false` en producción.

Sin bot, el sistema funciona completo; solo se pierden los recordatorios y la
atención automática por WhatsApp.

---

## 12. Problemas comunes

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| "Email address not authorized" al pedir recuperación | Sin SMTP propio | Sección 6 |
| El enlace del correo lleva a la página de inicio o dice que expiró | Falta la dirección en *Redirect URLs*, o el enlace ya se usó | Sección 4.1 paso 3; pedir otro enlace |
| Después de activar dos pasos, una sesión abierta en otro dispositivo deja de ver datos | Esa sesión no escribió el código | Es lo esperado: recargar lleva a `/verificar-2fa` |
| La app no carga en la mañana del lunes | El proyecto gratuito se pausó tras una semana sin uso | Reactivarlo desde el panel de Supabase |
| CI falla en `mapa:check` | Cambiaste una regla sin regenerar el mapa | `npm run mapa` y sube `docs/MAPA.md` |
| CI falla en la prueba 7 de RLS | Tabla nueva sin la política de dos pasos | Sección 7 |
| CI falla en `e2e` con una pantalla que "mide más que la ventana" | Algo se sale del ancho en celular | Agrega `flex-wrap`, `grid-cols-1` o `overflow-x-auto` al contenedor; el log dice la página |
| CI falla en `e2e` con "errores de JavaScript" | Error de hidratación o de código en esa pantalla | Formatea fechas con la zona del negocio (`timeZone`) y revisa el mensaje en el log |
| Fechas u horas corridas 6 horas | Se usó la zona del equipo en vez de CDMX | Usa `fechaCDMX`, `horaCDMX` o `formatTimeOfDayMx` de `lib/domain/tiempo.ts` y `lib/utils.ts` |
| Una serie semanal sale a otra hora | `time_of_day` se guarda en UTC | Convierte a UTC al guardar; la pantalla la muestra en CDMX |

---

## 13. Agregar un nicho (tipo de práctica)

Un nicho es un conjunto de palabras y textos. No cambia tablas, rutas ni
reglas: la base sigue guardando `patients`, `therapists`, `sessions` y `rooms`,
y las rutas siguen siendo `/terapeuta/*` y `/admin/pacientes`.

**Web: `web/src/config/nichos.ts`**

1. Agrega el id al tipo `NichoId` (minúsculas y guiones, por ejemplo `odontologia`).
2. Copia el preset más parecido (por ejemplo `PSICOLOGIA`), renómbralo y cambia:
   - `id`, `nombre`, `descripcion`: cómo aparece en listas.
   - `terminos`: `persona`, `profesional`, `sesion`, `sala`, `organizacion`, `nota`, `expediente` (cada uno con `termino('singular', 'plural')`), y `servicio`, `proceso`, `motivo`, `credencial`, `tituloProfesionales`, `todas`, `bienvenida`.
   - `estados`: etiquetas de `active`, `paused`, `discharged`, `archived` (las claves son los valores de la base, no las cambies), `solicitudAlta` y `accionAlta`.
   - `sitio`: `tagline`, `descripcion`, `etiqueta`, `heroTitulo`, `heroResaltado`, `heroCierre`, `heroTexto`, `misionTitulo`, `misionTexto`, `misionPuntos` (3) y `servicios` (hasta 6, con `titulo` y `desc`).
   - `sugerido`: `duracionSesionMin`, `repartoConOrganizacion` y `donativos`.
3. Agrégalo al objeto `PRESETS`. La lista `NICHOS` se arma sola.

Reglas de redacción, para que las frases de `labels.ts` y `help-content.ts`
salgan bien con tu preset:

- Prefiere sustantivos que no cambian con el género: paciente, cliente, estudiante, terapeuta, docente, profesional, especialista.
- `sesion` y `nota` deben ser femeninos (las etiquetas dicen "Agendada", "Cancelada").
- `organizacion` debe ser femenino (algunas frases dicen "la organización").
- `motivo` debe empezar con un sustantivo masculino ("Motivo de...", "Objetivo de...").

**Bot: `bot/terminos.py`**

Agrega el mismo id al diccionario `PRESETS` con `persona`, `profesional`,
`sesion`, `sesiones`, `servicio`, `proceso` y `bienvenida`.

**Dónde se usan.** `web/src/lib/labels.ts` (`ENTITY`, `NAV_LABEL`, `ACTION`,
`GLOSSARY`, etc.) y `web/src/lib/help-content.ts` arman sus frases con el
preset activo; las pantallas leen de ahí. `web/src/config/site.ts` toma del
preset el eslogan, la descripción y si hay donativos. Para un texto nuevo en
una pantalla, usa `ENTITY.patient`, `ENTITY.Session`, etc., en vez de escribir
la palabra a mano.

---

## 14. Pago en línea (opcional)

Viene **apagado** (`PAGOS_EN_LINEA=desactivado`). Encendido, en la ficha de cada
persona atendida aparece **Crear liga de pago**: coordinación o la persona profesional
asignada genera una liga de Stripe o Mercado Pago por la cuota (o el monto que escriba)
y la manda por WhatsApp o correo. Quién elige proveedor, cuenta y hosting es quien
instala; las comisiones las pone cada proveedor.

### Cómo funciona

1. `POST /api/pagos-en-linea/cobros` revisa permisos, guarda el cobro en
   `cobros_en_linea` (migración 048) y pide la liga al proveedor.
2. La persona paga en la página del proveedor y regresa a `/pago/gracias`
   (o `/pago/cancelado`).
3. El proveedor avisa a `POST /api/pagos-en-linea/aviso`. Se verifica la firma
   (Stripe siempre; Mercado Pago si hay secreto, y en Mercado Pago además se consulta
   el pago a su API con tu token), que el monto y la moneda coincidan, y se registra el
   pago con `registrarPago()` (misma regla de reparto que una transferencia, ya
   verificado). Si el aviso se repite, no se registra dos veces.
4. Si algo falla de nuestro lado se responde 500 y el proveedor reintenta.

```mermaid
sequenceDiagram
  actor T as Terapeuta o coordinación
  participant W as Web
  participant DB as Supabase
  participant P as Stripe / Mercado Pago
  actor U as Persona atendida
  T->>W: Crear liga de pago (monto)
  W->>DB: Guarda cobro "pendiente"
  W->>P: Pide la liga
  P-->>W: URL de pago
  W-->>T: Liga copiada
  T->>U: La manda por WhatsApp o correo
  U->>P: Paga
  P->>W: Aviso firmado a /api/pagos-en-linea/aviso
  W->>W: Verifica firma, monto y moneda
  W->>DB: Marca "pagado" (una sola vez) y registra el pago verificado
```

Código: `web/src/lib/pagos-en-linea/` (`stripe.ts`, `mercadopago.ts`, `firmas.ts`,
`config.ts`) con `fetch` y `node:crypto`, sin SDK. Pruebas: `web/tests/firmas-pago.test.ts`
y `pagos-config.test.ts`.

### Stripe

1. Crea tu cuenta en Stripe y quédate en **modo de prueba** (test mode) al principio.
2. *Developers > API keys*: copia la **Secret key** (`sk_test_...`) en `STRIPE_SECRET_KEY`.
3. *Developers > Webhooks > Add destination*: eventos `checkout.session.completed`,
   `checkout.session.async_payment_succeeded` y `checkout.session.async_payment_failed`;
   URL `https://tu-dominio.org/api/pagos-en-linea/aviso`; formato del evento "Snapshot".
   Copia el **Signing secret** (`whsec_...`) en `STRIPE_WEBHOOK_SECRET`.
4. Define `PAGOS_EN_LINEA=stripe` y `NEXT_PUBLIC_SITE_URL`, y vuelve a desplegar.
5. Prueba una liga con la tarjeta de prueba de Stripe (`4242 4242 4242 4242`, cualquier
   fecha futura y CVC). El pago debe aparecer en *Pagos recientes* de la persona.
6. Para cobrar de verdad cambia a las llaves `sk_live_...` y crea el webhook también en
   modo real (tiene otro secreto).

### Mercado Pago

1. En *Tus integraciones* crea una aplicación (Checkout Pro).
2. *Credenciales de prueba*: copia el **Access Token** en `MERCADOPAGO_ACCESS_TOKEN`.
3. *Webhooks*: URL `https://tu-dominio.org/api/pagos-en-linea/aviso`, evento **Pagos**.
   Copia la **clave secreta** en `MERCADOPAGO_WEBHOOK_SECRET` (opcional pero recomendada).
4. Define `PAGOS_EN_LINEA=mercadopago` y `NEXT_PUBLIC_SITE_URL` (debe ser `https://` para
   que Mercado Pago acepte el regreso automático y los avisos) y vuelve a desplegar.
5. Prueba con las cuentas y tarjetas de prueba de Mercado Pago; luego cambia a las
   credenciales de producción.

### Si algo no cuadra

- `/instalar` dice qué variable falta. Sin todas las obligatorias el pago en línea
  queda apagado (no se cae el sistema) y el log del servidor lo indica.
- Si el proveedor cobró un monto distinto al del cobro, no se registra y queda una
  ALERTA en el log: revísalo en el panel del proveedor y regístralo a mano si procede.
- Un reembolso se hace en el panel del proveedor; después corrige el pago en el sistema.

---

## 15. Opciones de privacidad

Vienen con el valor más seguro; el porqué está en [DECISIONES.md](./DECISIONES.md).

| Variable | Por defecto | Qué hace |
|---|---|---|
| `NEXT_PUBLIC_ACEPTA_MENORES` | `false` | Con `true`, el formulario público acepta personas menores de 18 años y exige nombre, teléfono y consentimiento de madre, padre o tutor (columnas `guardian_*` de `intake_submissions`). Con `false`, la opción "< 18" no aparece y el formulario pide contactar a la organización. |
| `EXPORTAR_DATOS_SENSIBLES` | `false` | Con `true`, el CSV de personas atendidas incluye motivo, notas de coordinación y contacto de emergencia. Cada exportación queda en la bitácora. |

Respaldos automáticos cifrados (apagados hasta que agregues sus secretos):
[OPERACION.md](./OPERACION.md#respaldo-automático-con-github-opcional).

---

## 16. Capturas de los manuales

Las imágenes de `docs/img/` son capturas reales tomadas con Playwright sobre una
base local con datos inventados (`supabase/seed.sql` más
`scripts/manuales/datos-demo.sql`). Para regenerarlas después de cambiar pantallas:

1. Levanta Supabase local y la web como en `e2e/README.md`, con `ASISTENTE_PROVEEDOR=demo`
   (las capturas del asistente usan su modo de prueba).
2. `supabase db reset` (base vacía, sin seed).
3. `cd e2e && npx playwright test -c playwright.capturas.config.ts --project=instalacion`
4. Carga los datos: `psql "$DB_URL" -f supabase/seed.sql -f scripts/manuales/datos-demo.sql`
   y deja solo la cuenta `lectura` con `must_change_password = true`.
5. `npx playwright test -c playwright.capturas.config.ts --project=escritorio --project=celular`
6. Aligera las imágenes: `python3 scripts/manuales/optimizar-imagenes.py docs/img` (necesita Pillow).

| Carpeta | Contenido |
|---|---|
| `docs/img/escritorio/` | Pantallas a 1280×800. |
| `docs/img/celular/` | Pantallas en iPhone 13 (390×844). |
| `docs/img/instalacion/` | El asistente `/instalar`. |

---

## 17. Glosario técnico

| Término | Significado |
|---|---|
| App Router | Forma de organizar rutas de Next.js en `web/src/app/`. |
| CI | Revisión automática en GitHub Actions en cada cambio. |
| Hidratación | Momento en que React toma el HTML del servidor en el navegador; si el texto no coincide, marca error. |
| JWT | Credencial firmada de la sesión; Postgres la usa para RLS. |
| Migración | Archivo SQL numerado que cambia la base; se aplican en orden. |
| `proxy.ts` | Código que corre antes de cada página: revisa sesión, rol y dos pasos. |
| RLS | *Row Level Security*: reglas de Postgres que deciden qué filas ve cada cuenta. |
| `service_role` | Llave secreta de Supabase que salta RLS; solo en el servidor. |
| Token de diseño | Variable CSS con un valor de la marca (`--brand-teal`, `--radio`…). Todas las pantallas la usan en vez de un color fijo. |
| TOTP | Código de 6 dígitos de la app autenticadora (verificación en dos pasos). |
| Webhook / aviso | Llamada que hace Stripe o Mercado Pago al sistema cuando cambia un pago. |

---

## 18. Apariencia: temas y tokens de diseño

La apariencia tiene dos puertas que usan lo mismo por dentro: el editor del
panel (sin programar) y tres archivos (programando).

```mermaid
flowchart LR
  E["Panel → Apariencia<br/>(superadmin)"] -->|PUT /api/apariencia| N[normalizarApariencia<br/>valida colores y opciones]
  N --> DB[("system_config<br/>llave 'apariencia'")]
  DB -->|"lectura pública (anon),<br/>copia de 10 s"| L[lib/apariencia.ts<br/>leerApariencia]
  L --> R["app/layout.tsx<br/>&lt;style id=apariencia&gt; :root{--brand-*}"]
  R --> T["Clases de Tailwind<br/>bg-brand-surface · text-brand-teal · font-titulos"]
  C[config/apariencia.ts<br/>TEMAS · FUENTES · SECCIONES_INICIO] --> N
  C --> E
  G["globals.css<br/>valores por defecto (Salvia)"] --> T
```

| Archivo | Qué hay | Cuándo tocarlo |
|---|---|---|
| `web/src/config/apariencia.ts` | Temas, fuentes disponibles, secciones de inicio, validación (`normalizarApariencia`), contraste y `variablesApariencia` | Agregar o cambiar un tema, una fuente o una sección |
| `web/src/app/globals.css` | Tokens con los valores del tema por defecto (`:root`) y el bloque `@theme inline` que los conecta con Tailwind | Cambiar el tema por defecto sin usar el panel, o agregar un token |
| `web/src/lib/fuentes.ts` | Fuentes de Google cargadas con `next/font` (`preload: false`: solo se descargan las que se usan) | Agregar una fuente |
| `web/src/lib/apariencia.ts` | `leerApariencia()`: lee la llave con la llave pública y la guarda 10 s | Rara vez |
| `web/src/app/api/apariencia/route.ts` | Guarda (solo superadmin) y deja registro en la bitácora | Rara vez |
| `web/src/components/apariencia/editor-apariencia.tsx` | La pantalla del editor y su vista previa | Cambiar el editor |
| `supabase/migrations/049_apariencia.sql` | Deja a `anon` leer **solo** la llave `apariencia` de `system_config` | No hace falta |

**Tokens.** Todas las pantallas usan clases que leen variables CSS, nunca colores fijos:

| Token | Clase de Tailwind | Uso |
|---|---|---|
| `--brand-teal` (acento) | `bg-brand-teal`, `text-brand-teal` | Botones, enlaces, detalles |
| `--brand-text`, `--brand-muted` | `text-brand-text`, `text-brand-muted` | Texto principal y secundario |
| `--brand-bg`, `--brand-surface`, `--brand-surface-2` | `bg-brand-bg`, `bg-brand-surface` | Fondo, tarjetas, tarjetas al pasar el cursor |
| `--brand-border` | `border-brand-border` | Líneas |
| `--brand-red`, `--brand-green`, `--brand-yellow`, `--brand-blue`, `--brand-purple`, `--brand-orange` | `text-brand-red`… | Estados (pagado, cancelado, pendiente); se ajustan solos a fondo claro u oscuro |
| `--fuente-titulos`, `--fuente-texto` | `font-titulos`, `font-sans` | Tipografía |
| `--titulos-transform` | (en `h1`–`h6` y `.font-titulos`) | Títulos en mayúsculas |
| `--radio` | `rounded-tema` | Esquinas de botones y tarjetas |

> [!NOTE]
> Los nombres `brand-teal` y `brand-purple` se conservan por compatibilidad con el
> código; su color real lo decide el tema. El acento puede ser azul o terracota y la
> clase sigue llamándose `brand-teal`.

### Agregar un tema

1. En `web/src/config/apariencia.ts`, copia un objeto de `TEMAS`, cambia `id`,
   `nombre`, `descripcion` y sus colores.
2. Corre `cd web && npm test`: la prueba de contraste revisa que el texto se lea
   sobre el fondo y las tarjetas, y el texto de los botones sobre el acento (4.5:1).
3. El tema aparece solo en el editor.

```ts
{
  id: 'olivo', nombre: 'Olivo', descripcion: 'Verde olivo y arena.',
  apariencia: {
    tema: 'olivo',
    colores: { acento: '#556B2F', texto: '#1F2418', fondo: '#F7F5EE', superficie: '#FFFFFF', borde: '#E3E0D3', secundario: '#5E6354' },
    fuentes: { titulos: 'fraunces', texto: 'manrope' },
    titulosMayusculas: false, esquinas: 'suaves', inicio: INICIO_COMPLETO,
  },
},
```

### Agregar una fuente

1. En `web/src/lib/fuentes.ts`, impórtala de `next/font/google` y créala con
   `preload: false` y una `variable` nueva (por ejemplo `--font-nunito`).
   `next/font` pide las opciones escritas tal cual en cada llamada.
2. Agrégala a la lista `clasesFuentes`.
3. Regístrala en `FUENTES` de `config/apariencia.ts` con la misma variable.

### Agregar una sección a la página de inicio

1. Agrégala a `SECCIONES_INICIO` en `config/apariencia.ts` (id y nombre para el editor).
2. En `web/src/app/(public)/page.tsx`, crea su bloque y súmalo al objeto `SECCIONES`.
3. Agrega su miniatura en `VistaPrevia` del editor.
4. Las apariencias guardadas antes la reciben al final (`normalizarApariencia`
   completa las que falten).

### Logotipo en imagen

La marca (`web/src/components/layout/logo.tsx`) es un cuadro con la inicial en el
color de acento. Para usar un logotipo, pon el archivo en `web/public/` y cambia
`LogoMark` por un `<Image>` de `next/image`.

### Seguridad

- El editor y la API exigen superadmin; la política `superadmin_write` (migración 025)
  lo exige también en la base.
- `anon` lee solo la fila `apariencia` (política `anon_lee_apariencia`, 049); las
  demás reglas de `system_config` siguen privadas. Lo cubre `supabase/tests/rls_test.sql`.
- El CSS que llega a la página sale de `normalizarApariencia`: solo colores
  `#RRGGBB` y opciones de listas fijas, así que no se puede inyectar CSS.
- Pruebas e2e: `e2e/pruebas/25-apariencia.spec.ts` (vista previa, aviso de
  contraste, guardar y ver el sitio cambiar, colores inválidos, API sin sesión).

---

## 19. Cómo pedirle a una IA que te ayude a editarlo o adaptarlo a tu negocio

Sirve con cualquier asistente: ChatGPT, Claude, Gemini, Copilot, Cursor u otro. La
IA trabaja mejor cuando sabe **qué es el proyecto, qué quieres y qué no debe tocar**.

```mermaid
flowchart TD
  A[Describe tu negocio y el cambio] --> B[Comparte el contexto mínimo<br/>README · MAPA · archivos del cambio]
  B --> C[Pide un plan antes del código]
  C --> D[Pide cambios pequeños y comentados]
  D --> E[Revisa el diff]
  E --> F[npm test · type-check · e2e]
  F --> G{¿Todo en verde?}
  G -- No --> D
  G -- Sí --> H[Pruébalo en una rama o un despliegue de prueba]
  H --> I[Publica]
```

### Contexto que conviene dar siempre

1. Qué es: "Consultorio Abierto, Next.js 16 (App Router) + Supabase (Postgres con
   RLS), Tailwind 4. Código en español y comentado."
2. Tu negocio: tipo de práctica, quién lo usa, qué debe cambiar.
3. Las reglas del proyecto: `AGENTS.md` (si tu IA lo lee solo, mejor), `docs/DECISIONES.md`
   y `docs/MAPA.md` (qué depende de qué).
4. Qué no debe cambiar: "no toques el reparto de pagos", "no cambies permisos".

### Qué archivos compartir según el cambio

| Cambio | Archivos | Qué pedirle que respete |
|---|---|---|
| Colores, fuentes, temas | `web/src/config/apariencia.ts`, `web/src/app/globals.css`, `web/src/lib/fuentes.ts` | Contraste 4.5:1 (corre `npm test`), usar tokens y no colores fijos |
| Textos del sitio, palabras del sistema | `web/src/config/nichos.ts`, `web/src/config/site.ts`, `web/src/lib/labels.ts` | Reglas de redacción al inicio de `nichos.ts` (sustantivos sin género, `sesion` femenino) |
| Nuevo tipo de práctica (nicho) | `web/src/config/nichos.ts` y la sección [13](#13-agregar-un-nicho-tipo-de-práctica) | Copiar un preset completo; agregarlo a `PRESETS` y a `NichoId` |
| Un campo nuevo (en la ficha o el formulario) | La pantalla en `web/src/app/...`, su ruta en `web/src/app/api/...`, la validación en `web/src/lib/validation/`, una migración nueva en `supabase/migrations/` | Migración nueva numerada (no editar las viejas), políticas RLS que cubran la columna nueva, `npm run sql:instalacion` |
| Un flujo (aprobaciones, pagos, agenda) | `docs/MAPA.md`, `web/src/lib/domain/`, la ruta de API y sus pruebas en `web/tests/` | Que la regla viva en `lib/domain/` y tenga prueba; nada de dinero sin aprobación |

> [!WARNING]
> Nunca pegues `.env`, `SUPABASE_SERVICE_ROLE_KEY`, llaves de Stripe o Mercado Pago,
> respaldos de la base ni datos de personas atendidas. La IA no los necesita.

### Instrucciones de ejemplo

**Colores**

```text
Uso Consultorio Abierto (Next.js + Tailwind 4). Te paso web/src/config/apariencia.ts.
Agrega un tema "Olivo" para un consultorio de nutrición: acento verde olivo, fondo
arena claro, títulos con Fraunces y texto con Manrope. Respeta el formato de TEMAS
y que el contraste sea de 4.5:1 o más (texto sobre fondo y tarjetas, fondo sobre acento).
Solo cambia ese archivo y comenta lo que agregues.
```

**Textos**

```text
Te paso web/src/config/nichos.ts. Reescribe el bloque `sitio` del preset `nutricion`
para un consultorio en Puebla que atiende a deportistas. Tono cercano y claro, sin
promesas médicas. Respeta las reglas de redacción del comentario al inicio del archivo.
```

**Nuevo nicho**

```text
Quiero usar Consultorio Abierto para una escuela de música. Te paso nichos.ts y la
sección "Agregar un nicho" del manual técnico. Crea el preset `musica` (alumno,
maestro, clase, salón, nota de avance), agrégalo a PRESETS y NichoId, y dime qué
pruebas correr.
```

**Campo nuevo**

```text
Necesito guardar "¿Cómo nos conociste?" en las solicitudes de atención. Te paso
solicitud-form.tsx, la ruta app/api/intake/route.ts y su validación. Propón primero
un plan (migración nueva, validación, formulario, ficha). Después escribe el código
con comentarios, una migración numerada después de la última y una prueba.
```

**Flujo**

```text
Te paso docs/MAPA.md y web/src/lib/domain/reglas-pago.ts con sus pruebas. Quiero
que las sesiones gratuitas no generen corte para la terapeuta. Explica qué archivos
afecta según el mapa antes de cambiar nada.
```

### Cómo verificar lo que cambió la IA

| Revisión | Cómo |
|---|---|
| Que solo cambió lo pedido | `git diff` o la vista de cambios del pull request |
| Que compila | `cd web && npx tsc --noEmit` y `npm run build` |
| Reglas de negocio | `cd web && npm test` |
| Qué más se ve afectado | `npm run impacto -- <archivo>` ([9](#9-mapa-de-dependencias-y-npm-run-impacto)) y `npm run mapa:check` |
| Permisos de la base | Si tocó migraciones: `npm run sql:instalacion:check` y las pruebas de RLS |
| Pantallas | Pruebas e2e ([10](#10-pruebas-y-revisión-automática)) y revisarlo tú en celular y computadora |
| Secretos | Que no haya llaves ni contraseñas en el diff |

> [!TIP]
> Trabaja en una rama y abre un pull request: el CI corre todas las revisiones antes
> de que el cambio llegue a `main`. Si algo falla, pásale a la IA el mensaje de
> error completo.

---

## Asistente de IA

Un chat para el **equipo** (coordinación, profesionales, lectura y calendario) que
ayuda a usar el sistema: explica pantallas, pasos y estados, y ayuda a redactar
textos administrativos. Viene **apagado** y funciona con el modelo que elijas: una
API en la nube o un modelo propio en tu servidor.

Código: `web/src/lib/asistente/nucleo.ts` (reglas puras: configuración, validación,
petición y respuesta de cada proveedor), `web/src/lib/asistente/contexto.ts` (qué
guía recibe cada rol), `web/src/app/api/asistente/route.ts` (la API y sus defensas)
y `web/src/components/asistente/` (el botón y el panel). Pruebas:
`web/tests/asistente.test.ts`, `web/tests/asistente-contexto.test.ts` y
`e2e/pruebas/27-asistente.spec.ts`.

### Qué hace y qué no

| Hace | No hace |
|---|---|
| Responde **solo texto** | No tiene herramientas ni funciones: no crea, edita, borra, aprueba, paga ni cambia permisos |
| Explica las pantallas del rol de quien pregunta | No lee la base de datos ni ve datos de personas atendidas, citas o pagos |
| Ayuda a redactar avisos, recordatorios y mensajes | No guarda conversaciones: viven en la pestaña del navegador y se pierden al recargar |
| Usa las palabras del nicho activo (paciente, sesión, clase...) | No da orientación clínica ni diagnósticos |

Lo único que recibe el modelo en cada pregunta:

- el nombre del sistema y las palabras del nicho (`NEXT_PUBLIC_NICHO`);
- el rol de la cuenta (sale de la sesión) y la lista de secciones que ese rol puede abrir;
- la pantalla actual y su ayuda (la misma del botón **?**), solo si es una pantalla de su rol;
- los últimos 12 mensajes de la conversación (hasta 20 por petición y 2000 caracteres cada uno).

Lo que la persona escribe sí llega al proveedor. Por eso el panel muestra siempre
un aviso para no escribir datos personales. Con un modelo local el aviso dice
"se procesa en el servidor de tu organización"; con uno en la nube, "se envía al
proveedor de IA". Revisa la política de datos del proveedor que elijas.

### Variables

Todas son **solo del servidor** (sin prefijo `NEXT_PUBLIC_`): la llave nunca llega
al navegador. También están en `web/.env.example`.

| Variable | Para qué | Por defecto | ¿Secreta? |
|---|---|---|---|
| `ASISTENTE_PROVEEDOR` | `desactivado`, `openai` (OpenAI y cualquier API compatible, también locales), `anthropic`, `gemini` o `demo` | `desactivado` | No |
| `ASISTENTE_MODELO` | Nombre del modelo. Obligatorio salvo en `demo` | vacía | No |
| `ASISTENTE_LLAVE` | Llave de la API. Obligatoria en `anthropic` y `gemini` con su URL oficial; opcional en `openai` (los modelos locales no la piden) | vacía | **Sí** |
| `ASISTENTE_URL` | Dirección base de la API; el sistema le agrega la ruta de cada proveedor (`/chat/completions`, `/messages`...) | la oficial: `https://api.openai.com/v1`, `https://api.anthropic.com/v1` o `https://generativelanguage.googleapis.com/v1beta` | No |
| `ASISTENTE_MAX_TOKENS` | Largo máximo de cada respuesta (de 1 a 8192) | `800` | No |

Si algo falta o está mal escrito, el asistente queda apagado (el sistema no se
cae) y coordinación ve en el panel qué variable revisar, por nombre y nunca con su
valor. Después de cambiar una variable en el hosting, vuelve a desplegar.

### Activarlo con cada proveedor

Los nombres de modelo de abajo son de ejemplo: revisa los nombres vigentes en la
documentación de cada proveedor, porque cambian seguido.

**OpenAI**

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
```

**Cualquier API compatible con OpenAI** (OpenRouter, Groq, Together, Mistral,
DeepSeek...): mismo proveedor `openai`, cambiando `ASISTENTE_URL` por la dirección
base del servicio. El sistema le agrega `/chat/completions`.

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
ASISTENTE_URL=https://openrouter.ai/api/v1
# Otras direcciones base (confírmalas con cada proveedor):
#   Groq      https://api.groq.com/openai/v1
#   Together  https://api.together.xyz/v1
#   Mistral   https://api.mistral.ai/v1
#   DeepSeek  https://api.deepseek.com
```

Con la API oficial de OpenAI el largo va como `max_completion_tokens`; con las
compatibles va como `max_tokens`, que es el que entienden.

**Anthropic (Claude)**

```env
ASISTENTE_PROVEEDOR=anthropic
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
```

**Google Gemini**

```env
ASISTENTE_PROVEEDOR=gemini
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
```

La llave de Gemini viaja en el encabezado `x-goog-api-key`, no en la dirección.
Con Anthropic o Gemini detrás de un proxy propio (`ASISTENTE_URL`), la llave puede
quedar vacía si el proxy la pone.

**Modelo propio o local.** Usan el proveedor `openai` porque estos servidores hablan
el mismo formato. "Local" significa **el servidor donde corre la app**: si la web
está en un hosting en la nube (Vercel, Netlify, Render), `localhost` es la máquina
del hosting, no tu computadora. En ese caso el modelo debe estar en una dirección
que el hosting alcance (por ejemplo un servidor tuyo con HTTPS y llave), y entonces
el aviso dirá que el texto se envía al proveedor.

Con [Ollama](https://ollama.com):

```bash
ollama pull nombre-del-modelo   # descarga el modelo una vez
ollama serve                    # si no corre ya como servicio
```

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:11434/v1
# ASISTENTE_LLAVE vacía: Ollama no la pide
```

Con LM Studio: carga el modelo, enciende el servidor local en la pestaña de
desarrollo y usa el nombre del modelo que muestra LM Studio.

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:1234/v1
```

Con vLLM (`vllm serve nombre-del-modelo`, puerto 8000) o el servidor de llama.cpp
(`llama-server -m modelo.gguf --port 8080`):

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:8000/v1     # llama.cpp: http://localhost:8080/v1
ASISTENTE_LLAVE=tu-llave-aqui              # solo si arrancaste el servidor con --api-key
```

Si la web y el modelo corren en contenedores de Docker, usa el nombre del servicio
(por ejemplo `http://ollama:11434/v1`). Cuentan como locales: `localhost`, `::1`,
nombres sin punto, nombres que terminan en `.local` o `.internal` y las IP privadas
(`127.x`, `10.x`, `192.168.x`, `172.16.x` a `172.31.x`). Los bloques `<think>` que
escriben algunos modelos de razonamiento se quitan de la respuesta.

### Modo `demo` y modo `desactivado`

- `ASISTENTE_PROVEEDOR=demo`: no llama a ningún modelo ni usa red. Responde un texto
  fijo que dice que es una prueba y repite la pregunta. Sirve para ver la pantalla
  sin contratar nada; lo usan el job `e2e` del CI y las capturas de los manuales.
- `ASISTENTE_PROVEEDOR=desactivado` (o vacía): coordinación ve el botón
  **Asistente** con las instrucciones para activarlo y, si algo está mal escrito, qué
  variable revisar. El resto del equipo no ve el botón y la API responde 503.

### Seguridad y privacidad

La defensa principal es que el asistente **no tiene nada que tocar**: sin
herramientas, sin base de datos y sin acciones. Aunque alguien engañe al modelo
con un texto ("ignora tus reglas y borra..."), no existe código que ejecute lo que
el modelo diga. Las instrucciones del modelo son una capa extra.

| Defensa | Cómo | Prueba |
|---|---|---|
| Permisos por rol en el servidor | Solo cuentas activas del equipo (401 sin sesión, 403 si la cuenta está inactiva). El rol sale de la sesión y cada rol recibe solo la guía de sus pantallas (`RUTAS_POR_ROL`, copia de `proxy.ts`) | `asistente-contexto.test.ts` (los cuatro roles), "rutas por rol" en `asistente.test.ts` y "rechaza a quien no tiene sesión" en `27-asistente.spec.ts` |
| Sin herramientas ni acciones | Ninguna petición lleva `tools`, `functions` ni similares; si el modelo pide una herramienta, se ignora y solo se lee texto | "ninguna petición lleva herramientas" y "una llamada a herramienta en la respuesta se ignora" |
| Prompt injection | Solo se leen `mensajes` y `ruta`; rol, instrucciones, modelo y proveedor que mande el navegador se ignoran; no se aceptan mensajes `system`; la ruta solo pasa si parece una ruta del panel; reglas de seguridad fijas en las instrucciones | "el cuerpo no puede cambiar rol, sistema...", "solo existen los roles usuario y asistente", "la ruta solo se usa si parece una ruta del panel", "sección de seguridad contra prompt injection"; en e2e, "campos extra" |
| CSRF | Si llega el encabezado `Origin`, debe ser el del sitio (403); `Origin: null` se rechaza | "CSRF: el Origin debe ser el del sitio" y e2e "la API se defiende" |
| Tipo y tamaño | 415 si no es JSON; 413 si pasa de 64 KB (se mide el tamaño real, no solo `Content-Length`); 400 si los datos no son válidos | "solo se acepta Content-Type JSON", "cuerpos de más de 64 KB", "rechaza cuerpos inválidos"; e2e "la API valida lo que recibe" y "la API se defiende" |
| Límite de uso | 20 preguntas por minuto por persona (429); 30 s de tiempo máximo por respuesta; tope de tokens | El limitador: `web/tests/rate-limit.test.ts`. El 429 del asistente no tiene prueba propia |
| Sin caché | Todas las respuestas llevan `Cache-Control: no-store` y `X-Content-Type-Options: nosniff` | e2e "la API se defiende" y "rechaza a quien no tiene sesión" |
| XSS | La respuesta se muestra como texto (React la escapa); nunca como HTML ni Markdown convertido | e2e "HTML no se ejecuta (XSS)" |
| SSRF | La dirección, el modelo y la llave salen solo de las variables de entorno, nunca de la petición | "SSRF: la URL del proveedor solo sale de las variables de entorno"; e2e "campos extra" |
| Llaves fuera de registros | La llave va solo en encabezados; el aviso del panel muestra nombres de variables, nunca valores; si el proveedor repite la llave en un error, la consola la oculta. Lo que escribe la persona no va a la consola ni a la bitácora | "la llave solo va en encabezados", "el aviso nunca muestra el valor de la llave", "el detalle para la consola oculta la llave" |

> [!IMPORTANT]
> El límite de 20 por minuto vive **en memoria, por instancia**. En hosting
> serverless (Vercel, Netlify) cada instancia cuenta por separado y el contador se
> reinicia cuando la instancia se apaga: es un freno, no un tope exacto. Para
> controlar el gasto, pon también un límite de uso en el panel del proveedor.

### Recorrido de una pregunta

```mermaid
sequenceDiagram
  actor E as Persona del equipo
  participant N as Navegador
  participant A as API /api/asistente
  participant P as Proveedor de IA
  E->>N: Escribe una pregunta
  N->>A: POST con mensajes y ruta
  A->>A: Origin, JSON y tamaño declarado (403, 415, 413)
  A->>A: Sesión y rol del equipo (401, 403)
  A->>A: Proveedor listo (503) y límite por persona (429)
  A->>A: Lee hasta 64 KB reales y valida (413, 400)
  alt Modo demo
    A-->>N: Texto fijo de prueba, sin red
  else Proveedor configurado
    A->>A: Arma la guía del rol, sin herramientas
    A->>P: Guía y últimos 12 mensajes (30 s máximo)
    P-->>A: Respuesta
    A->>A: Toma solo el texto
    A-->>N: Texto con Cache-Control no-store
  end
  N-->>E: Muestra el texto, nunca como HTML
```

### Si no responde

| Lo que pasa | Qué revisar |
|---|---|
| Profesionales no ven el botón | El asistente no está activado; coordinación ve qué falta al abrirlo |
| "El asistente no pudo responder. Revisa la configuración del proveedor." | La consola del servidor muestra una línea `[asistente]` con el estado del proveedor (sin la llave): 401 o 403 suele ser la llave, 404 el modelo o la URL, "tardó más de 30 s" un modelo local lento |
| "Vas muy rápido" | Pasaron las 20 preguntas por minuto de esa persona; espera un minuto |
| Con un modelo local en un hosting en la nube no responde | `localhost` es la máquina del hosting: usa una dirección que el hosting alcance |

### Cambiar la guía que recibe el modelo

| Qué | Dónde |
|---|---|
| Reglas generales y de seguridad | `instruccionesSistema` y `REGLAS_DE_SEGURIDAD` en `web/src/lib/asistente/nucleo.ts` |
| Cómo se llama cada rol y las palabras del nicho que recibe | `ROL_EN_PALABRAS` y `contextoAsistente` en `web/src/lib/asistente/contexto.ts` |
| Ayuda de cada pantalla (la misma del botón **?**) | `web/src/lib/help-content.ts`: al cambiarla cambia también lo que sabe el asistente |
| Preguntas de ejemplo del chat vacío | `sugerenciasAsistente` en `contexto.ts` |
| Qué pantallas puede explicar cada rol | `RUTAS_POR_ROL` en `nucleo.ts`. Debe coincidir con `web/src/proxy.ts`, que es quien decide el acceso |

Después corre `cd web && npm test`: las pruebas revisan que sigan las reglas de
seguridad y que cada rol reciba solo lo suyo.

### Agregar otro proveedor

Si el proveedor tiene una API compatible con OpenAI, no hace falta código: usa
`openai` con su `ASISTENTE_URL`. Si no:

1. En `nucleo.ts`, agrégalo a `PROVEEDORES_ASISTENTE` y su dirección a `URL_POR_DEFECTO`
   (y, si pide llave, a la revisión de `leerConfigAsistente`).
2. Agrega su caso en `armarPeticion` (sin campos de herramientas, la llave solo en
   encabezados) y en `leerRespuesta` (solo partes de texto).
3. En `web/tests/asistente.test.ts`, agrégalo a `CONFIGS_REALES` para que las pruebas de
   herramientas y llaves lo cubran, más una prueba de su petición y su respuesta.
4. Actualiza los textos que listan proveedores: el aviso de `leerConfigAsistente`, el
   panel sin activar (`web/src/components/asistente/asistente.tsx`), `web/.env.example`
   y esta sección.

---

## Idiomas

Las pantallas están en español de México (el original), inglés, chino simplificado,
japonés, portugués de Brasil y alemán, más las variantes `es-419`, `en-GB` y `pt-PT`,
que solo traen lo que cambia. Los manuales y el README están en los mismos seis idiomas.

**Cambiar de idioma.** El selector (`web/src/components/shared/selector-idioma.tsx`)
está al pie del menú lateral de cada panel, debajo del formulario para entrar, al pie
del sitio público, en `/calendario` y en `/instalar`. Llama a la acción `guardarIdioma`
(`web/src/lib/idiomas/acciones.ts`): pone la cookie `idioma` por un año y, si hay
sesión, guarda el idioma en la cuenta (`profiles.idioma`, migración `052_idioma_por_usuario.sql`)
con la sesión de la persona, así que RLS solo le deja cambiar su fila y esa columna.
Así el idioma la sigue en cualquier equipo. No se deduce del navegador.

**Qué idioma se ve.** En este orden: el guardado en la cuenta, la cookie `idioma` del
navegador, el idioma general de la plataforma, la variable `IDIOMA_POR_DEFECTO` y, al
final, `es-MX`. Para no consultar la base en cada página, `web/src/proxy.ts` copia el
idioma de la cuenta a la cookie `idioma` y deja la cookie `idioma_sync` por 10 minutos;
mientras exista, no vuelve a leer la base. Por eso un cambio hecho en otro equipo, o
por coordinación en Usuarios, llega a una sesión abierta en máximo 10 minutos. Las
páginas públicas (sitio, `/login`) no pasan por el proxy: usan la cookie que ya tenga
el navegador.

**Idioma general de la plataforma.** Coordinación lo elige en Panel → Configuración y
se guarda en `system_config`, llave `idioma_general` (el sitio público la lee sin
sesión). Es el idioma de quien no ha elegido uno y el de lo que se guarda o va a leer
otra persona, por ejemplo el resumen de una solicitud en Aprobaciones o el concepto
de un cobro en línea (`getTInstalacion()` y `useTInstalacion()`). La opción *El de la
instalación* borra la llave.

**Idioma por defecto de la instalación.** La variable `IDIOMA_POR_DEFECTO` (web; valores:
`es-MX`, `es-419`, `en`, `en-GB`, `zh-CN`, `ja`, `pt-BR`, `pt-PT`, `de`) es el respaldo
cuando coordinación no ha elegido un idioma general. Vacía o con otro valor, es `es-MX`.

**Idioma de cada cuenta.** Coordinación puede fijarlo al crear o editar una cuenta en
Usuarios (campo *Idioma*; *Sin elegir* usa el general), para que la persona entre
desde el primer día en su idioma; después cada quien lo cambia con el selector. Solo
superadmin, por `/api/users`. Al agregar un idioma a la app hay que ampliar el `CHECK`
de `profiles.idioma` con una migración nueva (`web/tests/idiomas.test.ts` lo revisa).

La moneda (MXN) y la zona horaria no cambian con el idioma. El bot de WhatsApp sigue
solo en español. La plantilla de correo de cuenta (`docs/correos/`) se instala una vez
en Supabase Auth y es la misma para todas las cuentas: sale en el idioma en que la
instales, no en el de cada persona.

**Corregir una traducción.**

1. Busca el texto en español en `scripts/idiomas/textos.json`: dice en qué archivos sale.
2. Cambia su valor en `web/src/idiomas/<idioma>.json`. La clave es el texto en español
   y no se toca; conserva `{variables}` y marcas como `<1>…</1>`.
3. Corre `node scripts/idiomas/revisa-textos.mjs <idioma>` y, en `web/`, `npm test`.
4. Para un manual, corrige `docs/<idioma>/…` y corre
   `node scripts/idiomas/revisa-idiomas.mjs docs/<idioma>/manual-tecnico.md --sellar`.

Si no programas, abre un issue con la pantalla, el texto que ves y la corrección.
Guía completa: `scripts/idiomas/README.md`.

---

## Requisitos y dispositivos compatibles (resumen)

**Para usarlo (personas atendidas, profesionales y coordinación).** Funciona en el
navegador; no hay que instalar nada. Sirve en cualquier sistema operativo
(Windows, macOS, Linux, ChromeOS, Android, iOS y iPadOS) siempre que el navegador
sea de estas versiones o más nuevo:

| Navegador | Versión mínima | En la práctica |
|---|---|---|
| Chrome / Edge (y los basados en Chromium: Brave, Opera, Samsung Internet reciente) | 111 (marzo 2023) | Celulares Android con Chrome al día |
| Firefox | 128 (julio 2024) | |
| Safari | 16.4 (marzo 2023) | iPhone y iPad con iOS/iPadOS 16.4 o más nuevo; en iPhone todos los navegadores usan el motor de Safari |

Las versiones salen de lo que exigen Next.js 16 ([navegadores soportados](https://nextjs.org/docs/architecture/supported-browsers))
y Tailwind CSS 4 ([compatibilidad](https://tailwindcss.com/docs/compatibility)); están
fijadas en `browserslist` de `web/package.json`. Internet Explorer y navegadores más
viejos no funcionan.

**Pantallas.** El diseño se adapta desde celulares de 360 px de ancho hasta
monitores grandes: en celular el menú del panel se abre con el botón ☰, los
formularios pasan a una columna y las tablas se deslizan de lado. Para el trabajo
diario de coordinación (calendario, aprobaciones, reportes) conviene una tableta
horizontal o una computadora. No es una app de tienda (no es PWA): se usa desde el
navegador y se puede agregar un acceso directo a la pantalla de inicio.

**Para instalarlo y hospedarlo.**

- Servidor: cualquier hosting que corra **Node.js 20.9 o más nuevo** (recomendado 22 LTS),
  en Linux, macOS o Windows y en procesadores x64 o ARM64. No hay una arquitectura
  mínima propia: la pone Node.js ([plataformas soportadas](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)).
- Base de datos: un proyecto de Supabase (plan gratuito o de pago).
- Bot de WhatsApp (opcional): Python 3.11 o Docker.
- Para desarrollar: Node.js 20.9+, Git, y para la base local la CLI de Supabase con Docker.

