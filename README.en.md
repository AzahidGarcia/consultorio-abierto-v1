<!-- fuente: README.md 6e6411b19319 -->
# Consultorio Abierto

[Español](README.md) · **English** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Português](README.pt-BR.md) · [Deutsch](README.de.md)

> The app and the manuals are now in English; only the screenshots are still in Spanish. Pick your language in the selector at the bottom of the side menu or of the page. When you're signed in, it's saved in your account; the coordination team picks the platform default language in Settings and can set each account's language in Users. If something reads oddly, open an issue with your correction.

![A consulting room with two armchairs, next to the coordination team's weekly calendar with sample data](docs/img/portada.png)

**The complete system for practices that work by appointment.** Consultorio Abierto
("open practice") includes a public website with an appointment request form, a
shared schedule, client records, payments split between the organization and each
professional, approvals, documents and an optional WhatsApp bot. You can install it
without coding and adapt it to your type of practice. Online payment is optional.

> **In 30 seconds.** What it is: scheduling, records, payments and approvals for practices that
> work by appointment, with an optional internal AI assistant. Who it's for: organizations and
> independent professionals (psychology, nutrition, tutoring, coaching...). How to install it:
> create a free Supabase project, paste one SQL file and publish `web/` on your hosting
> ([Install](#install)). Are you a developer or an AI agent? Start with [AGENTS.md](AGENTS.md)
> (or [llms.txt](llms.txt)).

| Coordination team: this week's calendar | Professional: a client's profile |
|---|---|
| ![Coordination calendar](docs/img/escritorio/admin-calendario.png) | ![Client profile](docs/img/escritorio/terapeuta-ficha.png) |

> An open source project by [Strivark](https://strivark.com), made by
> [Azahid García](https://github.com/AzahidGarcia) (MIT license). The screenshots are real and use
> sample data with made-up names, in community psychology mode.

**Contents:** [Who it's for](#who-its-for) · [What's included](#whats-included) ·
[Gallery](#gallery) · [Appearance](#make-it-look-like-yours) · [AI assistant](#ai-assistant-optional) ·
[With help from an AI](#adapt-it-with-help-from-an-ai) ·
[How it works](#how-it-works-in-one-minute) ·
[Practice types](#practice-types) · [Install without coding](#no-coding-business-owners-and-organizations) ·
[For developers](#for-developers) · [Requirements](#requirements-and-supported-devices) ·
[Manuals](#manuals) · [License](#license)

---

## Who it's for

| If you are… | Use it for… |
|---|---|
| An organization or nonprofit with several therapists | A shared schedule, per-person fees (including reduced or free ones) and the split of each payment. |
| A private psychology, nutrition or physical therapy practice | Records, appointments, payments and reminders in one place. |
| A tutoring or coaching school | Classes or sessions with teachers, classrooms and billing per student. |
| A developer or agency | A tested base with role-based permissions, ready for you to add what's missing. |

**What sets it apart:** per-person fees, and an automatic split of each payment
between the organization and the person who provides the service. Anything that changes
the schedule or the money is **requested** by a professional and **approved** by the
coordination team.

---

## What's included

| For the public | For professionals | For the coordination team |
|---|---|---|
| Website with your team, events and how to book | Dashboard with today's pending tasks | Dashboard for the week |
| Appointment request form | My schedule and attendance confirmation | Calendar with room and professional conflicts |
| Online payment link (optional) | Client profiles with clinical notes | Clients, professionals and spaces |
| WhatsApp bot (optional) | Change requests to the coordination team | Approvals and new intakes |
| Privacy notice with your details | My payments and statistics | Payments, weekly settlement, reports and CSV export |
| | Documents and PDF signing | Reminders, parameters and system accounts |
| | | Appearance editor: colors, fonts and home page sections |
| | AI assistant in the panel (optional) | AI assistant in the panel (optional) |

It also has two-step verification, four account types with different permissions, guided
installation at `/instalar`, and end-to-end tests in Chromium, Firefox and Safari, on
phone, tablet and desktop ([tests](e2e/README.md)). It works on any operating system
with an up-to-date browser ([requirements](#requirements-and-supported-devices)).

---

## Gallery

**Coordination team**

| Dashboard | Approvals | Payments |
|---|---|---|
| ![Coordination dashboard](docs/img/escritorio/admin-dashboard.png) | ![Approvals](docs/img/escritorio/admin-aprobaciones.png) | ![Payments](docs/img/escritorio/admin-pagos.png) |

**Professionals**

| Dashboard | Confirm today | My requests |
|---|---|---|
| ![Therapist dashboard](docs/img/escritorio/terapeuta-dashboard.png) | ![Confirming attendance](docs/img/escritorio/terapeuta-confirmar.png) | ![My requests](docs/img/escritorio/terapeuta-mis-solicitudes.png) |

**Public website and phone**

| Home | Appointment request | Schedule on a phone | Profile on a phone |
|---|---|---|---|
| <img src="docs/img/celular/publico-inicio.png" width="180" alt="Public website on a phone"> | <img src="docs/img/celular/publico-solicitud.png" width="180" alt="Appointment request on a phone"> | <img src="docs/img/celular/terapeuta-mi-agenda.png" width="180" alt="Schedule on a phone"> | <img src="docs/img/celular/terapeuta-ficha.png" width="180" alt="Client profile on a phone"> |

The [user manual](docs/en/manual-usuario.md) explains every screen step by step.

---

## Make it look like yours

The system doesn't come with anyone else's branding. Pick a theme and adjust it to
your brand in **Panel → Appearance** (*Panel → Apariencia*), without coding. You see
the result before you save, and the site updates within a few seconds.

| Sage (*Salvia*, default) | Mist (*Bruma*) | Clay (*Arcilla*) | Night (*Noche*) |
|---|---|---|---|
| ![Sage theme](docs/img/escritorio/publico-inicio.png) | ![Mist theme](docs/img/escritorio/tema-bruma.png) | ![Clay theme](docs/img/escritorio/tema-arcilla.png) | ![Night theme](docs/img/escritorio/tema-noche.png) |

![Appearance editor with preview](docs/img/escritorio/apariencia-1-tema.png)

| How | What you can change | Where |
|---|---|---|
| Without coding | Theme, 6 colors, heading and body fonts, uppercase text, corners, order and visibility of the home page sections | Panel → Appearance ([manual](docs/en/manual-usuario.md#714-appearance-colors-fonts-and-home-page-sections)) |
| With code | New themes, new fonts, new home page sections, design tokens | `web/src/config/apariencia.ts`, `web/src/app/globals.css`, `web/src/lib/fuentes.ts` ([technical manual](docs/en/manual-tecnico.md#18-appearance-themes-and-design-tokens)) |

The editor warns you when a color is hard to read (contrast below 4.5:1) and
rejects colors that are not written correctly. Only the coordination team
(superadmin) can save changes.

---

## AI assistant (optional)

A chat in the panel that explains how to use the system and helps write notices and
reminders. It only answers with text: it doesn't read the database, it doesn't make
changes, and each role only gets the guide to its own screens. It works with OpenAI and
compatible APIs, Anthropic, Gemini or your own model on your server (Ollama, LM Studio,
vLLM). It comes turned off, and you enable it with the `ASISTENTE_*` variables. Steps
and safeguards are in the [technical manual](docs/en/manual-tecnico.md#ai-assistant).

![Assistant open in the coordination panel, in test mode](docs/img/escritorio/asistente.png)

---

## Adapt it with help from an AI

Any AI assistant (ChatGPT, Claude, Gemini, Copilot or another) can help you change
text, colors, the practice type, fields or workflows. It works better if you give it
context: what your business does, what you want to change and the files listed here.

| I want to change… | Files to share with the AI |
|---|---|
| Colors and fonts | `web/src/config/apariencia.ts`, `web/src/app/globals.css` |
| Website text or the practice type | `web/src/config/nichos.ts`, `web/src/config/site.ts` |
| A field in the form or the client profile | The screen (`web/src/app/...`), its API route and the migration for the table |
| A workflow (approvals, payments) | `docs/MAPA.md`, `web/src/lib/domain/` and the tests for that part |

Before you publish what the AI changed, review the diff, run `npm test` and the e2e
tests, and try it on a branch. The full guide, with sample prompts to copy, is in the
[user manual](docs/en/manual-usuario.md#how-to-ask-an-ai-to-help-you-edit-it-or-adapt-it-to-your-business)
(without coding) and the [technical manual](docs/en/manual-tecnico.md#19-how-to-ask-an-ai-to-help-you-edit-it-or-adapt-it-to-your-business) (with code).

---

## How it works in one minute

```mermaid
flowchart LR
  A[Person fills in the request] --> B[Coordination team approves it and assigns a professional]
  B --> C[Sessions are created in the calendar]
  C --> D[Professional confirms attendance and writes notes]
  D --> E{"How do they pay?"}
  E -- "Cash or bank transfer" --> F[Payment recorded with its split]
  E -- "Online payment link" --> G[Stripe or Mercado Pago sends a notification and it is recorded automatically]
  G --> F
  F --> H[Weekly settlement and reports]
```

---

## Manuals

| Manual | Who it's for | What's in it |
|---|---|---|
| [User manual](docs/en/manual-usuario.md) | Public, professionals and coordination team | Every screen with screenshots, flowcharts, roles and permissions, complete walkthroughs, examples by practice type, troubleshooting, FAQ and glossary. |
| [Technical manual](docs/en/manual-tecnico.md) | Whoever installs or maintains it | Architecture diagrams, installation with screenshots, variables, email, two-step verification, backups, online payment, bot, AI assistant and technical glossary. |
| [Operations](docs/en/OPERACION.md) | Whoever maintains it | Backups, monitoring and recovery. |
| [Default decisions](docs/en/DECISIONES.md) | Whoever adapts it | Why it comes configured this way. |

---

## Install

| Path | Who it's for | What you need |
|---|---|---|
| [No coding](#no-coding-business-owners-and-organizations) | Organizations and professionals: everything in the browser, with buttons | GitHub, Supabase and hosting accounts |
| [For developers](#for-developers) | People who use a terminal and Git | Node.js 20.9+, Supabase CLI and Docker |

## Practice types

| `NEXT_PUBLIC_NICHO` | Person served / professional / appointment / place |
|---|---|
| `generico` (default) | client / professional / session / room |
| `psicologia` | patient / therapist / session / office |
| `psicologia-comunitaria` | service user (*usuarix*) / therapist (*terapeutx*) / session / space (gender-inclusive language, donations) |
| `nutricion` | patient / specialist / consultation / office |
| `fisioterapia` | patient / physical therapist / session / room |
| `tutorias` | student / teacher / class / classroom |
| `coaching` | client / coach / session / room |

The practice type changes the words across the whole system (menus, forms, help, public
website and bot messages) and suggests values such as the length of appointments. How to
add a new one: [technical manual](docs/en/manual-tecnico.md#13-add-a-practice-type).

---

## No coding (business owners and organizations)

You need a GitHub account, a Supabase account and a hosting account (Vercel, Netlify
or Render). All of them have a free plan to get started. Read the
[hosting](#where-to-publish-it-hosting) note before you start charging.

1. **Make your copy of the project.** On GitHub, click **Fork**. The deploy buttons
   below work when this repository is public. If you'd rather deploy from your copy,
   replace `AzahidGarcia` in the button links with your username.
2. **Create a Supabase project** (free) at [supabase.com](https://supabase.com).
   Keep the database password somewhere safe.
3. **Create the database.** Open [`supabase/instalacion-completa.sql`](supabase/instalacion-completa.sql),
   copy all of it, paste it into Supabase > **SQL Editor** and click **Run**, only once.
   It should finish without errors.
4. **Adjust Supabase** (two minutes). In *Authentication > Sign In / Providers*, turn
   off **Allow new users to sign up** (the coordination team creates the accounts). In
   *URL Configuration*, enter your site's address. Details in the
   [technical manual, 4.1](docs/en/manual-tecnico.md#41-supabase).
5. **Copy your Supabase keys** from *Project Settings > API*: the project URL, the
   `anon` key and the `service_role` key (this one is secret).
6. **Publish the site** with a button and fill in the variables it asks for
   (what each one means: [variables](docs/en/manual-tecnico.md#5-environment-variables)):

   [![Deploy to Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1&root-directory=web&project-name=consultorio&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,NEXT_PUBLIC_SITE_URL,CLAVE_INSTALACION,NEXT_PUBLIC_NICHO,NEXT_PUBLIC_NOMBRE_ORGANIZACION&envDefaults=%7B%22NEXT_PUBLIC_NICHO%22%3A%22generico%22%7D&envDescription=Llaves%20de%20tu%20proyecto%20de%20Supabase%2C%20la%20direcci%C3%B3n%20del%20sitio%2C%20una%20clave%20para%20%2Finstalar%2C%20el%20tipo%20de%20pr%C3%A1ctica%20y%20el%20nombre.&envLink=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1%2Fblob%2Fmain%2Fdocs%2Fmanual-tecnico.md%235-variables-de-entorno) [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/AzahidGarcia/consultorio-abierto-v1)

   On Netlify: *Add new site > Import an existing project*, choose your copy and enter
   `web` in *Base directory*. Make up an **installation key** (`CLAVE_INSTALACION`),
   for example four random words.
7. **Open `/instalar`** on your site (for example `https://tu-sitio.vercel.app/instalar`).
   You'll see a list with ✓, ✗ and warnings: variables, database, coordination account,
   practice type, online payment, email, minors and privacy notice. Fix anything
   marked ✗.
8. **Create the coordination account** on the same page: the installation key, your
   name, a username, your email and a password of 12 characters or more. Then delete
   `CLAVE_INSTALACION` from your hosting.

   | 7. The `/instalar` check | 8. First account |
   |---|---|
   | ![Installation check](docs/img/instalacion/instalar-1-revision.png) | ![Creating the coordination account](docs/img/instalacion/instalar-2-formulario.png) |
9. **Set up your practice** in the panel: *Settings > Parameters* (*Configuración >
   Parámetros*: session length, split percentage, business hours), rooms, professionals
   and team accounts.
10. **Set up email** so that "I forgot my password" (*Olvidé mi contraseña*) works
    ([technical manual, section 6](docs/en/manual-tecnico.md#6-email-password-reset)).
11. **(Optional) Turn on online payment**: [Online payment](#online-payment-optional).

Before you open to the public, fill in the details for the privacy notice
(`NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`)
and **ask a lawyer to review it**: `/aviso-de-privacidad` is a template, and the system
stores sensitive (health) data.

### Where to publish it (hosting)

You decide where to publish it. The project runs on any Node.js hosting. This is what
the free plans say today (checked on December 18, 2026):

| Hosting | What its page says | Source |
|---|---|---|
| Vercel Hobby (free) | Its terms say the Hobby plan is only for personal or non-commercial use. If your practice charges, use Vercel Pro or another host. | [Vercel terms, section 4](https://vercel.com/terms) |
| Render Free | It goes to sleep after 15 minutes without visits and takes about a minute to wake up; 750 free hours a month. Render says: "Do not use them for production applications". | [render.com/docs/free](https://render.com/docs/free) |
| Netlify Free | 300 credits a month with a hard limit and no automatic top-up; Netlify describes it as ideal for small experiments. Its pricing page doesn't mention commercial use. | [Pricing](https://netlify.com/pricing) and [credit-based plans](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) |

Supabase Free has limits too (for example, it pauses the project after a week without
activity and doesn't make backups): see the [technical manual, section 2](docs/en/manual-tecnico.md#2-free-stack-and-its-limits).

### Online payment (optional)

It comes **turned off**: payments are recorded by hand (cash or bank transfer) as usual.
To turn it on:

1. Open an account with the provider you prefer (Stripe or Mercado Pago). Each provider
   sets its own fees and conditions.
2. On your hosting, set `PAGOS_EN_LINEA=stripe` (or `mercadopago`), its keys and
   `NEXT_PUBLIC_SITE_URL`, and deploy again.
3. In the provider's dashboard, register the notification URL (webhook):
   `https://tu-sitio/api/pagos-en-linea/aviso`.
4. Check `/instalar`: "Online payment" (*Pago en línea*) should show ✓.

From then on, each client's profile shows **Create payment link** (*Crear liga de pago*).
You send the link by WhatsApp or email. When the provider confirms the payment, it is
recorded with the same split as a bank transfer. Step by step, with test mode:
[technical manual, Online payment](docs/en/manual-tecnico.md#14-online-payment-optional).

---

## Requirements and supported devices

**To use it (clients, professionals and coordination team).** It runs in the browser,
so there is nothing to install. It works on any operating system (Windows, macOS, Linux,
ChromeOS, Android, iOS and iPadOS) as long as the browser is one of these versions or
newer:

| Browser | Minimum version | In practice |
|---|---|---|
| Chrome / Edge (and Chromium-based browsers: Brave, Opera, recent Samsung Internet) | 111 (March 2023) | Android phones with up-to-date Chrome |
| Firefox | 128 (July 2024) | |
| Safari | 16.4 (March 2023) | iPhone and iPad with iOS/iPadOS 16.4 or newer; on iPhone, all browsers use Safari's engine |

These versions come from what Next.js 16 ([supported browsers](https://nextjs.org/docs/architecture/supported-browsers))
and Tailwind CSS 4 ([compatibility](https://tailwindcss.com/docs/compatibility)) require.
They are set in `browserslist` in `web/package.json`. Internet Explorer and older
browsers don't work.

**Screens.** The layout adapts from phones 360 px wide to large monitors. On a phone,
the panel menu opens with the ☰ button, forms switch to one column and tables scroll
sideways. For the coordination team's daily work (calendar, approvals, reports), a tablet
in landscape or a computer is best. This is not an app store app (and not a PWA): you use
it in the browser, and you can add a shortcut to your home screen.

**To install and host it.**

- Server: any hosting that runs **Node.js 20.9 or newer** (22 LTS recommended), on
  Linux, macOS or Windows, with x64 or ARM64 processors. The project sets no minimum
  architecture of its own; Node.js does ([supported platforms](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)).
- Database: one Supabase project (free or paid plan).
- WhatsApp bot (optional): Python 3.11 or Docker.
- For development: Node.js 20.9+, Git, and the Supabase CLI with Docker for the local database.

---

## For developers

### What's in the repo

| Folder | What it is |
|---|---|
| `web/` | Next.js 16 (App Router): public website, admin panel (`/admin/*`), therapist portal (`/terapeuta/*`), calendar role (`/calendario`) and the API (`/api/*`). |
| `bot/` | WhatsApp bot in Python 3.11 + FastAPI (through Evolution API): confirmations, a reminder about 48 h before each session and a payment notice on Mondays. Optional. |
| `supabase/migrations/` | Postgres schema, RLS, functions and Storage buckets (001 → 051). |
| `supabase/seed.sql` | Fictional sample data for local development. |
| `supabase/instalacion-completa.sql` | All the migrations in one file (generated with `npm run sql:instalacion`), to install without the CLI. |
| `render.yaml`, `web/netlify.toml` | Deployment on Render or Netlify. |
| `scripts/tests/` | Smoke tests, role permissions, money rules, availability and integrity (they run against a test environment). |

### Main features

- **Roles:** superadmin (coordination team), admin (therapist with extended permissions that go through Approvals, *Aprobaciones*), read-only (reports only) and calendar (events only).
- **Schedule:** single sessions and weekly series, detection of room and therapist conflicts, virtual rooms with unlimited capacity, configurable hours.
- **Payments:** organization/therapist split, configurable by session amount and method (bank transfer/cash), weekly settlement, cash balance that can be carried over or settled.
- **Approvals:** the coordination team authorizes what a therapist requests (new session, series, payment, new client, fee change, reassignment).
- **Documents:** uploads to private buckets with short-lived signed URLs, and PDF signing in the browser.
- **Two-step verification**, optional, with an authenticator app (TOTP, free on Supabase), also enforced by the database.
- **Practice type and brand without code:** `NEXT_PUBLIC_NICHO` changes the words across the whole system, and the `NEXT_PUBLIC_*` variables change the brand (`web/src/config/nichos.ts` and `site.ts`).
- **Optional online payment:** Stripe or Mercado Pago payment links (`web/src/lib/pagos-en-linea/`), recorded with the central payment rule.
- **Guided installation:** `/instalar` checks the configuration and creates the first coordination account.
- **Optional AI assistant:** a panel chat that only answers with text, with the guide to each role's screens and no tools or database access (`web/src/lib/asistente/`). The provider is set with the `ASISTENTE_*` variables.

### Run it locally

Requirements: Node.js ≥ 20.9, [Supabase CLI](https://supabase.com/docs/guides/cli) and Docker.

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) Local database: applies the migrations and the sample seed
supabase init        # first time only, if supabase/config.toml doesn't exist
supabase start
supabase db reset    # runs supabase/migrations/* and then supabase/seed.sql

# 2) Web
cd web
cp .env.example .env.local   # paste the URL and keys printed by `supabase start`
npm install
npm run dev                  # http://localhost:3000
```

The sample data is for a community psychology organization. For local use, set
`NEXT_PUBLIC_NICHO=psicologia-comunitaria` in `web/.env.local` so the wording matches.

Sample users (you sign in with a **username**; they all use the password
`cambia-esta-clave-123`, **for local development only**, and the system asks you to change it when you sign in):
`admin` (superadmin), `terapeuta1` … `terapeuta4`, `lectura` and `calendario` (see `supabase/seed.sql`).

In Supabase Auth, add `http://localhost:3000/**` to the *Redirect URLs* (for password
recovery) and turn on *Secure password change*. In production, the recovery email needs
your own SMTP server: see the
[technical manual](docs/en/manual-tecnico.md#6-email-password-reset).

### WhatsApp bot (optional)

```bash
cd bot
cp .env.example .env      # WEBHOOK_SECRET and DEMO_TOKEN are required (≥ 16 characters)
pip install -r requirements.txt
uvicorn main:app --port 8080
```

`DEMO_MODE=true` enables `POST /demo/simulate`, which the panel's simulator uses. Keep it set to `false` in production.

### Tests

```bash
cd web && npm test                                  # pure rules: payments, hours, CSV
psql "$DB_URL" -f supabase/tests/rls_test.sql      # permissions (RLS) on the local database
```

End-to-end tests (they need the app and a test Supabase project):

```bash
cd scripts/tests
cp .env.example .env      # point it to a TEST environment, never to production
npm install && node run-all.js
```

### Deployment

- **Web:** any Node.js hosting with `web/` as the root directory (Vercel, Netlify, Render, a VPS).
  Set the variables from `web/.env.example`. `SUPABASE_SERVICE_ROLE_KEY` lives only on the server.
- **Database:** one Supabase project for testing and a **separate** one for production.
  Apply the migrations with `supabase db push` (or paste `supabase/instalacion-completa.sql` into a
  new project). Don't run `seed.sql` in production. If you add a migration, run
  `npm run sql:instalacion` and commit the generated file (CI checks it).
- **Bot:** any container host (there is a `bot/Dockerfile`).

### Business rules and traceability

Each business rule lives in **a single place** and everything else calls it (like the central commands of a WMS, a warehouse management system):
- `web/src/lib/domain/pagos.ts`: recording a payment (split, settlement week).
- `web/src/lib/domain/reglas-pago.ts`: organization/therapist split formula (the screen uses it too).
- `web/src/lib/domain/tiempo.ts`: days and weeks in the business's time zone.
- `web/src/lib/conflict-checker.ts`, `web/src/lib/availability.ts`, `web/src/lib/auth.ts`: schedule conflicts, availability and permissions.
- SQL functions in `supabase/migrations/` (the last definition is the one in effect).

Before you change one of those functions:

```bash
npm run impacto -- <nombreDeLaFuncion>   # full chain of what calls it and which screens/APIs to test again
npm run mapa                              # regenerates docs/MAPA.md (also lists SQL functions, triggers, policies and .rpc())
```

[docs/MAPA.md](docs/MAPA.md) is generated automatically, and CI fails if it is out of date. That way, every change to a rule leaves a record of what it affects in the same commit.

### Operations

Backups, monitoring, recovery and data retention: [docs/OPERACION.md](docs/en/OPERACION.md).
There is an encrypted daily backup with GitHub Actions, which comes turned off (`.github/workflows/respaldo.yml`).
Before you open the system to the public, fill in the details for the privacy notice (`NEXT_PUBLIC_RAZON_SOCIAL`,
`NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`) and **ask a lawyer to review it**:
the `/aviso-de-privacidad` page is a template.

### Security

Authorization lives in two layers: role and ownership checks in every `/api` route, and RLS
policies in Postgres (queries made within a session carry the user's JWT).
The `045_oss_security_hardening.sql` migration documents the hardening that was applied.
To report a vulnerability, see [SECURITY.md](SECURITY.md).

### License

[MIT](LICENSE)

### Support the project

If you find it useful, you can support it with the **Sponsor** button in this repository
([GitHub Sponsors](https://github.com/sponsors/AzahidGarcia)). For custom
implementations or support, visit [strivark.com](https://strivark.com).
