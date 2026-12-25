<!-- fuente: docs/correos/README.md 191feea0b2b5 -->
# Email template in Spanish

[Español](../../correos/README.md) · **English** · [简体中文](../../zh-CN/correos/README.md) · [日本語](../../ja/correos/README.md) · [Português](../../pt-BR/correos/README.md) · [Deutsch](../../de/correos/README.md)

The system sends only one account email: the one for **I forgot my password**
(the coordination team creates the accounts, and they don't need email confirmation).

## How to install it

1. Supabase → *Authentication* → *Emails* (*Email Templates*) → **Reset password**.
2. Subject: `Crea una contraseña nueva`. Body: paste `recuperar-contrasena.html`.
3. Supabase → *Authentication* → *URL Configuration*:
   - **Site URL**: the system's address (for example `https://tu-dominio.org`).
   - **Redirect URLs**: add `https://tu-dominio.org/**` (and `http://localhost:3000/**` for development).

Without step 3, Supabase replaces the destination with the *Site URL* and the link is broken.

## Why it works on any device

The `/recuperar` page requests the email with `…/auth/confirm` as the destination. The template
builds the link with `{{ .RedirectTo }}` and adds `token_hash` and `type` to it. The
`/auth/confirm` route validates the token on the server and opens `/cambiar-contrasena`.

If you don't install the template, the default email (in English) also works,
but only in the same browser where it was requested.

## Before production: your own SMTP

The email service that comes with Supabase only delivers to the addresses of the Supabase
project's team, and only a few per hour: your therapists **won't** receive it.
Set up your own SMTP (free) as explained in the technical manual, *Email* section.
In the meantime, the coordination team can assign a temporary password from
*System accounts*.
