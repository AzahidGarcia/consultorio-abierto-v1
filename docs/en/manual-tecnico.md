<!-- fuente: docs/manual-tecnico.md cec854cbb2ff -->
# Technical manual · Consultorio Abierto

[Español](../manual-tecnico.md) · **English** · [简体中文](../zh-CN/manual-tecnico.md) · [日本語](../ja/manual-tecnico.md) · [Português](../pt-BR/manual-tecnico.md) · [Deutsch](../de/manual-tecnico.md)

> The screenshots show the app in Spanish. If something reads oddly, open an issue with your correction.

For anyone who installs, deploys or maintains Consultorio Abierto. It includes diagrams of
the architecture and the workflows, and real screenshots of the guided installation. You can follow sections 4
and 14 without coding (using only the browser); the rest assumes that
you know how to use a terminal and Git, not that you know this code. The short version of the
no-coding path is in the README.

**Contents**

1. [How it's built](#1-how-its-built)
2. [Free stack and its limits](#2-free-stack-and-its-limits)
3. [Local installation](#3-local-installation)
4. [Production installation, step by step](#4-production-installation-step-by-step)
5. [Environment variables](#5-environment-variables)
6. [Email: password reset](#6-email-password-reset)
7. [Two-step verification](#7-two-step-verification)
8. [Backups and recovery](#8-backups-and-recovery)
9. [Dependency map and `npm run impacto`](#9-dependency-map-and-npm-run-impacto)
10. [Tests and automated checks](#10-tests-and-automated-checks)
11. [WhatsApp bot (optional)](#11-whatsapp-bot-optional)
12. [Common problems](#12-common-problems)
13. [Add a practice type](#13-add-a-practice-type)
14. [Online payment (optional)](#14-online-payment-optional)
15. [Privacy options](#15-privacy-options)
16. [Screenshots for the manuals](#16-screenshots-for-the-manuals)
17. [Technical glossary](#17-technical-glossary)
18. [Appearance: themes and design tokens](#18-appearance-themes-and-design-tokens)
19. [How to ask an AI to help you edit it or adapt it to your business](#19-how-to-ask-an-ai-to-help-you-edit-it-or-adapt-it-to-your-business)
20. [AI assistant](#ai-assistant)
21. [Languages](#languages)
22. [Requirements and supported devices](#requirements-and-supported-devices-summary)

### Quick route: where do I start?

```mermaid
flowchart TD
  A[I want to use Consultorio Abierto] --> B{Do you know how to use a terminal and Git?}
  B -- No --> C["No-coding path (README)<br/>Supabase + hosting with a button"]
  C --> D["4.1 Create the Supabase project and paste instalacion-completa.sql"]
  D --> E["4.3 Deploy the web app with the hosting button"]
  E --> F["4.2 Open /instalar and create the first account"]
  B -- Yes --> G{To try it out or for production?}
  G -- Try it --> H["3. Local installation with the Supabase CLI and Docker"]
  G -- Production --> I["4. Production installation with the CLI"]
  F --> J["Optional: 6. Email · 7. Two-step · 14. Online payment · 11. Bot"]
  I --> J
```

> [!WARNING]
> Never run `supabase/seed.sql` in production (it creates sample accounts with a
> known password), and never put the `service_role` key in the browser or in
> a public repository.

---

## 1. How it's built

```mermaid
flowchart LR
  N[Browser<br/>phone, tablet or PC] --> W
  subgraph W["web/ · Next.js 16 (App Router)"]
    PX[proxy.ts<br/>session, role and two-step] --> PG[Pages<br/>public · /admin · /terapeuta · /calendario]
    PX --> API["/api/*<br/>check role and ownership"]
  end
  subgraph S["Supabase (one project)"]
    DB[(Postgres<br/>tables · RLS · functions)]
    AU[Auth<br/>accounts · TOTP · emails]
    ST[Storage<br/>private buckets]
  end
  PG --> DB
  API --> DB
  API --> AU
  API --> ST
  BOT["bot/ (optional)<br/>FastAPI + scheduled tasks"] --> DB
  WA[WhatsApp<br/>Evolution API] <--> BOT
  PAY["Stripe or Mercado Pago<br/>(optional)"] -- signed notifications --> API
```

**How a protected request travels.** The session is checked twice: in the code
and in the database.

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as proxy.ts
  participant R as /api route
  participant D as Postgres (RLS)
  B->>P: Request with session cookie
  P->>P: Valid session? Role allowed? Two-step done?
  P-->>B: Redirects to /login or /verificar-2fa if something is missing
  P->>R: Continues
  R->>R: Checks the role and that the row belongs to the person
  R->>D: Query with the person's JWT
  D->>D: RLS filters rows by role and therapist
  D-->>R: Only the allowed rows
  R-->>B: Response
```

**Main tables** (simplified; the details are in `supabase/migrations/`):

```mermaid
erDiagram
  profiles ||--o| therapists : "account of"
  therapists ||--o{ patients : sees
  patients ||--o{ sessions : has
  therapists ||--o{ sessions : gives
  rooms ||--o{ sessions : "used in"
  patients ||--o{ recurrence_schedules : "series for"
  sessions ||--o{ payments : "paid with"
  patients ||--o{ cobros_en_linea : "payment link"
  pending_approvals }o--|| patients : "about"
  intake_submissions }o--o| therapists : "prefers"
  profiles ||--o{ audit_log : "logged in"
```

- **Two layers of permissions.** Each `/api` route checks role and ownership in
  TypeScript, and Postgres also applies RLS: queries made within a session carry the
  person's JWT. If one layer fails, the other still protects the data.
- **Business rules in a single place.** Payments (`web/src/lib/domain/pagos.ts`,
  `reglas-pago.ts`), dates (`tiempo.ts`), schedule (`conflict-checker.ts`,
  `availability.ts`), permissions (`auth.ts`) and two-step verification (`mfa.ts`).
  Everything else calls them. See section 9.
- **Brand and text** in `web/src/config/site.ts`.
- **No server of your own:** the web app runs on a serverless service and everything else
  runs on Supabase. The bot is the only piece that needs an always-on process.

---

## 2. Free stack and its limits

Figures taken from the official pages on December 18, 2026. Check them before
you decide: they change without notice.

| Piece | Service | What you get for free | What you need to know |
|---|---|---|---|
| Database, Auth and files | Supabase Free | 500 MB of database, 1 GB of files, 5 GB of transfer, 50,000 monthly active users, 2 active projects | **No automatic backups** (section 8). The project **is paused after 1 week without activity**. Two-step verification with an app (TOTP) is free; by SMS it isn't. |
| Account email | Your own SMTP (Resend, Brevo or Gmail) | Resend: 3,000 a month and 100 a day, with your own verified domain. Brevo: 300 a day. Personal Gmail: up to 500 a day. | The email service that comes with Supabase **is not suitable for production** (section 6). |
| Web | Vercel Hobby | Free plan with monthly limits | Its terms limit Hobby to **personal or non-commercial use**. If the organization charges for its services, check with Vercel whether it applies or use another host. |
| Web (alternative) | Cloudflare Workers Free (with OpenNext) | 100,000 requests a day | 10 ms of CPU per request: test the whole system before you move. |
| Bot | Any server with Docker | — | We haven't verified any reliable free option: it needs to be always on. It's optional. |
| Domain | Any registrar | — | It has a yearly cost. You need it for good email deliverability. |

For a practice with dozens of therapists and hundreds of patients, Supabase's free
plan is more than enough. What runs out first is file
storage, if you upload many photos of receipts or INE cards (Mexico's voter ID).

---

## 3. Local installation

Requirements: Node.js 20.9 or later, [Supabase CLI](https://supabase.com/docs/guides/cli) and Docker.

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) Local database with migrations and fictional sample data
supabase init        # first time only
supabase start       # prints the local URL and keys
supabase db reset    # runs supabase/migrations/* and supabase/seed.sql

# 2) Web
cd web
cp .env.example .env.local   # paste the URL and keys from `supabase start`
npm install
npm run dev                  # http://localhost:3000
```

Sample users: `admin` (coordination team), `terapeuta1` to `terapeuta4`,
`lectura` and `calendario`. They all use the password `cambia-esta-clave-123`, for
development only. You can see the emails Supabase sends locally in Inbucket/Mailpit,
at the address printed by `supabase start`.

---

## 4. Production installation, step by step

Use **two Supabase projects**: one for testing and one for production. Make every
change in the test project first.

### 4.1 Supabase

1. Create the project at [supabase.com](https://supabase.com). Choose the region
   closest to your users and save the database password in a password manager.
2. Create the tables. Choose one way:
   - **Without coding:** open `supabase/instalacion-completa.sql`, copy all of it, paste it into
     *SQL Editor* and press **Run**, only once, in the new project. It's all the
     migrations put together (generated with `npm run sql:instalacion`; it has a `COMMIT`
     between migrations so that it works as a single query).
   - **With the CLI:**
     ```bash
     supabase login
     supabase link --project-ref <ID-del-proyecto>
     supabase db push          # runs supabase/migrations/* in order
     ```
   > [!WARNING]
   > **Don't run `seed.sql` in production**: it creates sample accounts with a known password.

   To update an existing installation, apply only the new migrations
   (with the CLI, or by pasting each new file from `supabase/migrations/` into the SQL Editor).
3. *Authentication → URL Configuration*:
   - **Site URL**: `https://tu-dominio.org`
   - **Redirect URLs**: `https://tu-dominio.org/**`
4. In the *Authentication* settings: turn on **Secure password change**
   (Email provider) and turn off **Allow new users to sign up**: the coordination
   team creates the accounts, and this way nobody can create users with the public key.
5. Set up email (section 6) and the template in `docs/correos/`.
6. *Project Settings → API*: copy the URL, the `anon` key (public) and the
   `service_role` key (secret).

### 4.2 First coordination account

**With the setup wizard (recommended).** First set `CLAVE_INSTALACION` on your hosting
(a long phrase that only you know) and deploy again. Then:

1. Open `https://tu-dominio.org/instalar`. The page checks the installation item by
   item: green is fine, yellow is worth a look and red must be fixed.

   ![Installation check at /instalar](../img/instalacion/instalar-1-revision.png)

2. Fill in the form: the installation key, your name, the username you'll
   sign in with, your email and a password of 12 characters or more.

   ![Form for the first account](../img/instalacion/instalar-2-formulario.png)

3. Press **Create coordination account**. The account is confirmed without depending
   on email, and you can now sign in at `/login` with your username.

   ![Account created](../img/instalacion/instalar-3-listo.png)

| Item in the check | If it's red or yellow |
|---|---|
| Supabase variables | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `SUPABASE_SERVICE_ROLE_KEY` is missing (section 5). |
| Database | `instalacion-completa.sql` wasn't run or some migrations are missing (4.1). |
| Coordination account | Normal in a new installation: create it with the form. |
| Installation key | `CLAVE_INSTALACION` is missing from the hosting. |
| Site address | `NEXT_PUBLIC_SITE_URL` is missing; add it in Supabase too (4.1 step 3). |
| Online payment | Optional; if you turned it on, a key is missing (section 14). |
| Email (SMTP) | It can't be checked from here; set it up (section 6). |
| Privacy notice | It's still the template: fill in the details and ask for a legal review. |

> [!IMPORTANT]
> The form only exists while there is no coordination account;
> after that, only signed-in members of the coordination team can see `/instalar`. Delete `CLAVE_INSTALACION`
> when you're done.

**By hand (alternative):**

1. *Authentication → Users → Add user*: email and a temporary password, with
   **Auto Confirm User** checked.
2. Copy that person's `UID` and run this in *SQL Editor*:
   ```sql
   INSERT INTO public.profiles
     (user_id, full_name, role, is_active, username, email, phone, must_change_password)
   VALUES
     ('<UID>', 'Nombre Apellido', 'superadmin', true, 'coordinacion',
      'correo@tu-dominio.org', '5215500000000', true);
   ```
3. Sign in with the username `coordinacion`; the system will ask you to change the password.
   From there, create the other accounts in *System accounts*.

### 4.3 Web

On any Node.js hosting (you choose; see the table of free plans in the README):

1. Import the repository with **Root Directory** (or *Base directory*) `web/`.
   - **Vercel:** the README button or *Add New > Project*. According to its terms, the Hobby plan is only for
     personal or non-commercial use.
   - **Netlify:** *Add new site > Import an existing project*, *Base directory* `web`
     (`web/netlify.toml` already includes the build command).
   - **Render:** the README button (it uses `render.yaml`) or *New > Blueprint*.
2. Set the variables from section 5 (the required ones plus `CLAVE_INSTALACION`).
3. Deploy and open `https://tu-dominio.org/instalar`.
4. Before you open to the public, fill in `NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO` and
   `NEXT_PUBLIC_CORREO_PRIVACIDAD`, and **ask a lawyer to review** `/aviso-de-privacidad`
   (it's a template).

### 4.4 Check that everything works

- Sign in as the coordination team, create a test therapist and sign in with that account.
- Use **I forgot my password** with a real account: the email should arrive in Spanish.
- Turn on two-step verification for your account and sign in again.
- Run the permission tests against the **test** project (section 10).

---

## 5. Environment variables

### Web (`web/.env.local` locally, hosting dashboard in production)

| Variable | What it's for | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL of the Supabase project | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public key; RLS protects the data | No |
| `SUPABASE_URL` | Optional: the same URL for the server (empty = uses the one above) | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Key that bypasses RLS. Server only | **Yes** |
| `NEXT_PUBLIC_SITE_URL` | Public URL (metadata) | No |
| `NEXT_PUBLIC_WHATSAPP_COORDINATOR` | The coordination team's WhatsApp number, digits only, with area code | No |
| `NEXT_PUBLIC_BOT_URL` | URL of the bot, for the simulator | No |
| `BOT_DEMO_TOKEN` | Same as the bot's `DEMO_TOKEN` | **Yes** |
| `CLAVE_INSTALACION` | Key for creating the first account at `/instalar`. Delete it afterward | **Yes** |
| `PAGOS_EN_LINEA` and the provider's keys | See section 14 | **Yes** (the keys) |
| `NEXT_PUBLIC_ACEPTA_MENORES`, `EXPORTAR_DATOS_SENSIBLES` | See section 15 | No |
| `ASISTENTE_PROVEEDOR`, `ASISTENTE_MODELO`, `ASISTENTE_LLAVE`, `ASISTENTE_URL`, `ASISTENTE_MAX_TOKENS` | AI assistant in the panel (optional). See [AI assistant](#ai-assistant) | **Yes** (`ASISTENTE_LLAVE`) |

Never give `SUPABASE_SERVICE_ROLE_KEY` the `NEXT_PUBLIC_` prefix: it would be
visible in the browser.

### Practice type and brand (web, optional)

These let you adapt the system without touching code. They are all public (the browser
can see them), so don't put secrets here. If one is empty, the system uses the
value from the practice type or the one in `web/src/config/site.ts`.

| Variable | What it's for |
|---|---|
| `NEXT_PUBLIC_NICHO` | Practice type: `psicologia-comunitaria`, `psicologia`, `nutricion`, `fisioterapia`, `tutorias`, `coaching` or `generico` (default). An unknown value uses `generico` and shows a warning in the console |
| `NEXT_PUBLIC_NOMBRE_ORGANIZACION`, `NEXT_PUBLIC_RAZON_SOCIAL` | Short name and legal name |
| `NEXT_PUBLIC_ESLOGAN`, `NEXT_PUBLIC_DESCRIPCION` | Tagline and description (empty = the ones from the practice type) |
| `NEXT_PUBLIC_CIUDAD`, `NEXT_PUBLIC_CORREO_CONTACTO` | Public contact details |
| `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD` | Privacy notice |
| `NEXT_PUBLIC_INSTAGRAM_URL` | Full URL; leave it empty to hide the link |
| `NEXT_PUBLIC_DONATIVOS_ACTIVOS` | `true` or `false`. Shows or hides `/donantes` and its links (empty = depends on the practice type) |
| `NEXT_PUBLIC_DONATIVOS_CORREO`, `_BENEFICIARIO`, `_BANCO`, `_CLABE`, `_CUENTA` | Details for donations (the CLABE is Mexico's 18-digit bank account number) |

The `NEXT_PUBLIC_*` variables are fixed at build time: after changing them on
the hosting, you have to deploy again.

### Bot (`bot/.env`)

| Variable | What it's for |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Database access (secret) |
| `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE_NAME` | Connection to WhatsApp through Evolution API |
| `WEBHOOK_SECRET` | Required, 16 characters or more. Signs incoming messages |
| `DEMO_TOKEN` | Required, 16 or more. Must match `BOT_DEMO_TOKEN` |
| `DEMO_MODE` | `true` only in development (enables the simulator) |
| `GOOGLE_*`, `CALENDAR_MOCK` | Optional integration with Google Calendar |
| `COORDINATOR_PHONE`, `ORG_NAME`, `ORG_ADDRESS`, `BOT_NAME` | Text used by the assistant |
| `NICHO` | Wording of the messages. Same value as the web app's `NEXT_PUBLIC_NICHO` (default `generico`) |
| `TERMINO_PROFESIONAL`, `TERMINO_SESION` | Optional: they change one word of the practice type. The session term must be a singular feminine noun in Spanish (sesión, consulta, clase, cita) |
| `NOMBRE_ORGANIZACION` | Optional: name used in messages; if empty, `ORG_NAME` is used |
| `SESSION_CLEANUP_HOURS` | Hours without activity before a conversation restarts (24) |

---

## 6. Email: password reset

**Short answer: password reset by email does work on the free plan, but
only after you connect your own email server (SMTP), which can also be free.**

### Why you need it

Supabase comes with a built-in email server, but its documentation says it
**is not meant for production**: it only delivers to addresses that belong to members of the
project's team in Supabase, and it allows 2 emails per hour. A therapist would see
"Email address not authorized" and would never receive the link.

With your own SMTP set up from the dashboard, the limit goes up to 30 emails per hour
(adjustable in *Authentication → Rate Limits*).

### Free options

| Option | Free limit | You need |
|---|---|---|
| Resend | 3,000 a month, 100 a day | Your own verified domain (DNS records) |
| Brevo | 300 a day | To verify the sender; deliverability is better with your own domain |
| Gmail | 500 a day (personal account) | A Google account with two-step verification and an app password. Good for getting started; an organization is better off with its own domain. |

### Set it up (example with Resend)

1. Create your Resend account, add your domain and create the DNS records it asks for.
2. Create an API key.
3. Supabase → *Authentication → Emails → SMTP Settings*:
   - Host `smtp.resend.com`, port `465`, username `resend`, password: the API key.
   - Sender: `no-responder@tu-dominio.org` and the organization's name.
4. Install the template from `docs/correos/recuperar-contrasena.html` (instructions in `docs/correos/README.md`).

### How it works in the code

1. `/recuperar` calls `resetPasswordForEmail` with `/auth/confirm` as the destination.
2. The email contains a link with a `token_hash`. `web/src/app/auth/confirm/route.ts`
   validates it on the server (`verifyOtp`) and opens a recovery session. That's why
   it works even if the person opens the email on another device.
3. It redirects to `/cambiar-contrasena?recuperacion=1`, where the new password is set.

The route also accepts `?code=` (Supabase's default template), which only
works in the same browser where the reset was requested.

**Account confirmation:** doesn't apply. The coordination team creates accounts that are already confirmed
(`email_confirm: true` in `web/src/app/api/users/route.ts`), with a temporary password.

**Until you have SMTP**, the coordination team can assign temporary passwords in *System accounts*.

---

## 7. Two-step verification

TOTP (a code from an authenticator app) is free and comes enabled in every
Supabase project. In this system it is **optional for each person**.

| Piece | File | What it does |
|---|---|---|
| Rule | `web/src/lib/mfa.ts` | `tieneSegundoPaso` and `faltaSegundoPaso` decide whether the code is still needed |
| Turn on or remove | `web/src/app/(auth)/seguridad/` | `mfa.enroll`, `challengeAndVerify`, `unenroll` |
| Ask for the code | `web/src/app/(auth)/verificar-2fa/` | Server action limited to 5 attempts every 5 min |
| Gates | `web/src/proxy.ts`, `getProfile` in `lib/auth.ts`, `login/actions.ts` | They send the person to `/verificar-2fa` or deny access to the API |
| Database | `supabase/migrations/047_verificacion_dos_pasos.sql` | Restrictive policy `requiere_dos_pasos` on every table with RLS and on Storage, and in `get_user_role`, `is_active_superadmin` and `current_therapist_id` |
| Remove it for someone else | `DELETE /api/users/[id]/mfa` | Coordination team only; recorded in the audit log |

The database layer is the one that really protects you: without it, someone with the
password could call the Supabase API directly using the public key.

**If you add a table with RLS**, add the same policy to it. Test 7 in
`supabase/tests/rls_test.sql` fails if any table is missing it:

```sql
CREATE POLICY requiere_dos_pasos ON public.<tabla> AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.mfa_cumplido())) WITH CHECK ((SELECT public.mfa_cumplido()));
```

**Requiring it for everyone** (for example, for the coordination team): right now it's optional. To make it
mandatory by role, change `mfa_cumplido()` so it also requires `aal2` when
the role calls for it, and in the app send anyone who doesn't have it to `/seguridad`.

**Undoing it**: the header of migration 047 includes the SQL.

---

## 8. Backups and recovery

Supabase's free plan **doesn't include automatic backups**. Make your own:
the full procedure (backup with `pg_dump`, encryption, monthly restore
test, what to do if there's a leak, and data retention) is in
[OPERACION.md](OPERACION.md).

The bare minimum:

```bash
pg_dump "$DB_URL" --schema=public --data-only -Fc -f "respaldo_datos_$(date +%F).dump"
gpg -c "respaldo_datos_$(date +%F).dump"   # encrypted; contains health data
```

Storage files are not included in `pg_dump`: download them separately.

---

## 9. Dependency map and `npm run impacto`

Before you change a rule, it helps to know what it affects. The repository comes
with a map that is generated automatically:

- **`docs/MAPA.md`**: for each core module (listed in `scripts/mapa/config.json`),
  it shows every exported function, how many times it's used and which file and function
  calls it, with its type: Page, API, Action, Component, Module or Infra. At the end
  it lists the SQL functions, which triggers and policies use them and what calls what.
- **`npm run impacto -- <función>`**: follows the whole chain upward and tells
  you which screens and APIs to test again.

Example:

```bash
npm install --prefix web          # the map uses the TypeScript in web/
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

At the end, the output lists, one by one, the pages and APIs you need to test
again. In this example: the sign-in, all the protected pages and the
APIs of each portal.

Workflow for changing a rule:

1. Run `npm run impacto -- <función>` and note what to test.
2. Make the change and test those screens.
3. Run `npm run mapa` to regenerate `docs/MAPA.md` and include it in the same commit.

The automated checks run `npm run mapa:check` and fail if the map is out of
date. If you add a new core module, add it to `scripts/mapa/config.json`.

---

## 10. Tests and automated checks

| What | How | Where it runs |
|---|---|---|
| Pure rules (payments, hours, CSV, AI assistant) | `cd web && npm test` | Locally and in CI |
| Types | `cd web && npx tsc --noEmit` | Locally and in CI |
| Permissions (RLS), including two-step verification | `psql "$DB_URL" -f supabase/tests/rls_test.sql` | Locally (`supabase start`) and in CI |
| End-to-end API tests (roles, money, availability) | `cd scripts/tests && node run-all.js` | Against a **test** Supabase project |
| End-to-end browser tests (Playwright): every screen and workflow in Chromium, Firefox and WebKit, on phone, tablet and desktop | See `e2e/README.md` | Locally (Supabase CLI + Docker) and in CI |
| Map up to date | `npm run mapa:check` | CI |

CI (`.github/workflows/ci.yml`) runs on every push:

```mermaid
flowchart LR
  push[Push or PR] --> web[web<br/>types · map · SQL · tests · build]
  push --> db[db<br/>migrations + RLS on a clean Postgres]
  push --> bot[bot<br/>compiles and imports]
  push --> e2e[e2e<br/>local Supabase + Playwright<br/>6 browsers and screens]
```
`supabase/tests/supabase-shim.sql` imitates the bare minimum of Supabase so the
migrations can run on a regular Postgres.

---

## 11. WhatsApp bot (optional)

Python 3.11 + FastAPI. It receives messages through a webhook from
[Evolution API](https://github.com/EvolutionAPI/evolution-api) and responds with a
state machine (`bot/state_machine.py`, `bot/states/`). Scheduled tasks
(`bot/scheduler.py`): payments on Mondays at 9:00, session reminders every hour
(48-hour window), cleanup of inactive conversations and expiration of
approvals at midnight.

```bash
cd bot
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --port 8080        # or: docker build -t consultorio-bot .
```

- It needs an **always-on** server (because of the scheduled tasks) and an
  Evolution API instance connected to a WhatsApp number.
- It uses the `service_role` key: protect it just like the web app's.
- `GET /health` can be used by an external monitor.
- Keep `DEMO_MODE=false` in production.

Without the bot, the whole system still works; you only lose the reminders and the
automated WhatsApp service.

---

## 12. Common problems

| Symptom | Likely cause | What to do |
|---|---|---|
| "Email address not authorized" when requesting a password reset | You don't have your own SMTP | Section 6 |
| The link in the email goes to the home page or says it expired | The address is missing from *Redirect URLs*, or the link was already used | Section 4.1 step 3; request another link |
| After turning on two-step verification, a session open on another device stops showing data | That session never entered the code | This is expected: reloading goes to `/verificar-2fa` |
| The app doesn't load on Monday morning | The free project was paused after a week without use | Reactivate it from the Supabase dashboard |
| CI fails on `mapa:check` | You changed a rule without regenerating the map | Run `npm run mapa` and commit `docs/MAPA.md` |
| CI fails on RLS test 7 | A new table doesn't have the two-step policy | Section 7 |
| CI fails on `e2e` with a screen that "mide más que la ventana" (is wider than the window) | Something overflows the width on a phone | Add `flex-wrap`, `grid-cols-1` or `overflow-x-auto` to the container; the log names the page |
| CI fails on `e2e` with "errores de JavaScript" (JavaScript errors) | A hydration or code error on that screen | Format dates with the business's time zone (`timeZone`) and check the message in the log |
| Dates or times are off by 6 hours | The computer's time zone was used instead of Mexico City's | Use `fechaCDMX`, `horaCDMX` or `formatTimeOfDayMx` from `lib/domain/tiempo.ts` and `lib/utils.ts` |
| A weekly series appears at a different time | `time_of_day` is stored in UTC | Convert to UTC when saving; the screen shows it in Mexico City time |

---

## 13. Add a practice type

A practice type (*nicho* in the code) is a set of words and text. It doesn't change tables, routes or
rules: the database still stores `patients`, `therapists`, `sessions` and `rooms`,
and the routes are still `/terapeuta/*` and `/admin/pacientes`.

**Web: `web/src/config/nichos.ts`**

1. Add the id to the `NichoId` type (lowercase and hyphens, for example `odontologia`).
2. Copy the closest preset (for example `PSICOLOGIA`), rename it and change:
   - `id`, `nombre`, `descripcion`: how it appears in lists.
   - `terminos`: `persona`, `profesional`, `sesion`, `sala`, `organizacion`, `nota`, `expediente` (each one with `termino('singular', 'plural')`), and `servicio`, `proceso`, `motivo`, `credencial`, `tituloProfesionales`, `todas`, `bienvenida`.
   - `estados`: labels for `active`, `paused`, `discharged`, `archived` (the keys are the database values, don't change them), `solicitudAlta` and `accionAlta`.
   - `sitio`: `tagline`, `descripcion`, `etiqueta`, `heroTitulo`, `heroResaltado`, `heroCierre`, `heroTexto`, `misionTitulo`, `misionTexto`, `misionPuntos` (3) and `servicios` (up to 6, with `titulo` and `desc`).
   - `sugerido`: `duracionSesionMin`, `repartoConOrganizacion` and `donativos`.
3. Add it to the `PRESETS` object. The `NICHOS` list builds itself.

Writing rules, so that the sentences in `labels.ts` and `help-content.ts`
come out right with your preset:

- Prefer nouns that don't change with gender: paciente, cliente, estudiante, terapeuta, docente, profesional, especialista.
- `sesion` and `nota` must be feminine (the labels say "Agendada", "Cancelada").
- `organizacion` must be feminine (some sentences say "la organización").
- `motivo` must start with a masculine noun ("Motivo de...", "Objetivo de...").

**Bot: `bot/terminos.py`**

Add the same id to the `PRESETS` dictionary with `persona`, `profesional`,
`sesion`, `sesiones`, `servicio`, `proceso` and `bienvenida`.

**Where they are used.** `web/src/lib/labels.ts` (`ENTITY`, `NAV_LABEL`, `ACTION`,
`GLOSSARY`, etc.) and `web/src/lib/help-content.ts` build their sentences with the
active preset; the screens read from there. `web/src/config/site.ts` takes the
tagline, the description and whether there are donations from the preset. For new text on
a screen, use `ENTITY.patient`, `ENTITY.Session`, etc., instead of typing
the word by hand.

---

## 14. Online payment (optional)

It comes **turned off** (`PAGOS_EN_LINEA=desactivado`). When it's on, each client's profile
shows **Create payment link**: the coordination team or the assigned
professional generates a Stripe or Mercado Pago link for the fee (or whatever amount they type)
and sends it by WhatsApp or email. Whoever installs the system chooses the provider, the account and the
hosting; each provider sets its own fees.

### How it works

1. `POST /api/pagos-en-linea/cobros` checks permissions, saves the charge in
   `cobros_en_linea` (migration 048) and asks the provider for the link.
2. The person pays on the provider's page and returns to `/pago/gracias`
   (or `/pago/cancelado`).
3. The provider notifies `POST /api/pagos-en-linea/aviso`. The signature is verified
   (always for Stripe; for Mercado Pago if there is a secret, and with Mercado Pago the payment is also
   looked up in its API using your token), the amount and currency are checked, and the
   payment is recorded with `registrarPago()` (the same split rule as a bank transfer, already
   verified). If the notification is repeated, it isn't recorded twice.
4. If something fails on our side, the response is 500 and the provider tries again.

```mermaid
sequenceDiagram
  actor T as Therapist or coordination team
  participant W as Web
  participant DB as Supabase
  participant P as Stripe / Mercado Pago
  actor U as Client
  T->>W: Create payment link (amount)
  W->>DB: Saves the charge as "pending"
  W->>P: Asks for the link
  P-->>W: Payment URL
  W-->>T: Link copied
  T->>U: Sends it by WhatsApp or email
  U->>P: Pays
  P->>W: Signed notification to /api/pagos-en-linea/aviso
  W->>W: Verifies signature, amount and currency
  W->>DB: Marks it as "paid" (only once) and records the verified payment
```

Code: `web/src/lib/pagos-en-linea/` (`stripe.ts`, `mercadopago.ts`, `firmas.ts`,
`config.ts`) with `fetch` and `node:crypto`, no SDK. Tests: `web/tests/firmas-pago.test.ts`
and `pagos-config.test.ts`.

### Stripe

1. Create your Stripe account and stay in **test mode** at first.
2. *Developers > API keys*: copy the **Secret key** (`sk_test_...`) into `STRIPE_SECRET_KEY`.
3. *Developers > Webhooks > Add destination*: events `checkout.session.completed`,
   `checkout.session.async_payment_succeeded` and `checkout.session.async_payment_failed`;
   URL `https://tu-dominio.org/api/pagos-en-linea/aviso`; event format "Snapshot".
   Copy the **Signing secret** (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.
4. Set `PAGOS_EN_LINEA=stripe` and `NEXT_PUBLIC_SITE_URL`, and deploy again.
5. Try a link with Stripe's test card (`4242 4242 4242 4242`, any
   future date and CVC). The payment should appear in the person's *Recent payments*.
6. To charge for real, switch to the `sk_live_...` keys and create the webhook in
   live mode too (it has a different secret).

### Mercado Pago

1. In *Tus integraciones* (Your integrations), create an application (Checkout Pro).
2. *Credenciales de prueba* (Test credentials): copy the **Access Token** into `MERCADOPAGO_ACCESS_TOKEN`.
3. *Webhooks*: URL `https://tu-dominio.org/api/pagos-en-linea/aviso`, event **Pagos** (Payments).
   Copy the **clave secreta** (secret key) into `MERCADOPAGO_WEBHOOK_SECRET` (optional but recommended).
4. Set `PAGOS_EN_LINEA=mercadopago` and `NEXT_PUBLIC_SITE_URL` (it must be `https://` for
   Mercado Pago to accept the automatic return and the notifications) and deploy again.
5. Test it with Mercado Pago's test accounts and cards; then switch to the
   production credentials.

### If something doesn't add up

- `/instalar` tells you which variable is missing. Without all the required ones, online payment
  stays off (the system doesn't go down) and the server log says so.
- If the provider charged a different amount from the one on the charge, the payment isn't recorded and an
  ALERTA (alert) is left in the log: check it in the provider's dashboard and record it by hand if appropriate.
- Refunds are made in the provider's dashboard; afterward, correct the payment in the system.

---

## 15. Privacy options

They come with the safest value; the reasons are in [DECISIONES.md](DECISIONES.md).

| Variable | Default | What it does |
|---|---|---|
| `NEXT_PUBLIC_ACEPTA_MENORES` | `false` | With `true`, the public form accepts people under 18 and requires a parent's or guardian's name, phone and consent (`guardian_*` columns in `intake_submissions`). With `false`, the "< 18" option doesn't appear and the form asks the person to contact the organization. |
| `EXPORTAR_DATOS_SENSIBLES` | `false` | With `true`, the client CSV includes the reason for the visit, coordination notes and emergency contact. Every export is recorded in the audit log. |

Encrypted automatic backups (off until you add their secrets):
[OPERACION.md](OPERACION.md#automatic-backup-with-github-optional).

---

## 16. Screenshots for the manuals

The images in `docs/img/` are real screenshots taken with Playwright on a
local database with made-up data (`supabase/seed.sql` plus
`scripts/manuales/datos-demo.sql`). To regenerate them after changing screens:

1. Start the local Supabase and the web app as described in `e2e/README.md`, with `ASISTENTE_PROVEEDOR=demo`
   (the assistant screenshots use its test mode).
2. `supabase db reset` (empty database, no seed).
3. `cd e2e && npx playwright test -c playwright.capturas.config.ts --project=instalacion`
4. Load the data: `psql "$DB_URL" -f supabase/seed.sql -f scripts/manuales/datos-demo.sql`
   and leave only the `lectura` account with `must_change_password = true`.
5. `npx playwright test -c playwright.capturas.config.ts --project=escritorio --project=celular`
6. Compress the images: `python3 scripts/manuales/optimizar-imagenes.py docs/img` (requires Pillow).

| Folder | Contents |
|---|---|
| `docs/img/escritorio/` | Screens at 1280×800. |
| `docs/img/celular/` | Screens on an iPhone 13 (390×844). |
| `docs/img/instalacion/` | The `/instalar` wizard. |

---

## 17. Technical glossary

| Term | Meaning |
|---|---|
| App Router | Next.js's way of organizing routes in `web/src/app/`. |
| CI | Automated checks in GitHub Actions on every change. |
| Hydration | The moment when React takes over the server's HTML in the browser; if the text doesn't match, it reports an error. |
| JWT | The session's signed credential; Postgres uses it for RLS. |
| Migration | A numbered SQL file that changes the database; they are applied in order. |
| `proxy.ts` | Code that runs before every page: it checks the session, role and two-step verification. |
| RLS | *Row Level Security*: Postgres rules that decide which rows each account can see. |
| `service_role` | Supabase's secret key that bypasses RLS; server only. |
| Design token | A CSS variable with a brand value (`--brand-teal`, `--radio`…). Every screen uses it instead of a fixed color. |
| TOTP | The 6-digit code from the authenticator app (two-step verification). |
| Webhook / notification | A call that Stripe or Mercado Pago makes to the system when a payment changes. |

---

## 18. Appearance: themes and design tokens

There are two ways into the appearance settings, and both use the same thing underneath: the editor in the
panel (without coding) and three files (with code).

```mermaid
flowchart LR
  E["Panel → Appearance<br/>(superadmin)"] -->|PUT /api/apariencia| N[normalizarApariencia<br/>validates colors and options]
  N --> DB[("system_config<br/>key 'apariencia'")]
  DB -->|"public read (anon),<br/>cached for 10 s"| L[lib/apariencia.ts<br/>leerApariencia]
  L --> R["app/layout.tsx<br/>&lt;style id=apariencia&gt; :root{--brand-*}"]
  R --> T["Tailwind classes<br/>bg-brand-surface · text-brand-teal · font-titulos"]
  C[config/apariencia.ts<br/>TEMAS · FUENTES · SECCIONES_INICIO] --> N
  C --> E
  G["globals.css<br/>default values (Sage)"] --> T
```

| File | What's in it | When to change it |
|---|---|---|
| `web/src/config/apariencia.ts` | Themes, available fonts, home page sections, validation (`normalizarApariencia`), contrast and `variablesApariencia` | To add or change a theme, a font or a section |
| `web/src/app/globals.css` | Tokens with the default theme's values (`:root`) and the `@theme inline` block that connects them to Tailwind | To change the default theme without using the panel, or to add a token |
| `web/src/lib/fuentes.ts` | Google fonts loaded with `next/font` (`preload: false`: only the ones in use are downloaded) | To add a font |
| `web/src/lib/apariencia.ts` | `leerApariencia()`: reads the saved appearance with the public key and caches it for 10 s | Rarely |
| `web/src/app/api/apariencia/route.ts` | Saves (superadmin only) and leaves a record in the audit log | Rarely |
| `web/src/components/apariencia/editor-apariencia.tsx` | The editor screen and its preview | To change the editor |
| `supabase/migrations/049_apariencia.sql` | Lets `anon` read **only** the `apariencia` key in `system_config` | No need to |

**Tokens.** Every screen uses classes that read CSS variables, never fixed colors:

| Token | Tailwind class | Use |
|---|---|---|
| `--brand-teal` (accent) | `bg-brand-teal`, `text-brand-teal` | Buttons, links, details |
| `--brand-text`, `--brand-muted` | `text-brand-text`, `text-brand-muted` | Main and secondary text |
| `--brand-bg`, `--brand-surface`, `--brand-surface-2` | `bg-brand-bg`, `bg-brand-surface` | Background, cards, cards on hover |
| `--brand-border` | `border-brand-border` | Lines |
| `--brand-red`, `--brand-green`, `--brand-yellow`, `--brand-blue`, `--brand-purple`, `--brand-orange` | `text-brand-red`… | Statuses (paid, canceled, pending); they adjust automatically to a light or dark background |
| `--fuente-titulos`, `--fuente-texto` | `font-titulos`, `font-sans` | Typography |
| `--titulos-transform` | (on `h1`–`h6` and `.font-titulos`) | Uppercase headings |
| `--radio` | `rounded-tema` | Corners of buttons and cards |

> [!NOTE]
> The names `brand-teal` and `brand-purple` are kept for compatibility with the
> code; the theme decides their actual color. The accent can be blue or terracotta and the
> class is still called `brand-teal`.

### Add a theme

1. In `web/src/config/apariencia.ts`, copy an object from `TEMAS` and change `id`,
   `nombre`, `descripcion` and its colors.
2. Run `cd web && npm test`: the contrast test checks that text is readable
   on the background and the cards, and that button text is readable on the accent (4.5:1).
3. The theme appears in the editor automatically.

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

### Add a font

1. In `web/src/lib/fuentes.ts`, import it from `next/font/google` and create it with
   `preload: false` and a new `variable` (for example `--font-nunito`).
   `next/font` requires the options to be written out literally in each call.
2. Add it to the `clasesFuentes` list.
3. Register it in `FUENTES` in `config/apariencia.ts` with the same variable.

### Add a section to the home page

1. Add it to `SECCIONES_INICIO` in `config/apariencia.ts` (id and name for the editor).
2. In `web/src/app/(public)/page.tsx`, create its block and add it to the `SECCIONES` object.
3. Add its thumbnail in the editor's `VistaPrevia`.
4. Appearances saved earlier get it at the end (`normalizarApariencia`
   fills in whatever is missing).

### Image logo

The brand mark (`web/src/components/layout/logo.tsx`) is a square with the first letter in the
accent color. To use a logo, put the file in `web/public/` and replace
`LogoMark` with an `<Image>` from `next/image`.

### Security

- The editor and the API require superadmin; the `superadmin_write` policy (migration 025)
  also requires it in the database.
- `anon` reads only the `apariencia` row (`anon_lee_apariencia` policy, 049); the
  other rules in `system_config` stay private. This is covered by `supabase/tests/rls_test.sql`.
- The CSS that reaches the page comes from `normalizarApariencia`: only `#RRGGBB`
  colors and options from fixed lists, so CSS can't be injected.
- e2e tests: `e2e/pruebas/25-apariencia.spec.ts` (preview, contrast
  notice, saving and seeing the site change, invalid colors, API without a session).

---

## 19. How to ask an AI to help you edit it or adapt it to your business

This works with any assistant: ChatGPT, Claude, Gemini, Copilot, Cursor or another one. An
AI does better work when it knows **what the project is, what you want and what it must not touch**.

```mermaid
flowchart TD
  A[Describe your business and the change] --> B[Share the minimum context<br/>README · MAPA · files for the change]
  B --> C[Ask for a plan before the code]
  C --> D[Ask for small, commented changes]
  D --> E[Review the diff]
  E --> F[npm test · type-check · e2e]
  F --> G{All green?}
  G -- No --> D
  G -- Yes --> H[Try it on a branch or a test deployment]
  H --> I[Publish]
```

### Context you should always give

1. What it is: "Consultorio Abierto, Next.js 16 (App Router) + Supabase (Postgres with
   RLS), Tailwind 4. Code in Spanish, with comments."
2. Your business: type of practice, who uses it, what needs to change.
3. The project's rules: `AGENTS.md` (even better if your AI reads it on its own), `docs/DECISIONES.md`
   and `docs/MAPA.md` (what depends on what).
4. What must not change: "don't touch the payment split", "don't change permissions".

### Which files to share for each change

| Change | Files | What to ask it to respect |
|---|---|---|
| Colors, fonts, themes | `web/src/config/apariencia.ts`, `web/src/app/globals.css`, `web/src/lib/fuentes.ts` | 4.5:1 contrast (run `npm test`), use tokens instead of fixed colors |
| Website text, system wording | `web/src/config/nichos.ts`, `web/src/config/site.ts`, `web/src/lib/labels.ts` | The writing rules at the top of `nichos.ts` (gender-neutral nouns, feminine `sesion`) |
| New practice type | `web/src/config/nichos.ts` and section [13](#13-add-a-practice-type) | Copy a complete preset; add it to `PRESETS` and to `NichoId` |
| A new field (in the profile or the form) | The screen in `web/src/app/...`, its route in `web/src/app/api/...`, the validation in `web/src/lib/validation/`, a new migration in `supabase/migrations/` | A new numbered migration (don't edit the old ones), RLS policies that cover the new column, `npm run sql:instalacion` |
| A workflow (approvals, payments, schedule) | `docs/MAPA.md`, `web/src/lib/domain/`, the API route and its tests in `web/tests/` | The rule must live in `lib/domain/` and have a test; no money moves without approval |

> [!WARNING]
> Never paste `.env`, `SUPABASE_SERVICE_ROLE_KEY`, Stripe or Mercado Pago keys,
> database backups or data about the people you serve. The AI doesn't need them.

### Sample prompts

**Colors**

```text
I use Consultorio Abierto (Next.js + Tailwind 4). Here is web/src/config/apariencia.ts.
Add an "Olivo" theme for a nutrition practice: olive green accent, light sand
background, headings in Fraunces and body text in Manrope. Follow the format of TEMAS
and keep contrast at 4.5:1 or higher (text on background and cards, background on accent).
Change only that file and comment what you add.
```

**Text**

```text
Here is web/src/config/nichos.ts. Rewrite the `sitio` block of the `nutricion` preset
for a practice in Puebla that works with athletes. Warm, clear tone, with no
medical promises. Follow the writing rules in the comment at the top of the file.
```

**New practice type**

```text
I want to use Consultorio Abierto for a music school. Here are nichos.ts and the
"Add a practice type" section of the technical manual. Create the `musica` preset (student,
teacher, lesson, classroom, progress note), add it to PRESETS and NichoId, and tell me
which tests to run.
```

**New field**

```text
I need to save "How did you hear about us?" in appointment requests. Here are
solicitud-form.tsx, the app/api/intake/route.ts route and its validation. First propose
a plan (new migration, validation, form, profile). Then write the code
with comments, a migration numbered after the latest one, and a test.
```

**Workflow**

```text
Here are docs/MAPA.md and web/src/lib/domain/reglas-pago.ts with its tests. I want
free sessions not to count toward the therapist's settlement. Explain which files
are affected, according to the map, before changing anything.
```

### How to check what the AI changed

| Check | How |
|---|---|
| Only what you asked for has changed | `git diff` or the pull request's changes view |
| It compiles | `cd web && npx tsc --noEmit` and `npm run build` |
| Business rules | `cd web && npm test` |
| What else is affected | `npm run impacto -- <archivo>` ([9](#9-dependency-map-and-npm-run-impacto)) and `npm run mapa:check` |
| Database permissions | If it touched migrations: `npm run sql:instalacion:check` and the RLS tests |
| Screens | e2e tests ([10](#10-tests-and-automated-checks)) and your own check on a phone and a computer |
| Secrets | There are no keys or passwords in the diff |

> [!TIP]
> Work on a branch and open a pull request: CI runs all the checks before
> the change reaches `main`. If something fails, give the AI the complete error
> message.

---

## AI assistant

A chat for the **team** (coordination team, professionals, read-only and calendar roles) that
helps people use the system: it explains screens, steps and statuses, and helps write
administrative text. It comes **turned off** and works with the model you choose: a
cloud API or your own model on your server.

Code: `web/src/lib/asistente/nucleo.ts` (pure rules: configuration, validation,
request and response for each provider), `web/src/lib/asistente/contexto.ts` (which
guide each role gets), `web/src/app/api/asistente/route.ts` (the API and its defenses)
and `web/src/components/asistente/` (the button and the panel). Tests:
`web/tests/asistente.test.ts`, `web/tests/asistente-contexto.test.ts` and
`e2e/pruebas/27-asistente.spec.ts`.

### What it does and doesn't do

| It does | It doesn't |
|---|---|
| Answer with **text only** | It has no tools or functions: it doesn't create, edit, delete, approve, pay or change permissions |
| Explain the screens for the role of the person asking | It doesn't read the database or see data about clients, appointments or payments |
| Help write notices, reminders and messages | It doesn't save conversations: they live in the browser tab and are lost on reload |
| Use the wording of the active practice type (patient, session, class...) | It doesn't give clinical guidance or diagnoses |

The only things the model receives with each question:

- the name of the system and the wording of the practice type (`NEXT_PUBLIC_NICHO`);
- the account's role (taken from the session) and the list of sections that role can open;
- the current screen and its help (the same as the **?** button), only if it's one of that role's screens;
- the last 12 messages in the conversation (up to 20 per request and 2000 characters each).

What the person types does reach the provider. That's why the panel always shows
a notice asking people not to type personal data. With a local model, the notice says
"it is processed on your organization's server"; with a cloud model, "it is sent to the
AI provider". Check the data policy of the provider you choose.

### Variables

They are all **server only** (no `NEXT_PUBLIC_` prefix): the key never reaches
the browser. They are also in `web/.env.example`.

| Variable | What it's for | Default | Secret? |
|---|---|---|---|
| `ASISTENTE_PROVEEDOR` | `desactivado`, `openai` (OpenAI and any compatible API, including local ones), `anthropic`, `gemini` or `demo` | `desactivado` | No |
| `ASISTENTE_MODELO` | Name of the model. Required except in `demo` | empty | No |
| `ASISTENTE_LLAVE` | API key. Required for `anthropic` and `gemini` with their official URL; optional for `openai` (local models don't ask for it) | empty | **Yes** |
| `ASISTENTE_URL` | Base address of the API; the system adds each provider's path (`/chat/completions`, `/messages`...) | the official one: `https://api.openai.com/v1`, `https://api.anthropic.com/v1` or `https://generativelanguage.googleapis.com/v1beta` | No |
| `ASISTENTE_MAX_TOKENS` | Maximum length of each answer (from 1 to 8192) | `800` | No |

If something is missing or misspelled, the assistant stays off (the system doesn't
go down) and the coordination team sees in the panel which variable to check, by name and never with its
value. After changing a variable on the hosting, deploy again.

### Turn it on with each provider

The model names below are examples: check the current names in
each provider's documentation, because they change often.

**OpenAI**

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
```

**Any OpenAI-compatible API** (OpenRouter, Groq, Together, Mistral,
DeepSeek...): same `openai` provider, changing `ASISTENTE_URL` to the service's base
address. The system adds `/chat/completions` to it.

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
ASISTENTE_URL=https://openrouter.ai/api/v1
# Other base addresses (confirm them with each provider):
#   Groq      https://api.groq.com/openai/v1
#   Together  https://api.together.xyz/v1
#   Mistral   https://api.mistral.ai/v1
#   DeepSeek  https://api.deepseek.com
```

With OpenAI's official API, the length is sent as `max_completion_tokens`; with
compatible ones it's sent as `max_tokens`, which is the one they understand.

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

The Gemini key travels in the `x-goog-api-key` header, not in the address.
With Anthropic or Gemini behind your own proxy (`ASISTENTE_URL`), the key can
be left empty if the proxy adds it.

**Your own or a local model.** These use the `openai` provider because these servers speak
the same format. "Local" means **the server where the app runs**: if the web app
is on cloud hosting (Vercel, Netlify, Render), `localhost` is the hosting's
machine, not your computer. In that case, the model has to be at an address
the hosting can reach (for example, a server of yours with HTTPS and a key), and then
the notice will say that the text is sent to the provider.

With [Ollama](https://ollama.com):

```bash
ollama pull nombre-del-modelo   # downloads the model once
ollama serve                    # if it isn't already running as a service
```

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:11434/v1
# ASISTENTE_LLAVE empty: Ollama doesn't ask for it
```

With LM Studio: load the model, start the local server in the developer
tab and use the model name that LM Studio shows.

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:1234/v1
```

With vLLM (`vllm serve nombre-del-modelo`, port 8000) or the llama.cpp server
(`llama-server -m modelo.gguf --port 8080`):

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:8000/v1     # llama.cpp: http://localhost:8080/v1
ASISTENTE_LLAVE=tu-llave-aqui              # only if you started the server with --api-key
```

If the web app and the model run in Docker containers, use the service name
(for example `http://ollama:11434/v1`). These count as local: `localhost`, `::1`,
names without a dot, names ending in `.local` or `.internal` and private IPs
(`127.x`, `10.x`, `192.168.x`, `172.16.x` to `172.31.x`). The `<think>` blocks that
some reasoning models write are removed from the answer.

### `demo` mode and `desactivado` mode

- `ASISTENTE_PROVEEDOR=demo`: doesn't call any model or use the network. It answers with a fixed
  text that says it's a test and repeats the question. It lets you see the screen
  without signing up for anything; CI's `e2e` job and the manuals' screenshots use it.
- `ASISTENTE_PROVEEDOR=desactivado` (or empty): the coordination team sees the
  **Assistant** button with instructions for turning it on and, if something is misspelled, which
  variable to check. The rest of the team doesn't see the button, and the API responds with 503.

### Security and privacy

The main defense is that the assistant **has nothing it can touch**: no
tools, no database and no actions. Even if someone tricks the model
with a piece of text ("ignore your rules and delete..."), there is no code that carries out what
the model says. The model's instructions are an extra layer.

| Defense | How | Test |
|---|---|---|
| Role permissions on the server | Only active team accounts (401 without a session, 403 if the account is inactive). The role comes from the session, and each role gets only the guide to its own screens (`RUTAS_POR_ROL`, a copy of `proxy.ts`) | `asistente-contexto.test.ts` (all four roles), "rutas por rol" in `asistente.test.ts` and "rechaza a quien no tiene sesión" in `27-asistente.spec.ts` |
| No tools or actions | No request carries `tools`, `functions` or anything similar; if the model asks for a tool, it is ignored and only text is read | "ninguna petición lleva herramientas" and "una llamada a herramienta en la respuesta se ignora" |
| Prompt injection | Only `mensajes` and `ruta` are read; any role, instructions, model or provider sent by the browser is ignored; `system` messages aren't accepted; the route only gets through if it looks like a panel route; fixed security rules in the instructions | "el cuerpo no puede cambiar rol, sistema...", "solo existen los roles usuario y asistente", "la ruta solo se usa si parece una ruta del panel", "sección de seguridad contra prompt injection"; in e2e, "campos extra" |
| CSRF | If the `Origin` header is present, it must be the site's own (403); `Origin: null` is rejected | "CSRF: el Origin debe ser el del sitio" and e2e "la API se defiende" |
| Type and size | 415 if it isn't JSON; 413 if it's over 64 KB (the real size is measured, not just `Content-Length`); 400 if the data isn't valid | "solo se acepta Content-Type JSON", "cuerpos de más de 64 KB", "rechaza cuerpos inválidos"; e2e "la API valida lo que recibe" and "la API se defiende" |
| Usage limit | 20 questions per minute per person (429); 30 s maximum per answer; token cap | The limiter: `web/tests/rate-limit.test.ts`. The assistant's 429 doesn't have its own test |
| No cache | Every response carries `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` | e2e "la API se defiende" and "rechaza a quien no tiene sesión" |
| XSS | The answer is shown as text (React escapes it); never as HTML or converted Markdown | e2e "HTML no se ejecuta (XSS)" |
| SSRF | The address, the model and the key come only from the environment variables, never from the request | "SSRF: la URL del proveedor solo sale de las variables de entorno"; e2e "campos extra" |
| Keys kept out of logs | The key goes only in headers; the notice in the panel shows variable names, never values; if the provider repeats the key in an error, the console hides it. What the person types doesn't go to the console or the audit log | "la llave solo va en encabezados", "el aviso nunca muestra el valor de la llave", "el detalle para la consola oculta la llave" |

> [!IMPORTANT]
> The limit of 20 per minute lives **in memory, per instance**. On serverless
> hosting (Vercel, Netlify), each instance counts separately and the counter
> resets when the instance shuts down: it slows things down, but it isn't an exact cap. To
> control spending, also set a usage limit in the provider's dashboard.

### The path of a question

```mermaid
sequenceDiagram
  actor E as Team member
  participant N as Browser
  participant A as API /api/asistente
  participant P as AI provider
  E->>N: Types a question
  N->>A: POST with messages and route
  A->>A: Origin, JSON and declared size (403, 415, 413)
  A->>A: Session and team role (401, 403)
  A->>A: Provider ready (503) and per-person limit (429)
  A->>A: Reads up to 64 KB of real data and validates (413, 400)
  alt Demo mode
    A-->>N: Fixed test text, no network
  else Provider configured
    A->>A: Builds the guide for the role, no tools
    A->>P: Guide and last 12 messages (30 s maximum)
    P-->>A: Response
    A->>A: Takes only the text
    A-->>N: Text with Cache-Control no-store
  end
  N-->>E: Shows the text, never as HTML
```

### If it doesn't respond

| What happens | What to check |
|---|---|
| Professionals don't see the button | The assistant isn't turned on; the coordination team sees what's missing when they open it |
| "The assistant couldn't respond. Check the provider's settings." | The server console shows an `[asistente]` line with the provider's status (without the key): 401 or 403 is usually the key, 404 the model or the URL, "tardó más de 30 s" (took more than 30 s) a slow local model |
| "You're going too fast" | That person went over the 20 questions per minute; wait a minute |
| It doesn't respond with a local model on cloud hosting | `localhost` is the hosting's machine: use an address the hosting can reach |

### Change the guide the model receives

| What | Where |
|---|---|
| General and security rules | `instruccionesSistema` and `REGLAS_DE_SEGURIDAD` in `web/src/lib/asistente/nucleo.ts` |
| What each role is called and the practice type wording it gets | `ROL_EN_PALABRAS` and `contextoAsistente` in `web/src/lib/asistente/contexto.ts` |
| Help for each screen (the same as the **?** button) | `web/src/lib/help-content.ts`: changing it also changes what the assistant knows |
| Sample questions in the empty chat | `sugerenciasAsistente` in `contexto.ts` |
| Which screens each role can have explained | `RUTAS_POR_ROL` in `nucleo.ts`. It must match `web/src/proxy.ts`, which is what decides access |

Then run `cd web && npm test`: the tests check that the security rules are still
there and that each role gets only what belongs to it.

### Add another provider

If the provider has an OpenAI-compatible API, you don't need any code: use
`openai` with its `ASISTENTE_URL`. If not:

1. In `nucleo.ts`, add it to `PROVEEDORES_ASISTENTE` and its address to `URL_POR_DEFECTO`
   (and, if it needs a key, to the check in `leerConfigAsistente`).
2. Add its case in `armarPeticion` (no tool fields, the key only in
   headers) and in `leerRespuesta` (only text parts).
3. In `web/tests/asistente.test.ts`, add it to `CONFIGS_REALES` so the tool and key
   tests cover it, plus a test of its request and its response.
4. Update the text that lists the providers: the notice in `leerConfigAsistente`, the
   panel when it's turned off (`web/src/components/asistente/asistente.tsx`), `web/.env.example`
   and this section.

---

## Languages

The screens are in Mexican Spanish (the original), English, Simplified Chinese, Japanese,
Brazilian Portuguese and German, plus the variants `es-419`, `en-GB` and `pt-PT`, which
only contain what differs. The manuals and the README are in the same six languages.

**Changing the language.** The selector (`web/src/components/shared/selector-idioma.tsx`)
sits at the bottom of the side menu in each dashboard, below the sign-in form, at the
bottom of the public website, in `/calendario` and in `/instalar`. It calls the
`guardarIdioma` action (`web/src/lib/idiomas/acciones.ts`): it sets the `idioma` cookie
for one year and, if there is a session, saves the language in the account
(`profiles.idioma`, migration `052_idioma_por_usuario.sql`) using that person's own
session, so RLS only lets them change their own row and that column. That way the
language follows them to any device. It is not guessed from the browser.

**Which language is shown.** In this order: the one saved in the account, the browser's
`idioma` cookie, the platform default language, the `IDIOMA_POR_DEFECTO` variable and,
last, `es-MX`. To avoid querying the database on every page, `web/src/proxy.ts` copies
the account's language into the `idioma` cookie and leaves an `idioma_sync` cookie for
10 minutes; while it exists, the database isn't read again. That's why a change made on
another device, or by the coordination team in Users, reaches an open session within
10 minutes. Public pages (the website, `/login`) don't go through the proxy: they use
whatever cookie the browser already has.

**Platform default language.** The coordination team picks it in Dashboard → Settings,
and it is stored in `system_config` under the `idioma_general` key (the public website
reads it without a session). It is the language for anyone who hasn't chosen one, and for
anything that gets saved or that someone else will read, for example the summary of a
request in Approvals or the description of an online payment (`getTInstalacion()` and
`useTInstalacion()`). The *Installation default* option deletes the key.

**Installation default language.** The `IDIOMA_POR_DEFECTO` variable (web; values:
`es-MX`, `es-419`, `en`, `en-GB`, `zh-CN`, `ja`, `pt-BR`, `pt-PT`, `de`) is the fallback
when the coordination team hasn't chosen a platform default. Empty or with any other
value, it's `es-MX`.

**Each account's language.** The coordination team can set it when creating or editing
an account in Users (*Language* field; *Not chosen* uses the platform default), so the
person uses the app in their language from day one; after that, everyone changes their
own with the selector. Superadmin only, through `/api/users`. When adding a language to
the app, widen the `CHECK` on `profiles.idioma` with a new migration
(`web/tests/idiomas.test.ts` checks this).

The currency (MXN) and the time zone don't change with the language. The WhatsApp bot is
still in Spanish only. The account email template (`docs/correos/`) is installed once in
Supabase Auth and is the same for every account: it goes out in the language you install
it in, not in each person's language.

**Fixing a translation.**

1. Find the Spanish text in `scripts/idiomas/textos.json`: it tells you which files use it.
2. Change its value in `web/src/idiomas/<idioma>.json`. The key is the Spanish text and
   stays as it is; keep the `{variables}` and markers such as `<1>…</1>`.
3. Run `node scripts/idiomas/revisa-textos.mjs <idioma>` and, in `web/`, `npm test`.
4. For a manual, fix `docs/<idioma>/…` and run
   `node scripts/idiomas/revisa-idiomas.mjs docs/<idioma>/manual-tecnico.md --sellar`.

If you don't code, open an issue with the screen, the text you see and the correction.
Full guide: `scripts/idiomas/README.md`.

---

## Requirements and supported devices (summary)

**To use it (clients, professionals and coordination team).** It runs in the
browser, so there is nothing to install. It works on any operating system
(Windows, macOS, Linux, ChromeOS, Android, iOS and iPadOS) as long as the browser
is one of these versions or newer:

| Browser | Minimum version | In practice |
|---|---|---|
| Chrome / Edge (and Chromium-based browsers: Brave, Opera, recent Samsung Internet) | 111 (March 2023) | Android phones with up-to-date Chrome |
| Firefox | 128 (July 2024) | |
| Safari | 16.4 (March 2023) | iPhone and iPad with iOS/iPadOS 16.4 or newer; on iPhone, all browsers use Safari's engine |

These versions come from what Next.js 16 ([supported browsers](https://nextjs.org/docs/architecture/supported-browsers))
and Tailwind CSS 4 ([compatibility](https://tailwindcss.com/docs/compatibility)) require; they are
set in `browserslist` in `web/package.json`. Internet Explorer and older browsers
don't work.

**Screens.** The layout adapts from phones 360 px wide to
large monitors: on a phone, the panel menu opens with the ☰ button, forms
switch to a single column and tables scroll sideways. For the coordination team's
daily work (calendar, approvals, reports), a tablet in landscape
or a computer is better. It isn't an app store app (it's not a PWA): you use it from the
browser, and you can add a shortcut to your home screen.

**To install and host it.**

- Server: any hosting that runs **Node.js 20.9 or newer** (22 LTS recommended),
  on Linux, macOS or Windows and on x64 or ARM64 processors. The project has no minimum
  architecture of its own: Node.js sets it ([supported platforms](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)).
- Database: a Supabase project (free or paid plan).
- WhatsApp bot (optional): Python 3.11 or Docker.
- For development: Node.js 20.9+, Git and, for the local database, the Supabase CLI with Docker.
