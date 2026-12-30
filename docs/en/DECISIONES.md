<!-- fuente: docs/DECISIONES.md 876cbe0ecc0a -->
# Default decisions

[Español](../DECISIONES.md) · **English** · [简体中文](../zh-CN/DECISIONES.md) · [日本語](../ja/DECISIONES.md) · [Português](../pt-BR/DECISIONES.md) · [Deutsch](../de/DECISIONES.md)

How Consultorio Abierto comes configured when you install it, and why. You can change
every decision without touching code (except where noted); this page explains where.
General rule: **the default is the safest value**, and whoever installs it decides whether
to open it up.

| # | Decision | Default | Where to change it |
|---|---|---|---|
| 1 | Practice type | `generico` | `NEXT_PUBLIC_NICHO` (and the bot's `NICHO`) |
| 2 | Online payment | Off | `PAGOS_EN_LINEA` and the provider's keys |
| 3 | People under 18 on the public form | Not accepted online | `NEXT_PUBLIC_ACEPTA_MENORES=true` |
| 4 | Client CSV | No reason for the visit, notes or emergency contact | `EXPORTAR_DATOS_SENSIBLES=true` |
| 5 | First coordination account | Only with `CLAVE_INSTALACION` at `/instalar` | Hosting variable |
| 6 | Database installation | One SQL file to paste | `supabase/instalacion-completa.sql` |
| 7 | Hosting and providers | Chosen by whoever installs it | README, "Where to publish it" |
| 8 | Automatic backups | Off | `RESPALDO_DB_URL` and `RESPALDO_CLAVE` secrets on GitHub |
| 9 | Bot libraries | Updated to patched versions | `bot/requirements.txt` |
| 10 | Privacy notice | Template | Legal details variables and a lawyer's review |
| 11 | Branch order | `refactor/logica-central` → `auditoria-calidad-2026-12` → `docs-manuales-cuentas` | (already merged into `main`) |

---

## 1. Generic practice type by default

**Why:** the system was first built for a community psychology organization,
but most of the people who install it won't be one. With `generico`, it talks about "clients",
"professionals", "sessions" and "rooms", which work for almost any practice
with appointments. The original wording is kept as `psicologia-comunitaria`.

- The database doesn't change: the tables are still called `patients`,
  `therapists`, etc. The practice type only changes what you read on screen.
- What sets the system apart stays the same for every practice type: per-person fees
  (including free ones) and the split between the organization and the professional. For a
  solo practice, just set the professional's percentage to 100.
- Donations only appear in `psicologia-comunitaria` (or with
  `NEXT_PUBLIC_DONATIVOS_ACTIVOS=true`).

## 2. Online payment comes turned off

**Why:** charging online means opening an account with a provider, accepting its
fees and terms, and handling refunds. That decision belongs to whoever runs the practice, not to
the software. With it off, the system works fully with cash and bank transfers.

How it was designed so that turning it on is safe:
- If a key is missing, the system doesn't go down: it runs without online payment and notes it
  in the log (variable names only).
- The payment is recorded **only** when the provider confirms it, with a verified
  signature and the exact amount; never based on what the browser says.
- It's recorded with the central payment rule (`registrarPago`), with the same
  split as a bank transfer, and it isn't duplicated if the notification is repeated.
- Clients don't need an account: they receive a link.
- No SDKs (only `fetch` and `node:crypto`): fewer dependencies to maintain.

## 3. Minors: not accepted online by default

**Why:** in Mexico, handling a minor's health data
requires the consent of whoever has parental authority or guardianship, and the
public form can't verify the person's age or the relationship. By default, the
"< 18" option doesn't appear and the form asks the person to contact the organization, which
can add them in the panel after talking to their guardian.

With `NEXT_PUBLIC_ACEPTA_MENORES=true`, the form accepts minors and **requires**
a parent's or guardian's name and phone, plus their consent checkbox; the
server validates this even if someone bypasses the form, and the date of
consent is saved (`guardian_consent_at`). Talk to a lawyer before you turn it on.

## 4. CSV without sensitive data by default

**Why:** a downloaded file is no longer covered by the system's permissions or
audit log: it can be forwarded, or end up on a laptop or in a shared folder.
The client CSV has what you need for day-to-day work (name, contact details,
status, fee, professional) and leaves out the reason for the visit, coordination
notes and emergency contact. With `EXPORTAR_DATOS_SENSIBLES=true`, they are
included. Only the coordination team can export it, and every export is recorded.

## 5. First account with an installation key

**Why:** a newly deployed system has no accounts. If `/instalar`
let anyone create the first one, whoever found the URL before you did
would take control. That's why it asks for `CLAVE_INSTALACION` (known only to
whoever set up the hosting), limits the number of attempts and disappears as soon as there is
a coordination account.

## 6. Database installation in a single file

**Why:** the Supabase CLI requires a terminal and Docker. Pasting a file into
the SQL Editor doesn't. The file is generated from `supabase/migrations/`, and CI checks that
it's up to date. It has a `COMMIT` between migrations because the SQL Editor sends everything
as a single query, and some new enum values must be committed before
they're used. It was tested on Postgres 16 both ways (all at once and statement by statement).

## 7. Whoever installs it chooses the hosting and providers

The project runs on any Node.js hosting. The README summarizes what
the free plans say today, with their sources. Keep in mind: according to its terms, Vercel's free plan is
only for personal or non-commercial use.

## 8. Automatic backups turned off

**Why:** they store health data. The `respaldo.yml` workflow does nothing until
you add its secrets; once it's on, it encrypts each backup with a
password only you know and keeps it for 7 days. Use it only in a private
repository. Supabase Free doesn't make backups: see `docs/OPERACION.md`.

## 9. Bot libraries

`Pillow` and `python-multipart` were removed (the bot doesn't use them: smaller attack
surface), and `fastapi` was updated to 0.125, `starlette` to 0.50 and
`python-dotenv` to 1.2.4 to get the security patches. CI installs the
dependencies and imports the bot to check that it starts. Before you put it into
production, test a real workflow with WhatsApp in your test environment: the bot
doesn't have workflow tests yet.

## 10. Privacy notice: a template

`/aviso-de-privacidad` is a template for Mexico's private-sector data protection law (Ley Federal de Protección de
Datos Personales en Posesión de los Particulares, LFPDPPP). It's filled in with variables
(`NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`),
and **a lawyer must review it** before you open to the public. `/instalar` warns you
for as long as it still has the sample values.

## 11. Branch order

The three branches of earlier work were linear (each one started from the previous one),
so they were merged in that order without conflicts: central logic, quality
audit and manuals with accounts. The work on practice types, online payment and installation
was done on top of that and went into `main` with CI passing.

## 12. Its own visual identity and an appearance editor

The project grew out of a real system with its own brand. So that the open
version doesn't copy that identity, it was replaced with a neutral one: a light "Sage" theme,
free Google fonts, a brand mark with the first letter of the name and new sample
text. In addition, each installation can change its appearance without coding in
**Panel → Appearance** (5 themes, 6 colors, 2 fonts, corners and the order of the
home page sections).

- It's saved in `system_config` (`apariencia` key) to avoid creating another table;
  migration 049 lets the public read only that key.
- The values always go through `normalizarApariencia`: only `#RRGGBB` colors and
  fixed options reach the CSS.
- The class names `brand-teal`, `brand-purple`… were kept to avoid
  touching hundreds of files; the theme decides their color.
- The site reads the appearance from a 10-second cache so it doesn't query the
  database on every visit.
