# Plantilla de correo en español

**Español** · [English](../en/correos/README.md) · [简体中文](../zh-CN/correos/README.md) · [日本語](../ja/correos/README.md) · [Português](../pt-BR/correos/README.md) · [Deutsch](../de/correos/README.md)

El sistema solo manda un correo de cuenta: el de **Olvidé mi contraseña**
(las cuentas las crea coordinación y no necesitan confirmar el correo).

## Cómo instalarla

1. Supabase → *Authentication* → *Emails* (*Email Templates*) → **Reset password**.
2. Asunto: `Crea una contraseña nueva`. Cuerpo: pega `recuperar-contrasena.html`.
3. Supabase → *Authentication* → *URL Configuration*:
   - **Site URL**: la dirección del sistema (por ejemplo `https://tu-dominio.org`).
   - **Redirect URLs**: agrega `https://tu-dominio.org/**` (y `http://localhost:3000/**` para desarrollo).

Sin el paso 3 Supabase cambia el destino por la *Site URL* y el enlace queda roto.

## Por qué funciona en cualquier dispositivo

La página `/recuperar` pide el correo con destino `…/auth/confirm`. La plantilla
arma el enlace con `{{ .RedirectTo }}` y le agrega `token_hash` y `type`. La
ruta `/auth/confirm` valida el token en el servidor y abre `/cambiar-contrasena`.

Si no instalas la plantilla, el correo por defecto (en inglés) también funciona,
pero solo en el mismo navegador donde se pidió.

## Antes de producción: SMTP propio

El correo que trae Supabase solo llega a las direcciones del equipo del
proyecto de Supabase y unos pocos por hora: tus terapeutas **no** lo recibirán.
Configura un SMTP propio (gratis) como explica el manual técnico, sección *Correo*.
Mientras tanto, coordinación puede asignar una contraseña temporal desde
*Cuentas del sistema*.
