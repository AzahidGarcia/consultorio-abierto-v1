<!-- fuente: docs/correos/README.md 7560c240adb5 -->
# E-Mail-Vorlage auf Spanisch

[Español](../../correos/README.md) · [English](../../en/correos/README.md) · [简体中文](../../zh-CN/correos/README.md) · [日本語](../../ja/correos/README.md) · [Português](../../pt-BR/correos/README.md) · **Deutsch**

Das System verschickt zu den Konten nur eine einzige E-Mail: die für **Passwort vergessen**
(die Konten legt die Koordination an, eine Bestätigung per E-Mail ist nicht nötig).

## So richtest du sie ein

1. Supabase → *Authentication* → *Emails* (*Email Templates*) → **Reset password**.
2. Betreff: `Crea una contraseña nueva`. Inhalt: Füge `recuperar-contrasena.html` ein.
3. Supabase → *Authentication* → *URL Configuration*:
   - **Site URL**: die Adresse des Systems (zum Beispiel `https://tu-dominio.org`).
   - **Redirect URLs**: Füge `https://tu-dominio.org/**` hinzu (und `http://localhost:3000/**` für die Entwicklung).

Ohne Schritt 3 ersetzt Supabase das Ziel durch die *Site URL*, und der Link funktioniert nicht.

## Warum es auf jedem Gerät funktioniert

Die Seite `/recuperar` fordert die E-Mail mit dem Ziel `…/auth/confirm` an. Die Vorlage baut
den Link aus `{{ .RedirectTo }}` und hängt `token_hash` und `type` an. Die Route
`/auth/confirm` prüft das Token auf dem Server und öffnet `/cambiar-contrasena`.

Ohne die Vorlage funktioniert auch die Standard-E-Mail (auf Englisch), aber nur in dem
Browser, in dem sie angefordert wurde.

## Vor dem Produktivbetrieb: eigener SMTP-Server

Der E-Mail-Versand, den Supabase mitbringt, stellt nur an Adressen aus dem Team des
Supabase-Projekts zu, und nur wenige E-Mails pro Stunde: Bei deinen Fachkräften kommt
**nichts** an. Richte einen eigenen SMTP-Server ein (kostenlos), wie es das technische
Handbuch im Abschnitt *E-Mail* erklärt. Bis dahin kann die Koordination unter
*Benutzerkonten* ein temporäres Passwort vergeben.
