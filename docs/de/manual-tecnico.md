<!-- fuente: docs/manual-tecnico.md cec854cbb2ff -->
# Technisches Handbuch · Consultorio Abierto

[Español](../manual-tecnico.md) · [English](../en/manual-tecnico.md) · [简体中文](../zh-CN/manual-tecnico.md) · [日本語](../ja/manual-tecnico.md) · [Português](../pt-BR/manual-tecnico.md) · **Deutsch**

> Die Screenshots zeigen die App auf Spanisch. Klingt hier etwas schief? Dann eröffne
> bitte ein Issue mit deinem Korrekturvorschlag.

Für alle, die Consultorio Abierto installieren, deployen oder warten. Mit Diagrammen zu
Architektur und Abläufen und echten Screenshots der geführten Installation. Den Abschnitten 4
und 14 kannst du ohne Programmieren folgen (nur mit dem Browser); der Rest setzt voraus, dass
du mit Terminal und Git umgehen kannst, aber nicht, dass du diesen Code kennst. Die Kurzfassung
des Wegs ohne Programmieren steht im README.

**Inhalt**

1. [So ist es aufgebaut](#1-so-ist-es-aufgebaut)
2. [Kostenloser Stack und seine Grenzen](#2-kostenloser-stack-und-seine-grenzen)
3. [Lokale Installation](#3-lokale-installation)
4. [Produktive Installation Schritt für Schritt](#4-produktive-installation-schritt-für-schritt)
5. [Umgebungsvariablen](#5-umgebungsvariablen)
6. [E-Mail: Passwort zurücksetzen](#6-e-mail-passwort-zurücksetzen)
7. [Zwei-Faktor-Authentifizierung](#7-zwei-faktor-authentifizierung)
8. [Backups und Wiederherstellung](#8-backups-und-wiederherstellung)
9. [Abhängigkeitskarte und `npm run impacto`](#9-abhängigkeitskarte-und-npm-run-impacto)
10. [Tests und automatische Prüfung](#10-tests-und-automatische-prüfung)
11. [WhatsApp-Bot (optional)](#11-whatsapp-bot-optional)
12. [Häufige Probleme](#12-häufige-probleme)
13. [Eine Branche hinzufügen (Art der Praxis)](#13-eine-branche-hinzufügen-art-der-praxis)
14. [Online-Zahlung (optional)](#14-online-zahlung-optional)
15. [Datenschutzoptionen](#15-datenschutzoptionen)
16. [Screenshots der Handbücher](#16-screenshots-der-handbücher)
17. [Technisches Glossar](#17-technisches-glossar)
18. [Erscheinungsbild: Themen und Design-Tokens](#18-erscheinungsbild-themen-und-design-tokens)
19. [Wie du eine KI bittest, dir beim Bearbeiten oder Anpassen an dein Geschäft zu helfen](#19-wie-du-eine-ki-bittest-dir-beim-bearbeiten-oder-anpassen-an-dein-geschäft-zu-helfen)
20. [KI-Assistent](#ki-assistent)
21. [Sprachen](#sprachen)
22. [Voraussetzungen und kompatible Geräte](#voraussetzungen-und-kompatible-geräte-überblick)

### Schnelleinstieg: Wo fange ich an?

```mermaid
flowchart TD
  A[Ich möchte Consultorio Abierto nutzen] --> B{"Kennst du dich mit Terminal und Git aus?"}
  B -- Nein --> C["Weg ohne Programmieren (README)<br/>Supabase + Hosting per Button"]
  C --> D["4.1 Supabase anlegen und instalacion-completa.sql einfügen"]
  D --> E["4.3 Web mit dem Button des Hosters deployen"]
  E --> F["4.2 /instalar öffnen und das erste Konto anlegen"]
  B -- Ja --> G{"Zum Ausprobieren oder produktiv?"}
  G -- Ausprobieren --> H["3. Lokale Installation mit Supabase CLI und Docker"]
  G -- Produktiv --> I["4. Produktive Installation mit der CLI"]
  F --> J["Optional: 6. E-Mail · 7. Zwei Faktoren · 14. Online-Zahlung · 11. Bot"]
  I --> J
```

> [!WARNING]
> Führe `supabase/seed.sql` nie in der Produktivumgebung aus (es legt Beispielkonten mit einem
> bekannten Passwort an), und bringe den Schlüssel `service_role` nie in den Browser oder in ein
> öffentliches Repository.

---

## 1. So ist es aufgebaut

```mermaid
flowchart LR
  N["Browser<br/>Handy, Tablet oder PC"] --> W
  subgraph W["web/ · Next.js 16 (App Router)"]
    PX["proxy.ts<br/>Sitzung, Rolle und zweiter Faktor"] --> PG["Seiten<br/>öffentlich · /admin · /terapeuta · /calendario"]
    PX --> API["/api/*<br/>prüfen Rolle und Zugehörigkeit"]
  end
  subgraph S["Supabase (ein Projekt)"]
    DB[("Postgres<br/>Tabellen · RLS · Funktionen")]
    AU["Auth<br/>Konten · TOTP · E-Mails"]
    ST["Storage<br/>private Buckets"]
  end
  PG --> DB
  API --> DB
  API --> AU
  API --> ST
  BOT["bot/ (optional)<br/>FastAPI + geplante Aufgaben"] --> DB
  WA["WhatsApp<br/>Evolution API"] <--> BOT
  PAY["Stripe oder Mercado Pago<br/>(optional)"] -- signierte Benachrichtigungen --> API
```

**Der Weg einer geschützten Anfrage.** Die Sitzung wird zweimal geprüft: im Code und in der
Datenbank.

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as proxy.ts
  participant R as Route /api
  participant D as Postgres (RLS)
  B->>P: Anfrage mit Sitzungs-Cookie
  P->>P: Sitzung gültig? Rolle erlaubt? Zweiter Faktor aktuell?
  P-->>B: Leitet zu /login oder /verificar-2fa um, falls etwas fehlt
  P->>R: Weiter
  R->>R: Prüft die Rolle und ob der Datensatz der Person gehört
  R->>D: Abfrage mit dem JWT der Person
  D->>D: RLS filtert Zeilen nach Rolle und Fachkraft
  D-->>R: Nur die erlaubten Zeilen
  R-->>B: Antwort
```

**Die wichtigsten Tabellen** (vereinfacht; Einzelheiten in `supabase/migrations/`):

```mermaid
erDiagram
  profiles ||--o| therapists : "Konto von"
  therapists ||--o{ patients : betreut
  patients ||--o{ sessions : hat
  therapists ||--o{ sessions : leitet
  rooms ||--o{ sessions : "genutzt für"
  patients ||--o{ recurrence_schedules : "Serie von"
  sessions ||--o{ payments : "bezahlt mit"
  patients ||--o{ cobros_en_linea : "Zahlungslink"
  pending_approvals }o--|| patients : "betrifft"
  intake_submissions }o--o| therapists : "bevorzugt"
  profiles ||--o{ audit_log : "steht im Audit-Log"
```

- **Zwei Schichten von Berechtigungen.** Jede Route unter `/api` prüft Rolle und Zugehörigkeit
  in TypeScript, und zusätzlich wendet Postgres RLS an: Abfragen mit Sitzung laufen mit dem JWT
  der Person. Versagt eine Schicht, schützt die andere weiter.
- **Geschäftsregeln an einer einzigen Stelle.** Zahlungen (`web/src/lib/domain/pagos.ts`,
  `reglas-pago.ts`), Datum und Uhrzeit (`tiempo.ts`), Kalender (`conflict-checker.ts`,
  `availability.ts`), Berechtigungen (`auth.ts`) und Zwei-Faktor-Authentifizierung (`mfa.ts`).
  Alles andere ruft sie auf. Siehe Abschnitt 9.
- **Marke und Texte** in `web/src/config/site.ts`.
- **Kein eigener Server:** Die Web-App läuft auf einem Serverless-Dienst und alles Übrige bei
  Supabase. Nur der Bot braucht einen Prozess, der ständig läuft.

---

## 2. Kostenloser Stack und seine Grenzen

Die Zahlen stammen von den offiziellen Seiten, abgerufen am 18. Dezember 2026. Sieh noch einmal
nach, bevor du dich entscheidest: Sie ändern sich ohne Ankündigung.

| Baustein | Dienst | Was kostenlos ist | Was du wissen musst |
|---|---|---|---|
| Datenbank, Auth und Dateien | Supabase Free | 500 MB Datenbank, 1 GB Dateien, 5 GB Datenverkehr, 50.000 aktive Nutzer im Monat, 2 aktive Projekte | **Keine automatischen Backups** (Abschnitt 8). Das Projekt wird **nach 1 Woche ohne Aktivität pausiert**. Zwei-Faktor-Authentifizierung per App (TOTP) ist kostenlos, per SMS nicht. |
| Konto-E-Mails | Eigener SMTP-Server (Resend, Brevo oder Gmail) | Resend: 3.000 im Monat und 100 am Tag, mit eigener verifizierter Domain. Brevo: 300 am Tag. Privates Gmail: bis zu 500 am Tag. | Der E-Mail-Versand von Supabase selbst **taugt nicht für den Produktivbetrieb** (Abschnitt 6). |
| Web | Vercel Hobby | Kostenloser Tarif mit monatlichen Limits | Laut den Bedingungen ist Hobby auf **private oder nicht kommerzielle Nutzung** beschränkt. Nimmt die Organisation Geld für ihre Leistungen, kläre mit Vercel, ob das passt, oder nimm einen anderen Hoster. |
| Web (Alternative) | Cloudflare Workers Free (mit OpenNext) | 100.000 Anfragen am Tag | 10 ms CPU pro Anfrage: Teste das ganze System, bevor du umziehst. |
| Bot | Beliebiger Server mit Docker | — | Eine verlässliche, geprüfte kostenlose Möglichkeit gibt es nicht: Er muss ständig laufen. Er ist optional. |
| Domain | Beliebiger Registrar | — | Kostet jährlich Geld. Du brauchst sie, damit deine E-Mails zuverlässig ankommen. |

Für eine Praxis mit einigen Dutzend Fachkräften und mehreren Hundert Patientinnen und Patienten
reicht der kostenlose Supabase-Tarif locker. Am schnellsten wird der Speicherplatz für Dateien
knapp, wenn viele Fotos von Belegen oder vom INE (dem mexikanischen Ausweis) hochgeladen werden.

---

## 3. Lokale Installation

Voraussetzungen: Node.js 20.9 oder neuer, [Supabase CLI](https://supabase.com/docs/guides/cli) und Docker.

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) Lokale Datenbank mit Migrationen und fiktiven Beispieldaten
supabase init        # nur beim ersten Mal
supabase start       # gibt die URL und die lokalen Schlüssel aus
supabase db reset    # führt supabase/migrations/* und supabase/seed.sql aus

# 2) Web
cd web
cp .env.example .env.local   # URL und Schlüssel aus `supabase start` eintragen
npm install
npm run dev                  # http://localhost:3000
```

Beispielkonten: `admin` (Koordination), `terapeuta1` bis `terapeuta4`, `lectura` und
`calendario`. Alle haben das Passwort `cambia-esta-clave-123`, nur für die Entwicklung. Die
E-Mails, die Supabase lokal verschickt, siehst du in Inbucket/Mailpit unter der Adresse, die
`supabase start` ausgibt.

---

## 4. Produktive Installation Schritt für Schritt

Verwende **zwei Supabase-Projekte**: eines zum Testen und eines für den Produktivbetrieb. Probiere
jede Änderung zuerst in der Testumgebung aus.

### 4.1 Supabase

1. Lege das Projekt auf [supabase.com](https://supabase.com) an. Wähle die Region, die deinen
   Nutzern am nächsten liegt, und bewahre das Datenbankpasswort in einem Passwortmanager auf.
2. Lege die Tabellen an. Wähle einen Weg:
   - **Ohne Programmieren:** Öffne `supabase/instalacion-completa.sql`, kopiere alles, füge es im
     *SQL Editor* ein und klicke im neuen Projekt genau einmal auf **Run**. Die Datei fasst alle
     Migrationen zusammen (erzeugt mit `npm run sql:instalacion`; zwischen den Migrationen steht
     ein `COMMIT`, damit sie als eine einzige Abfrage funktioniert).
   - **Mit der CLI:**
     ```bash
     supabase login
     supabase link --project-ref <ID-del-proyecto>
     supabase db push          # führt supabase/migrations/* der Reihe nach aus
     ```
   > [!WARNING]
   > **Führe `seed.sql` nicht in der Produktivumgebung aus**: Es legt Beispielkonten mit bekanntem Passwort an.

   Um eine bestehende Installation zu aktualisieren, spielst du nur die neuen Migrationen ein
   (mit der CLI oder indem du jede neue Datei aus `supabase/migrations/` in den SQL Editor einfügst).
3. *Authentication → URL Configuration*:
   - **Site URL**: `https://tu-dominio.org`
   - **Redirect URLs**: `https://tu-dominio.org/**`
4. In den Einstellungen von *Authentication*: Aktiviere **Secure password change** (Provider
   Email) und schalte **Allow new users to sign up** aus. Die Konten legt die Koordination an,
   und so kann niemand mit dem öffentlichen Schlüssel Benutzer erstellen.
5. Richte die E-Mail ein (Abschnitt 6) und die Vorlage aus `docs/correos/`.
6. *Project Settings → API*: Kopiere die URL, den Schlüssel `anon` (öffentlich) und den
   Schlüssel `service_role` (geheim).

### 4.2 Erstes Konto der Koordination

**Mit dem Installationsassistenten (empfohlen).** Setze zuerst `CLAVE_INSTALACION` bei deinem
Hoster (ein langer Satz, den nur du kennst) und deploye neu. Danach:

1. Öffne `https://tu-dominio.org/instalar`. Die Seite prüft die Installation Punkt für Punkt:
   Grün ist in Ordnung, Gelb solltest du dir ansehen, Rot ist Pflicht.

   ![Prüfung der Installation unter /instalar](../img/instalacion/instalar-1-revision.png)

2. Fülle das Formular aus: den Installationsschlüssel, deinen Namen, den Benutzernamen, mit dem
   du dich anmelden willst, deine E-Mail-Adresse und ein Passwort mit mindestens 12 Zeichen.

   ![Formular für das erste Konto](../img/instalacion/instalar-2-formulario.png)

3. Klicke auf **Konto der Koordination anlegen**. Das Konto ist sofort bestätigt, ganz ohne
   E-Mail, und du kannst dich unter `/login` mit deinem Benutzernamen anmelden.

   ![Konto angelegt](../img/instalacion/instalar-3-listo.png)

| Prüfpunkt | Wenn er rot oder gelb ist |
|---|---|
| Supabase-Variablen | Es fehlen `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` oder `SUPABASE_SERVICE_ROLE_KEY` (Abschnitt 5). |
| Datenbank | `instalacion-completa.sql` wurde nicht ausgeführt, oder es fehlen Migrationen (4.1). |
| Konto der Koordination | Bei einer neuen Installation normal: Lege es über das Formular an. |
| Installationsschlüssel | `CLAVE_INSTALACION` fehlt beim Hoster. |
| Adresse der Website | `NEXT_PUBLIC_SITE_URL` fehlt; trage sie auch in Supabase ein (4.1, Schritt 3). |
| Online-Zahlung | Optional; hast du sie eingeschaltet, fehlt ein Schlüssel (Abschnitt 14). |
| E-Mail (SMTP) | Lässt sich von hier aus nicht prüfen; richte sie ein (Abschnitt 6). |
| Datenschutzhinweise | Es ist noch die Vorlage: Fülle die Angaben aus und lass sie rechtlich prüfen. |

> [!IMPORTANT]
> Das Formular gibt es nur, solange kein Konto der Koordination existiert; danach sieht
> `/instalar` nur noch die angemeldete Koordination. Lösche `CLAVE_INSTALACION`, wenn du fertig
> bist.

**Von Hand (Alternative):**

1. *Authentication → Users → Add user*: E-Mail-Adresse und ein temporäres Passwort, mit Häkchen
   bei **Auto Confirm User**.
2. Kopiere die `UID` dieser Person und führe im *SQL Editor* aus:
   ```sql
   INSERT INTO public.profiles
     (user_id, full_name, role, is_active, username, email, phone, must_change_password)
   VALUES
     ('<UID>', 'Nombre Apellido', 'superadmin', true, 'coordinacion',
      'correo@tu-dominio.org', '5215500000000', true);
   ```
3. Melde dich mit dem Benutzernamen `coordinacion` an; das System verlangt ein neues Passwort.
   Die übrigen Konten legst du dann unter *Benutzerkonten* an.

### 4.3 Web

Bei jedem Node.js-Hoster (du hast die Wahl; die Tabelle der kostenlosen Tarife steht im README):

1. Importiere das Repository mit **Root Directory** (oder *Base directory*) `web/`.
   - **Vercel:** Button im README oder *Add New > Project*. Der Hobby-Tarif ist laut den
     Bedingungen nur für private oder nicht kommerzielle Nutzung gedacht.
   - **Netlify:** *Add new site > Import an existing project*, *Base directory* `web`
     (der Build-Befehl steht schon in `web/netlify.toml`).
   - **Render:** Button im README (nutzt `render.yaml`) oder *New > Blueprint*.
2. Setze die Variablen aus Abschnitt 5 (die Pflichtvariablen und `CLAVE_INSTALACION`).
3. Deploye und öffne `https://tu-dominio.org/instalar`.
4. Bevor du öffentlich startest, fülle `NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO` und
   `NEXT_PUBLIC_CORREO_PRIVACIDAD` aus und **lass `/aviso-de-privacidad` anwaltlich prüfen**
   (die Seite ist eine Vorlage).

### 4.4 Prüfen, ob alles funktioniert

- Melde dich als Koordination an, lege eine Fachkraft zum Testen an und melde dich mit ihrem Konto an.
- Fordere mit einem echten Konto **Passwort vergessen** an: Die E-Mail muss auf Spanisch ankommen.
- Aktiviere die Zwei-Faktor-Authentifizierung für dein Konto und melde dich neu an.
- Führe die Berechtigungstests gegen das **Testprojekt** aus (Abschnitt 10).

---

## 5. Umgebungsvariablen

### Web (lokal `web/.env.local`, produktiv im Dashboard des Hosters)

| Variable | Wofür | Geheim? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL des Supabase-Projekts | Nein |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Öffentlicher Schlüssel; RLS schützt die Daten | Nein |
| `SUPABASE_URL` | Optional: dieselbe URL für den Server (leer = es gilt die obere) | Nein |
| `SUPABASE_SERVICE_ROLE_KEY` | Schlüssel, der RLS umgeht. Nur auf dem Server | **Ja** |
| `NEXT_PUBLIC_SITE_URL` | Öffentliche URL (Metadaten) | Nein |
| `NEXT_PUBLIC_WHATSAPP_COORDINATOR` | WhatsApp der Koordination, nur Ziffern mit Vorwahl | Nein |
| `NEXT_PUBLIC_BOT_URL` | URL des Bots, für den Simulator | Nein |
| `BOT_DEMO_TOKEN` | Derselbe Wert wie `DEMO_TOKEN` beim Bot | **Ja** |
| `CLAVE_INSTALACION` | Schlüssel, um unter `/instalar` das erste Konto anzulegen. Danach löschen | **Ja** |
| `PAGOS_EN_LINEA` und Schlüssel des Anbieters | Siehe Abschnitt 14 | **Ja** (die Schlüssel) |
| `NEXT_PUBLIC_ACEPTA_MENORES`, `EXPORTAR_DATOS_SENSIBLES` | Siehe Abschnitt 15 | Nein |
| `ASISTENTE_PROVEEDOR`, `ASISTENTE_MODELO`, `ASISTENTE_LLAVE`, `ASISTENTE_URL`, `ASISTENTE_MAX_TOKENS` | KI-Assistent im Verwaltungsbereich (optional). Siehe [KI-Assistent](#ki-assistent) | **Ja** (`ASISTENTE_LLAVE`) |

Gib `SUPABASE_SERVICE_ROLE_KEY` nie das Präfix `NEXT_PUBLIC_`: Der Schlüssel wäre dann im Browser
sichtbar.

### Branche und Marke (Web, optional)

Damit passt du das System an, ohne den Code anzufassen. Alle sind öffentlich (der Browser sieht
sie), also schreibe hier keine Geheimnisse hinein. Bleibt eine leer, gilt der Wert der Branche oder
der aus `web/src/config/site.ts`.

| Variable | Wofür |
|---|---|
| `NEXT_PUBLIC_NICHO` | Art der Praxis: `psicologia-comunitaria`, `psicologia`, `nutricion`, `fisioterapia`, `tutorias`, `coaching` oder `generico` (Standard). Bei einem unbekannten Wert gilt `generico`, mit Hinweis in der Konsole |
| `NEXT_PUBLIC_NOMBRE_ORGANIZACION`, `NEXT_PUBLIC_RAZON_SOCIAL` | Kurzname und offizieller Firmen- oder Vereinsname |
| `NEXT_PUBLIC_ESLOGAN`, `NEXT_PUBLIC_DESCRIPCION` | Kurzer Slogan und Beschreibung (leer = die der Branche) |
| `NEXT_PUBLIC_CIUDAD`, `NEXT_PUBLIC_CORREO_CONTACTO` | Öffentliche Kontaktdaten |
| `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD` | Datenschutzhinweise |
| `NEXT_PUBLIC_INSTAGRAM_URL` | Vollständige URL; leer blendet den Link aus |
| `NEXT_PUBLIC_DONATIVOS_ACTIVOS` | `true` oder `false`. Zeigt oder verbirgt `/donantes` und die Links dorthin (leer = je nach Branche) |
| `NEXT_PUBLIC_DONATIVOS_CORREO`, `_BENEFICIARIO`, `_BANCO`, `_CLABE`, `_CUENTA` | Angaben für Spenden (die CLABE ist die mexikanische Kontonummer für Überweisungen) |

Die Variablen `NEXT_PUBLIC_*` werden beim Build festgeschrieben: Wenn du sie beim Hoster änderst,
musst du neu deployen.

### Bot (`bot/.env`)

| Variable | Wofür |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Zugriff auf die Datenbank (geheim) |
| `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE_NAME` | Verbindung mit WhatsApp über die Evolution API |
| `WEBHOOK_SECRET` | Pflicht, mindestens 16 Zeichen. Signiert die eingehenden Nachrichten |
| `DEMO_TOKEN` | Pflicht, mindestens 16. Muss mit `BOT_DEMO_TOKEN` übereinstimmen |
| `DEMO_MODE` | `true` nur in der Entwicklung (schaltet den Simulator frei) |
| `GOOGLE_*`, `CALENDAR_MOCK` | Optionale Anbindung an Google Calendar |
| `COORDINATOR_PHONE`, `ORG_NAME`, `ORG_ADDRESS`, `BOT_NAME` | Texte des Assistenten |
| `NICHO` | Bezeichnungen in den Nachrichten. Derselbe Wert wie `NEXT_PUBLIC_NICHO` im Web (Standard: `generico`) |
| `TERMINO_PROFESIONAL`, `TERMINO_SESION` | Optional: ersetzen ein Wort der Branche. Das Wort für die Sitzung steht im Singular und ist im Spanischen feminin (sesión, consulta, clase, cita) |
| `NOMBRE_ORGANIZACION` | Optional: Name in den Nachrichten; leer gilt `ORG_NAME` |
| `SESSION_CLEANUP_HOURS` | Stunden ohne Aktivität, bis eine Unterhaltung von vorn beginnt (24) |

---

## 6. E-Mail: Passwort zurücksetzen

**Kurze Antwort: Das Zurücksetzen per E-Mail funktioniert auch im kostenlosen Tarif, aber erst,
wenn du einen eigenen E-Mail-Server (SMTP) anbindest, und auch der kann kostenlos sein.**

### Warum das nötig ist

Supabase bringt einen eingebauten E-Mail-Server mit, aber laut Dokumentation ist er **nicht für
den Produktivbetrieb** gedacht: Er stellt nur an Adressen zu, die in Supabase zum Team des
Projekts gehören, und erlaubt 2 E-Mails pro Stunde. Eine Fachkraft bekäme „Email address not
authorized“ zu sehen und der Link käme nie an.

Hast du im Dashboard einen eigenen SMTP-Server eingerichtet, steigt das Limit auf 30 E-Mails pro
Stunde (einstellbar unter *Authentication → Rate Limits*).

### Kostenlose Möglichkeiten

| Möglichkeit | Kostenloses Limit | Was du brauchst |
|---|---|---|
| Resend | 3.000 im Monat, 100 am Tag | Eine eigene verifizierte Domain (DNS-Einträge) |
| Brevo | 300 am Tag | Den Absender verifizieren; mit eigener Domain kommen die E-Mails zuverlässiger an |
| Gmail | 500 am Tag (privates Konto) | Ein Google-Konto mit Zwei-Faktor-Authentifizierung und ein App-Passwort. Gut für den Anfang; für eine Organisation ist eine eigene Domain besser. |

### Einrichten (Beispiel mit Resend)

1. Lege das Konto bei Resend an, füge deine Domain hinzu und erstelle die geforderten DNS-Einträge.
2. Erstelle einen API-Key.
3. Supabase → *Authentication → Emails → SMTP Settings*:
   - Host `smtp.resend.com`, Port `465`, Benutzer `resend`, Passwort: der API-Key.
   - Absender: `no-responder@tu-dominio.org` und der Name der Organisation.
4. Installiere die Vorlage `docs/correos/recuperar-contrasena.html` (Anleitung in `docs/correos/README.md`).

### So funktioniert es im Code

1. `/recuperar` ruft `resetPasswordForEmail` mit dem Ziel `/auth/confirm` auf.
2. Die E-Mail enthält einen Link mit `token_hash`. `web/src/app/auth/confirm/route.ts`
   prüft ihn auf dem Server (`verifyOtp`) und öffnet eine Sitzung zum Zurücksetzen. Deshalb
   klappt es auch, wenn die Person die E-Mail auf einem anderen Gerät öffnet.
3. Danach geht es weiter zu `/cambiar-contrasena?recuperacion=1`, wo das neue Passwort festgelegt wird.

Die Route akzeptiert auch `?code=` (Standardvorlage von Supabase). Das funktioniert aber nur in dem
Browser, in dem die E-Mail angefordert wurde.

**Kontobestätigung:** entfällt. Die Koordination legt die Konten schon bestätigt an
(`email_confirm: true` in `web/src/app/api/users/route.ts`), mit temporärem Passwort.

**Solange es keinen SMTP-Server gibt**, kann die Koordination unter *Benutzerkonten* temporäre Passwörter vergeben.

---

## 7. Zwei-Faktor-Authentifizierung

TOTP (der Code aus einer Authenticator-App) ist kostenlos und in allen Supabase-Projekten aktiv. In
diesem System entscheidet **jede Person selbst**, ob sie es nutzt.

| Baustein | Datei | Was er macht |
|---|---|---|
| Regel | `web/src/lib/mfa.ts` | `tieneSegundoPaso` und `faltaSegundoPaso` entscheiden, ob der Code noch fehlt |
| Aktivieren oder entfernen | `web/src/app/(auth)/seguridad/` | `mfa.enroll`, `challengeAndVerify`, `unenroll` |
| Code abfragen | `web/src/app/(auth)/verificar-2fa/` | Server Action mit einem Limit von 5 Versuchen alle 5 min |
| Zugangskontrollen | `web/src/proxy.ts`, `getProfile` in `lib/auth.ts`, `login/actions.ts` | Leiten zu `/verificar-2fa` weiter oder verweigern die API |
| Datenbank | `supabase/migrations/047_verificacion_dos_pasos.sql` | Restriktive Policy `requiere_dos_pasos` auf allen Tabellen mit RLS und im Storage sowie in `get_user_role`, `is_active_superadmin` und `current_therapist_id` |
| Bei einer anderen Person entfernen | `DELETE /api/users/[id]/mfa` | Nur die Koordination; steht danach im Audit-Log |

Den eigentlichen Schutz bietet die Schicht in der Datenbank: Ohne sie könnte jemand, der das
Passwort kennt, die API von Supabase mit dem öffentlichen Schlüssel direkt aufrufen.

**Wenn du eine Tabelle mit RLS hinzufügst**, gib ihr dieselbe Policy. Test 7 in
`supabase/tests/rls_test.sql` schlägt fehl, wenn sie bei einer Tabelle fehlt:

```sql
CREATE POLICY requiere_dos_pasos ON public.<tabla> AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.mfa_cumplido())) WITH CHECK ((SELECT public.mfa_cumplido()));
```

**Von allen verlangen** (zum Beispiel von der Koordination): Heute ist es freiwillig. Um es für
eine Rolle zur Pflicht zu machen, ändere `mfa_cumplido()` so, dass auch `aal2` verlangt wird, wenn
die Rolle es erfordert, und leite in der App alle, die es noch nicht haben, zu `/seguridad`.

**Rückgängig machen**: Das SQL dafür steht im Kopf der Migration 047.

---

## 8. Backups und Wiederherstellung

Der kostenlose Supabase-Tarif enthält **keine automatischen Backups**. Mach deine eigenen: Das
vollständige Vorgehen (Backup mit `pg_dump`, Verschlüsselung, monatliche Probe der
Wiederherstellung, Verhalten bei einem Datenleck und Aufbewahrung von Daten) steht in
[OPERACION.md](OPERACION.md).

Das Nötigste in Kürze:

```bash
pg_dump "$DB_URL" --schema=public --data-only -Fc -f "respaldo_datos_$(date +%F).dump"
gpg -c "respaldo_datos_$(date +%F).dump"   # verschlüsselt; enthält Gesundheitsdaten
```

Die Dateien aus dem Storage sind in `pg_dump` nicht enthalten: Lade sie separat herunter.

---

## 9. Abhängigkeitskarte und `npm run impacto`

Bevor du eine Regel änderst, solltest du wissen, wen das betrifft. Das Repository bringt eine Karte
mit, die sich von selbst erzeugt:

- **`docs/MAPA.md`**: zeigt für jedes zentrale Modul (Liste in `scripts/mapa/config.json`) jede
  exportierte Funktion, wie oft sie verwendet wird und welche Datei und Funktion sie aufruft, mit
  deren Art: Seite, API, Aktion, Komponente, Modul oder Infra. Am Ende stehen die SQL-Funktionen,
  welche Trigger und Policies sie verwenden und was was aufruft.
- **`npm run impacto -- <función>`**: verfolgt die ganze Kette nach oben und sagt dir, welche
  Seiten und APIs du neu testen musst.

Beispiel:

```bash
npm install --prefix web          # die Karte nutzt das TypeScript aus web/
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

Am Ende listet die Ausgabe einzeln auf, welche Seiten und APIs du neu testen musst. In diesem
Beispiel: die Anmeldung, alle geschützten Seiten und die APIs jedes Portals.

So gehst du vor, wenn du eine Regel änderst:

1. `npm run impacto -- <función>` ausführen und notieren, was zu testen ist.
2. Die Änderung machen und diese Seiten testen.
3. Mit `npm run mapa` die Datei `docs/MAPA.md` neu erzeugen und im selben Commit mitgeben.

Die automatische Prüfung führt `npm run mapa:check` aus und schlägt fehl, wenn die Karte veraltet
ist. Fügst du ein neues zentrales Modul hinzu, trage es in `scripts/mapa/config.json` ein.

---

## 10. Tests und automatische Prüfung

| Was | Wie | Wo es läuft |
|---|---|---|
| Reine Regeln (Zahlungen, Öffnungszeiten, CSV, KI-Assistent) | `cd web && npm test` | Lokal und CI |
| Typen | `cd web && npx tsc --noEmit` | Lokal und CI |
| Berechtigungen (RLS), einschließlich Zwei-Faktor-Authentifizierung | `psql "$DB_URL" -f supabase/tests/rls_test.sql` | Lokal (`supabase start`) und CI |
| End-to-End-Tests der API (Rollen, Geld, Verfügbarkeit) | `cd scripts/tests && node run-all.js` | Gegen ein Supabase **zum Testen** |
| End-to-End-Tests im Browser (Playwright): jede Seite und jeder Ablauf in Chromium, Firefox und WebKit, auf Handy, Tablet und Computer | Siehe `e2e/README.md` | Lokal (Supabase CLI + Docker) und CI |
| Karte aktuell | `npm run mapa:check` | CI |

Die CI (`.github/workflows/ci.yml`) läuft bei jedem Push:

```mermaid
flowchart LR
  push[Push oder PR] --> web["web<br/>Typen · Karte · SQL · Tests · Build"]
  push --> db["db<br/>Migrationen + RLS auf leerem Postgres"]
  push --> bot["bot<br/>kompiliert und importiert"]
  push --> e2e["e2e<br/>lokales Supabase + Playwright<br/>6 Browser und Bildschirmgrößen"]
```
`supabase/tests/supabase-shim.sql` bildet das Nötigste von Supabase nach, damit die Migrationen
auf einem normalen Postgres laufen.

---

## 11. WhatsApp-Bot (optional)

Python 3.11 + FastAPI. Er empfängt Nachrichten über einen Webhook der
[Evolution API](https://github.com/EvolutionAPI/evolution-api) und antwortet mithilfe eines
Zustandsautomaten (`bot/state_machine.py`, `bot/states/`). Geplante Aufgaben
(`bot/scheduler.py`): Zahlungen montags um 9:00 Uhr, stündlich die Erinnerung an Sitzungen
(Zeitfenster von 48 Stunden), Aufräumen inaktiver Unterhaltungen und um Mitternacht das Ablaufen
von Freigaben.

```bash
cd bot
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --port 8080        # oder: docker build -t consultorio-bot .
```

- Er braucht einen Server, der **ständig läuft** (wegen der geplanten Aufgaben), und eine Instanz
  der Evolution API, die mit einer WhatsApp-Nummer verbunden ist.
- Er verwendet den Schlüssel `service_role`: Schütze ihn genauso wie den der Web-App.
- `GET /health` ist für einen externen Monitor gedacht.
- Lass `DEMO_MODE=false` in der Produktivumgebung.

Ohne Bot funktioniert das System vollständig; es fehlen nur die Erinnerungen und die automatischen
Antworten über WhatsApp.

---

## 12. Häufige Probleme

| Symptom | Wahrscheinliche Ursache | Was du tun kannst |
|---|---|---|
| „Email address not authorized“ beim Zurücksetzen | Kein eigener SMTP-Server | Abschnitt 6 |
| Der Link in der E-Mail führt zur Startseite oder meldet, er sei abgelaufen | Die Adresse fehlt bei den *Redirect URLs*, oder der Link wurde schon benutzt | Abschnitt 4.1, Schritt 3; einen neuen Link anfordern |
| Nach dem Aktivieren des zweiten Faktors zeigt eine offene Sitzung auf einem anderen Gerät keine Daten mehr | In dieser Sitzung wurde der Code nicht eingegeben | So ist es gewollt: Neu laden führt zu `/verificar-2fa` |
| Die App lädt am Montagmorgen nicht | Das kostenlose Projekt wurde nach einer Woche ohne Nutzung pausiert | Im Dashboard von Supabase wieder aktivieren |
| Die CI schlägt bei `mapa:check` fehl | Du hast eine Regel geändert, ohne die Karte neu zu erzeugen | `npm run mapa` ausführen und `docs/MAPA.md` committen |
| Die CI schlägt beim RLS-Test 7 fehl | Neue Tabelle ohne die Policy für den zweiten Faktor | Abschnitt 7 |
| Die CI schlägt bei `e2e` fehl, weil eine Seite „breiter als das Fenster“ ist | Etwas ragt am Handy über die Breite hinaus | Gib dem Container `flex-wrap`, `grid-cols-1` oder `overflow-x-auto`; die Seite steht im Log |
| Die CI schlägt bei `e2e` mit „JavaScript-Fehlern“ fehl | Hydrations- oder Codefehler auf dieser Seite | Formatiere Datumsangaben mit der Zeitzone des Betriebs (`timeZone`) und lies die Meldung im Log |
| Datum oder Uhrzeit um 6 Stunden verschoben | Es wurde die Zeitzone des Rechners statt der von Mexiko-Stadt (CDMX) verwendet | Verwende `fechaCDMX`, `horaCDMX` oder `formatTimeOfDayMx` aus `lib/domain/tiempo.ts` und `lib/utils.ts` |
| Eine wöchentliche Serie erscheint zu einer anderen Uhrzeit | `time_of_day` wird in UTC gespeichert | Rechne beim Speichern in UTC um; die Seite zeigt die Zeit von Mexiko-Stadt |

---

## 13. Eine Branche hinzufügen (Art der Praxis)

Eine Branche ist ein Satz von Bezeichnungen und Texten. Tabellen, Routen und Regeln ändert sie nicht:
Die Datenbank speichert weiterhin `patients`, `therapists`, `sessions` und `rooms`, und die Routen
heißen weiter `/terapeuta/*` und `/admin/pacientes`.

**Web: `web/src/config/nichos.ts`**

1. Füge dem Typ `NichoId` die ID hinzu (Kleinbuchstaben und Bindestriche, zum Beispiel `odontologia`).
2. Kopiere das ähnlichste Preset (zum Beispiel `PSICOLOGIA`), benenne es um und ändere:
   - `id`, `nombre`, `descripcion`: wie es in Listen erscheint.
   - `terminos`: `persona`, `profesional`, `sesion`, `sala`, `organizacion`, `nota`, `expediente` (jeweils mit `termino('singular', 'plural')`), und `servicio`, `proceso`, `motivo`, `credencial`, `tituloProfesionales`, `todas`, `bienvenida`.
   - `estados`: Beschriftungen von `active`, `paused`, `discharged`, `archived` (die Schlüssel sind die Werte in der Datenbank, ändere sie nicht), `solicitudAlta` und `accionAlta`.
   - `sitio`: `tagline`, `descripcion`, `etiqueta`, `heroTitulo`, `heroResaltado`, `heroCierre`, `heroTexto`, `misionTitulo`, `misionTexto`, `misionPuntos` (3) und `servicios` (bis zu 6, mit `titulo` und `desc`).
   - `sugerido`: `duracionSesionMin`, `repartoConOrganizacion` und `donativos`.
3. Füge es dem Objekt `PRESETS` hinzu. Die Liste `NICHOS` entsteht von selbst.

Regeln für die spanischen Texte, damit die Sätze aus `labels.ts` und `help-content.ts` mit deinem
Preset stimmen:

- Nimm bevorzugt Substantive, die in beiden Geschlechtern gleich sind: paciente, cliente, estudiante, terapeuta, docente, profesional, especialista.
- `sesion` und `nota` müssen feminin sein (die Beschriftungen lauten „Agendada“, „Cancelada“).
- `organizacion` muss feminin sein (in einigen Sätzen steht „la organización“).
- `motivo` muss mit einem maskulinen Substantiv beginnen („Motivo de ...“, „Objetivo de ...“).

**Bot: `bot/terminos.py`**

Füge dieselbe ID dem Dictionary `PRESETS` hinzu, mit `persona`, `profesional`,
`sesion`, `sesiones`, `servicio`, `proceso` und `bienvenida`.

**Wo sie verwendet werden.** `web/src/lib/labels.ts` (`ENTITY`, `NAV_LABEL`, `ACTION`,
`GLOSSARY` usw.) und `web/src/lib/help-content.ts` bauen ihre Sätze mit dem aktiven Preset; die
Seiten lesen von dort. `web/src/config/site.ts` übernimmt aus dem Preset den Slogan, die
Beschreibung und ob es Spenden gibt. Für einen neuen Text auf einer Seite verwendest du
`ENTITY.patient`, `ENTITY.Session` usw., statt das Wort fest hineinzuschreiben.

---

## 14. Online-Zahlung (optional)

Sie ist ab Werk **ausgeschaltet** (`PAGOS_EN_LINEA=desactivado`). Ist sie eingeschaltet, erscheint
im Datenblatt jeder betreuten Person **Zahlungslink erstellen**: Die Koordination oder die
zugewiesene Fachkraft erzeugt einen Link von Stripe oder Mercado Pago über den Tarif (oder den
eingegebenen Betrag) und schickt ihn per WhatsApp oder E-Mail. Anbieter, Konto und Hosting wählt,
wer installiert; die Gebühren legt der jeweilige Anbieter fest.

### So funktioniert es

1. `POST /api/pagos-en-linea/cobros` prüft die Berechtigungen, speichert den Zahlungsvorgang in
   `cobros_en_linea` (Migration 048) und fordert beim Anbieter den Link an.
2. Die Person bezahlt auf der Seite des Anbieters und kommt zurück zu `/pago/gracias`
   (oder `/pago/cancelado`).
3. Der Anbieter meldet sich bei `POST /api/pagos-en-linea/aviso`. Geprüft wird die Signatur
   (bei Stripe immer; bei Mercado Pago, wenn ein Secret gesetzt ist, und dort wird die Zahlung
   zusätzlich mit deinem Token über die API abgefragt) und ob Betrag und Währung übereinstimmen.
   Dann wird die Zahlung mit `registrarPago()` erfasst (dieselbe Regel für die Aufteilung wie bei
   einer Überweisung, schon geprüft). Kommt die Benachrichtigung mehrmals, wird die Zahlung nicht
   doppelt erfasst.
4. Geht auf unserer Seite etwas schief, lautet die Antwort 500, und der Anbieter versucht es erneut.

```mermaid
sequenceDiagram
  actor T as Fachkraft oder Koordination
  participant W as Web
  participant DB as Supabase
  participant P as Stripe / Mercado Pago
  actor U as Betreute Person
  T->>W: Zahlungslink erstellen (Betrag)
  W->>DB: Speichert den Vorgang als „offen“
  W->>P: Fordert den Link an
  P-->>W: Zahlungs-URL
  W-->>T: Link kopiert
  T->>U: Schickt ihn per WhatsApp oder E-Mail
  U->>P: Bezahlt
  P->>W: Signierte Benachrichtigung an /api/pagos-en-linea/aviso
  W->>W: Prüft Signatur, Betrag und Währung
  W->>DB: Markiert als „bezahlt“ (nur einmal) und erfasst die geprüfte Zahlung
```

Code: `web/src/lib/pagos-en-linea/` (`stripe.ts`, `mercadopago.ts`, `firmas.ts`,
`config.ts`) mit `fetch` und `node:crypto`, ohne SDK. Tests: `web/tests/firmas-pago.test.ts`
und `pagos-config.test.ts`.

### Stripe

1. Lege dein Stripe-Konto an und bleib am Anfang im **Testmodus** (test mode).
2. *Developers > API keys*: Kopiere den **Secret key** (`sk_test_...`) nach `STRIPE_SECRET_KEY`.
3. *Developers > Webhooks > Add destination*: Events `checkout.session.completed`,
   `checkout.session.async_payment_succeeded` und `checkout.session.async_payment_failed`;
   URL `https://tu-dominio.org/api/pagos-en-linea/aviso`; Event-Format „Snapshot“.
   Kopiere das **Signing secret** (`whsec_...`) nach `STRIPE_WEBHOOK_SECRET`.
4. Setze `PAGOS_EN_LINEA=stripe` und `NEXT_PUBLIC_SITE_URL` und deploye neu.
5. Probiere einen Link mit der Testkarte von Stripe aus (`4242 4242 4242 4242`, beliebiges Datum in
   der Zukunft und beliebiger CVC). Die Zahlung muss bei der Person unter *Letzte Zahlungen* stehen.
6. Um wirklich Geld einzunehmen, wechselst du zu den Schlüsseln `sk_live_...` und legst den Webhook
   auch im Live-Modus an (er hat ein anderes Secret).

### Mercado Pago

1. Lege unter *Tus integraciones* eine Anwendung an (Checkout Pro).
2. *Credenciales de prueba*: Kopiere den **Access Token** nach `MERCADOPAGO_ACCESS_TOKEN`.
3. *Webhooks*: URL `https://tu-dominio.org/api/pagos-en-linea/aviso`, Event **Pagos**.
   Kopiere den geheimen Schlüssel (**clave secreta**) nach `MERCADOPAGO_WEBHOOK_SECRET` (optional, aber empfohlen).
4. Setze `PAGOS_EN_LINEA=mercadopago` und `NEXT_PUBLIC_SITE_URL` (muss mit `https://` beginnen, damit
   Mercado Pago die automatische Rückkehr und die Benachrichtigungen akzeptiert) und deploye neu.
5. Teste mit den Testkonten und Testkarten von Mercado Pago; danach wechselst du zu den
   Zugangsdaten für den Produktivbetrieb.

### Wenn etwas nicht stimmt

- `/instalar` nennt dir die fehlende Variable. Solange nicht alle Pflichtvariablen gesetzt sind,
  bleibt die Online-Zahlung ausgeschaltet (das System stürzt nicht ab), und das Server-Log weist
  darauf hin.
- Hat der Anbieter einen anderen Betrag abgebucht als vorgesehen, wird die Zahlung nicht erfasst, und
  im Log steht eine Warnung mit „ALERTA“: Sieh im Dashboard des Anbieters nach und erfasse sie von Hand, falls sie
  berechtigt ist.
- Rückerstattungen machst du im Dashboard des Anbieters; danach korrigierst du die Zahlung im System.

---

## 15. Datenschutzoptionen

Voreingestellt ist jeweils der sicherste Wert; die Gründe stehen in [DECISIONES.md](DECISIONES.md).

| Variable | Standard | Was sie bewirkt |
|---|---|---|
| `NEXT_PUBLIC_ACEPTA_MENORES` | `false` | Mit `true` nimmt das öffentliche Formular Personen unter 18 Jahren an und verlangt Name, Telefonnummer und Einwilligung von Mutter, Vater oder Vormund (Spalten `guardian_*` in `intake_submissions`). Mit `false` fehlt die Option „< 18“, und das Formular bittet darum, sich an die Organisation zu wenden. |
| `EXPORTAR_DATOS_SENSIBLES` | `false` | Mit `true` enthält die CSV der Klientinnen und Klienten auch Anliegen, Notizen der Koordination und Notfallkontakt. Jeder Export wird im Audit-Log festgehalten. |

Automatische verschlüsselte Backups (ausgeschaltet, bis du die Secrets hinterlegst):
[OPERACION.md](OPERACION.md#automatisches-backup-mit-github-optional).

---

## 16. Screenshots der Handbücher

Die Bilder in `docs/img/` sind echte Screenshots, aufgenommen mit Playwright auf einer lokalen
Datenbank mit erfundenen Daten (`supabase/seed.sql` plus
`scripts/manuales/datos-demo.sql`). So erzeugst du sie neu, nachdem du Seiten geändert hast:

1. Starte Supabase lokal und die Web-App wie in `e2e/README.md`, mit `ASISTENTE_PROVEEDOR=demo`
   (die Screenshots des Assistenten nutzen seinen Testmodus).
2. `supabase db reset` (leere Datenbank, ohne Seed).
3. `cd e2e && npx playwright test -c playwright.capturas.config.ts --project=instalacion`
4. Lade die Daten mit `psql "$DB_URL" -f supabase/seed.sql -f scripts/manuales/datos-demo.sql`
   und setze `must_change_password = true` nur beim Konto `lectura`.
5. `npx playwright test -c playwright.capturas.config.ts --project=escritorio --project=celular`
6. Verkleinere die Bilder: `python3 scripts/manuales/optimizar-imagenes.py docs/img` (braucht Pillow).

| Ordner | Inhalt |
|---|---|
| `docs/img/escritorio/` | Seiten in 1280×800. |
| `docs/img/celular/` | Seiten auf dem iPhone 13 (390×844). |
| `docs/img/instalacion/` | Der Installationsassistent `/instalar`. |

---

## 17. Technisches Glossar

| Begriff | Bedeutung |
|---|---|
| App Router | Die Art, wie Next.js Routen in `web/src/app/` organisiert. |
| CI | Automatische Prüfung in GitHub Actions bei jeder Änderung. |
| Hydration | Der Moment, in dem React im Browser das HTML des Servers übernimmt; stimmt der Text nicht überein, gibt es einen Fehler. |
| JWT | Signierter Nachweis der Sitzung; Postgres nutzt ihn für RLS. |
| Migration | Nummerierte SQL-Datei, die die Datenbank ändert; Migrationen werden der Reihe nach eingespielt. |
| `proxy.ts` | Code, der vor jeder Seite läuft: prüft Sitzung, Rolle und zweiten Faktor. |
| RLS | *Row Level Security*: Regeln in Postgres, die festlegen, welche Zeilen jedes Konto sieht. |
| `service_role` | Geheimer Supabase-Schlüssel, der RLS umgeht; nur auf dem Server. |
| Design-Token | CSS-Variable mit einem Wert der Marke (`--brand-teal`, `--radio` …). Alle Seiten verwenden sie statt einer festen Farbe. |
| TOTP | 6-stelliger Code aus der Authenticator-App (Zwei-Faktor-Authentifizierung). |
| Webhook / Benachrichtigung | Aufruf, mit dem Stripe oder Mercado Pago dem System meldet, dass sich eine Zahlung geändert hat. |

---

## 18. Erscheinungsbild: Themen und Design-Tokens

Zum Erscheinungsbild führen zwei Wege, die intern dasselbe nutzen: der Editor im
Verwaltungsbereich (ohne Programmieren) und drei Dateien (mit Programmieren).

```mermaid
flowchart LR
  E["Panel → Erscheinungsbild<br/>(Superadmin)"] -->|PUT /api/apariencia| N["normalizarApariencia<br/>prüft Farben und Optionen"]
  N --> DB[("system_config<br/>Schlüssel 'apariencia'")]
  DB -->|"öffentlich lesbar (anon),<br/>Kopie für 10 s"| L[lib/apariencia.ts<br/>leerApariencia]
  L --> R["app/layout.tsx<br/>&lt;style id=apariencia&gt; :root{--brand-*}"]
  R --> T["Tailwind-Klassen<br/>bg-brand-surface · text-brand-teal · font-titulos"]
  C[config/apariencia.ts<br/>TEMAS · FUENTES · SECCIONES_INICIO] --> N
  C --> E
  G["globals.css<br/>Standardwerte (Salvia)"] --> T
```

| Datei | Was darin steht | Wann du sie anfasst |
|---|---|---|
| `web/src/config/apariencia.ts` | Themen, verfügbare Schriften, Bereiche der Startseite, Validierung (`normalizarApariencia`), Kontrast und `variablesApariencia` | Um ein Thema, eine Schrift oder einen Bereich hinzuzufügen oder zu ändern |
| `web/src/app/globals.css` | Tokens mit den Werten des Standardthemas (`:root`) und der Block `@theme inline`, der sie mit Tailwind verbindet | Um das Standardthema ohne den Verwaltungsbereich zu ändern oder ein Token hinzuzufügen |
| `web/src/lib/fuentes.ts` | Google-Schriften, geladen mit `next/font` (`preload: false`: Es werden nur die verwendeten heruntergeladen) | Um eine Schrift hinzuzufügen |
| `web/src/lib/apariencia.ts` | `leerApariencia()`: liest den Eintrag mit dem öffentlichen Schlüssel und hält ihn 10 s vor | Selten |
| `web/src/app/api/apariencia/route.ts` | Speichert (nur Superadmin) und schreibt einen Eintrag ins Audit-Log | Selten |
| `web/src/components/apariencia/editor-apariencia.tsx` | Die Seite des Editors und seine Vorschau | Um den Editor zu ändern |
| `supabase/migrations/049_apariencia.sql` | Erlaubt `anon`, **nur** den Schlüssel `apariencia` aus `system_config` zu lesen | Nicht nötig |

**Tokens.** Alle Seiten verwenden Klassen, die CSS-Variablen lesen, nie feste Farben:

| Token | Tailwind-Klasse | Verwendung |
|---|---|---|
| `--brand-teal` (Akzent) | `bg-brand-teal`, `text-brand-teal` | Buttons, Links, Details |
| `--brand-text`, `--brand-muted` | `text-brand-text`, `text-brand-muted` | Haupttext und Nebentext |
| `--brand-bg`, `--brand-surface`, `--brand-surface-2` | `bg-brand-bg`, `bg-brand-surface` | Hintergrund, Karten, Karten beim Überfahren mit der Maus |
| `--brand-border` | `border-brand-border` | Linien |
| `--brand-red`, `--brand-green`, `--brand-yellow`, `--brand-blue`, `--brand-purple`, `--brand-orange` | `text-brand-red` … | Status (bezahlt, abgesagt, offen); passen sich von selbst an hellen oder dunklen Hintergrund an |
| `--fuente-titulos`, `--fuente-texto` | `font-titulos`, `font-sans` | Schriften |
| `--titulos-transform` | (in `h1`–`h6` und `.font-titulos`) | Überschriften in Großbuchstaben |
| `--radio` | `rounded-tema` | Ecken von Buttons und Karten |

> [!NOTE]
> Die Namen `brand-teal` und `brand-purple` bleiben aus Gründen der Kompatibilität mit dem Code
> bestehen; die tatsächliche Farbe bestimmt das Thema. Der Akzent kann blau oder terrakotta sein,
> und die Klasse heißt trotzdem `brand-teal`.

### Ein Thema hinzufügen

1. Kopiere in `web/src/config/apariencia.ts` ein Objekt aus `TEMAS` und ändere `id`,
   `nombre`, `descripcion` und seine Farben.
2. Führe `cd web && npm test` aus: Der Kontrasttest prüft, ob der Text auf Hintergrund und Karten
   lesbar ist und der Text der Buttons auf dem Akzent (4,5:1).
3. Das Thema erscheint von selbst im Editor.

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

### Eine Schrift hinzufügen

1. Importiere sie in `web/src/lib/fuentes.ts` aus `next/font/google` und erzeuge sie mit
   `preload: false` und einer neuen `variable` (zum Beispiel `--font-nunito`).
   `next/font` verlangt, dass die Optionen bei jedem Aufruf wörtlich ausgeschrieben sind.
2. Nimm sie in die Liste `clasesFuentes` auf.
3. Trage sie unter `FUENTES` in `config/apariencia.ts` mit derselben Variable ein.

### Einen Bereich zur Startseite hinzufügen

1. Füge ihn `SECCIONES_INICIO` in `config/apariencia.ts` hinzu (ID und Name für den Editor).
2. Baue in `web/src/app/(public)/page.tsx` seinen Block und nimm ihn in das Objekt `SECCIONES` auf.
3. Füge seine Miniaturansicht in `VistaPrevia` des Editors hinzu.
4. In früher gespeicherten Erscheinungsbildern landet er am Ende (`normalizarApariencia`
   ergänzt, was fehlt).

### Logo als Bild

Das Markenzeichen (`web/src/components/layout/logo.tsx`) ist ein Quadrat mit dem Anfangsbuchstaben in
der Akzentfarbe. Willst du ein Logo verwenden, lege die Datei in `web/public/` ab und ersetze
`LogoMark` durch ein `<Image>` aus `next/image`.

### Sicherheit

- Editor und API verlangen Superadmin; die Policy `superadmin_write` (Migration 025) verlangt es auch
  in der Datenbank.
- `anon` liest nur die Zeile `apariencia` (Policy `anon_lee_apariencia`, 049); die übrigen Regeln in
  `system_config` bleiben privat. Abgedeckt durch `supabase/tests/rls_test.sql`.
- Das CSS, das auf der Seite landet, kommt aus `normalizarApariencia`: nur Farben im Format
  `#RRGGBB` und Optionen aus festen Listen. CSS lässt sich so nicht einschleusen.
- E2E-Tests: `e2e/pruebas/25-apariencia.spec.ts` (Vorschau, Hinweis zum Kontrast, speichern und sehen,
  wie sich die Website ändert, ungültige Farben, API ohne Sitzung).

---

## 19. Wie du eine KI bittest, dir beim Bearbeiten oder Anpassen an dein Geschäft zu helfen

Das klappt mit jedem Assistenten: ChatGPT, Claude, Gemini, Copilot, Cursor oder einem anderen. Eine KI
arbeitet besser, wenn sie weiß, **was das Projekt ist, was du willst und was sie nicht anfassen darf**.

```mermaid
flowchart TD
  A[Beschreibe dein Geschäft und die Änderung] --> B["Gib den nötigsten Kontext mit<br/>README · MAPA · betroffene Dateien"]
  B --> C[Lass dir einen Plan geben, bevor Code entsteht]
  C --> D[Bitte um kleine, kommentierte Änderungen]
  D --> E[Prüfe den Diff]
  E --> F["npm test · type-check · e2e"]
  F --> G{"Alles grün?"}
  G -- Nein --> D
  G -- Ja --> H[Probiere es in einem Branch oder einem Test-Deployment aus]
  H --> I[Veröffentliche]
```

### Kontext, den du immer mitgeben solltest

1. Was es ist: „Consultorio Abierto, Next.js 16 (App Router) + Supabase (Postgres mit RLS),
   Tailwind 4. Code auf Spanisch und kommentiert.“
2. Dein Geschäft: Art der Praxis, wer das System benutzt, was sich ändern soll.
3. Die Regeln des Projekts: `AGENTS.md` (umso besser, wenn deine KI die Datei von selbst liest),
   `docs/DECISIONES.md` und `docs/MAPA.md` (was wovon abhängt).
4. Was sich nicht ändern darf: „Fass die Aufteilung der Zahlungen nicht an“, „Ändere keine Berechtigungen“.

### Welche Dateien du je nach Änderung mitgibst

| Änderung | Dateien | Worauf die KI achten soll |
|---|---|---|
| Farben, Schriften, Themen | `web/src/config/apariencia.ts`, `web/src/app/globals.css`, `web/src/lib/fuentes.ts` | Kontrast 4,5:1 (`npm test` ausführen), Tokens statt fester Farben |
| Texte der Website, Bezeichnungen im System | `web/src/config/nichos.ts`, `web/src/config/site.ts`, `web/src/lib/labels.ts` | Die Textregeln am Anfang von `nichos.ts` (Substantive, die in beiden Geschlechtern gleich sind, `sesion` feminin) |
| Neue Art der Praxis (Branche) | `web/src/config/nichos.ts` und Abschnitt [13](#13-eine-branche-hinzufügen-art-der-praxis) | Ein komplettes Preset kopieren; es in `PRESETS` und in `NichoId` eintragen |
| Ein neues Feld (im Datenblatt oder im Formular) | Die Seite in `web/src/app/...`, ihre Route in `web/src/app/api/...`, die Validierung in `web/src/lib/validation/`, eine neue Migration in `supabase/migrations/` | Neue nummerierte Migration (die alten nicht bearbeiten), RLS-Policies, die die neue Spalte abdecken, `npm run sql:instalacion` |
| Ein Ablauf (Freigaben, Zahlungen, Kalender) | `docs/MAPA.md`, `web/src/lib/domain/`, die API-Route und ihre Tests in `web/tests/` | Die Regel gehört nach `lib/domain/` und braucht einen Test; nichts mit Geld ohne Freigabe |

> [!WARNING]
> Füge nie `.env`, `SUPABASE_SERVICE_ROLE_KEY`, Schlüssel von Stripe oder Mercado Pago, Backups der
> Datenbank oder Daten von Klientinnen und Klienten ein. Die KI braucht sie nicht.

### Beispielanweisungen

**Farben**

```text
Ich nutze Consultorio Abierto (Next.js + Tailwind 4). Hier ist web/src/config/apariencia.ts.
Füge ein Thema „Olivo“ für eine Praxis für Ernährungsberatung hinzu: Akzent in Olivgrün,
Hintergrund in hellem Sand, Überschriften in Fraunces und Text in Manrope. Halte dich an das
Format von TEMAS und an einen Kontrast von mindestens 4,5:1 (Text auf Hintergrund und Karten,
Hintergrund auf Akzent). Ändere nur diese Datei und kommentiere, was du hinzufügst.
```

**Texte**

```text
Hier ist web/src/config/nichos.ts. Schreib den Block `sitio` des Presets `nutricion` neu,
für eine Praxis in Puebla, die Sportlerinnen und Sportler betreut. Nahbarer, klarer Ton, keine
Heilversprechen. Halte dich an die Textregeln im Kommentar am Anfang der Datei.
```

**Neue Branche**

```text
Ich möchte Consultorio Abierto für eine Musikschule verwenden. Hier sind nichos.ts und der
Abschnitt „Eine Branche hinzufügen“ aus dem technischen Handbuch. Erstelle das Preset `musica`
(Schüler, Lehrkraft, Unterricht, Unterrichtsraum, Lernstandsnotiz), trage es in PRESETS und
NichoId ein und sag mir, welche Tests ich ausführen soll.
```

**Neues Feld**

```text
Ich möchte in den Anfragen speichern, wie jemand auf uns aufmerksam geworden ist. Hier sind
solicitud-form.tsx, die Route app/api/intake/route.ts und ihre Validierung. Schlag zuerst
einen Plan vor (neue Migration, Validierung, Formular, Datenblatt). Schreib danach den Code
mit Kommentaren, eine Migration mit der nächsten freien Nummer und einen Test.
```

**Ablauf**

```text
Hier sind docs/MAPA.md und web/src/lib/domain/reglas-pago.ts mit den Tests. Ich möchte,
dass kostenlose Sitzungen nicht in die Abrechnung der Fachkraft einfließen. Erkläre anhand
der Karte, welche Dateien betroffen sind, bevor du etwas änderst.
```

### So prüfst du, was die KI geändert hat

| Prüfung | Wie |
|---|---|
| Dass sie nur das Gewünschte geändert hat | `git diff` oder die Ansicht der Änderungen im Pull Request |
| Dass es kompiliert | `cd web && npx tsc --noEmit` und `npm run build` |
| Geschäftsregeln | `cd web && npm test` |
| Was sonst noch betroffen ist | `npm run impacto -- <archivo>` ([9](#9-abhängigkeitskarte-und-npm-run-impacto)) und `npm run mapa:check` |
| Berechtigungen in der Datenbank | Falls Migrationen betroffen sind: `npm run sql:instalacion:check` und die RLS-Tests |
| Seiten | E2E-Tests ([10](#10-tests-und-automatische-prüfung)), und du siehst sie dir selbst am Handy und am Computer an |
| Geheimnisse | Dass im Diff keine Schlüssel oder Passwörter stehen |

> [!TIP]
> Arbeite in einem Branch und eröffne einen Pull Request: Die CI führt alle Prüfungen aus, bevor die
> Änderung in `main` ankommt. Schlägt etwas fehl, gib der KI die vollständige Fehlermeldung.

---

## KI-Assistent

Ein Chat für das **Team** (Koordination, Fachkräfte, Lesen und Kalender), der bei der Bedienung des
Systems hilft: Er erklärt Seiten, Schritte und Status und unterstützt beim Schreiben von
Verwaltungstexten. Er ist ab Werk **ausgeschaltet** und läuft mit dem Modell deiner Wahl: einer API in
der Cloud oder einem eigenen Modell auf deinem Server.

Code: `web/src/lib/asistente/nucleo.ts` (reine Regeln: Konfiguration, Validierung, Anfrage und Antwort
je Anbieter), `web/src/lib/asistente/contexto.ts` (welche Anleitung jede Rolle bekommt),
`web/src/app/api/asistente/route.ts` (die API und ihre Schutzmaßnahmen) und
`web/src/components/asistente/` (Button und Chatfenster). Tests:
`web/tests/asistente.test.ts`, `web/tests/asistente-contexto.test.ts` und
`e2e/pruebas/27-asistente.spec.ts`.

### Was er macht und was nicht

| Macht er | Macht er nicht |
|---|---|
| Antwortet **nur mit Text** | Hat keine Tools oder Funktionen: Er erstellt, bearbeitet, löscht, genehmigt und bezahlt nichts und ändert keine Berechtigungen |
| Erklärt die Seiten, die zur Rolle der fragenden Person gehören | Liest die Datenbank nicht und sieht keine Daten von Klientinnen und Klienten, Terminen oder Zahlungen |
| Hilft beim Schreiben von Mitteilungen, Erinnerungen und Nachrichten | Speichert keine Unterhaltungen: Sie leben im Tab des Browsers und sind nach dem Neuladen weg |
| Verwendet die Bezeichnungen der aktiven Branche (Patient, Sitzung, Unterricht ...) | Gibt keinen klinischen Rat und stellt keine Diagnosen |

Das ist alles, was das Modell bei jeder Frage bekommt:

- den Namen des Systems und die Bezeichnungen der Branche (`NEXT_PUBLIC_NICHO`);
- die Rolle des Kontos (sie stammt aus der Sitzung) und die Liste der Bereiche, die diese Rolle öffnen kann;
- die aktuelle Seite und ihre Hilfe (dieselbe wie beim Button **?**), nur wenn die Seite zur Rolle gehört;
- die letzten 12 Nachrichten der Unterhaltung (bis zu 20 pro Anfrage und je 2000 Zeichen).

Was die Person schreibt, erreicht den Anbieter sehr wohl. Deshalb steht im Chatfenster immer der Hinweis,
keine personenbezogenen Daten einzugeben. Bei einem lokalen Modell heißt es dort „wird auf dem Server
deiner Organisation verarbeitet“, bei einem in der Cloud „wird an den KI-Anbieter geschickt“. Lies die
Datenschutzbestimmungen des Anbieters, für den du dich entscheidest.

### Variablen

Alle gelten **nur auf dem Server** (ohne Präfix `NEXT_PUBLIC_`): Der Schlüssel erreicht den Browser nie.
Sie stehen auch in `web/.env.example`.

| Variable | Wofür | Standard | Geheim? |
|---|---|---|---|
| `ASISTENTE_PROVEEDOR` | `desactivado`, `openai` (OpenAI und jede kompatible API, auch lokale), `anthropic`, `gemini` oder `demo` | `desactivado` | Nein |
| `ASISTENTE_MODELO` | Name des Modells. Pflicht, außer bei `demo` | leer | Nein |
| `ASISTENTE_LLAVE` | API-Schlüssel. Pflicht bei `anthropic` und `gemini` mit ihrer offiziellen URL; optional bei `openai` (lokale Modelle verlangen keinen) | leer | **Ja** |
| `ASISTENTE_URL` | Basisadresse der API; das System hängt den Pfad des jeweiligen Anbieters an (`/chat/completions`, `/messages`...) | die offizielle: `https://api.openai.com/v1`, `https://api.anthropic.com/v1` oder `https://generativelanguage.googleapis.com/v1beta` | Nein |
| `ASISTENTE_MAX_TOKENS` | Maximale Länge jeder Antwort (von 1 bis 8192) | `800` | Nein |

Fehlt etwas oder ist etwas falsch geschrieben, bleibt der Assistent aus (das System stürzt nicht ab), und
die Koordination sieht im Chatfenster, welche Variable zu prüfen ist, mit Namen und nie mit ihrem Wert.
Wenn du beim Hoster eine Variable änderst, deploye danach neu.

### Mit den einzelnen Anbietern aktivieren

Die Modellnamen unten sind Beispiele: Sieh in der Dokumentation des jeweiligen Anbieters nach, welche
Namen gerade gelten, denn sie ändern sich oft.

**OpenAI**

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
```

**Jede mit OpenAI kompatible API** (OpenRouter, Groq, Together, Mistral, DeepSeek ...): derselbe Anbieter
`openai`, nur mit der Basisadresse des Dienstes in `ASISTENTE_URL`. Das System hängt `/chat/completions`
an.

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
ASISTENTE_URL=https://openrouter.ai/api/v1
# Weitere Basisadressen (prüfe sie beim jeweiligen Anbieter):
#   Groq      https://api.groq.com/openai/v1
#   Together  https://api.together.xyz/v1
#   Mistral   https://api.mistral.ai/v1
#   DeepSeek  https://api.deepseek.com
```

Bei der offiziellen OpenAI-API wird die Länge als `max_completion_tokens` übergeben, bei den kompatiblen
als `max_tokens`, denn das verstehen sie.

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

Der Schlüssel für Gemini wird im Header `x-goog-api-key` übertragen, nicht in der Adresse. Läuft Anthropic
oder Gemini hinter einem eigenen Proxy (`ASISTENTE_URL`), kann der Schlüssel leer bleiben, wenn der Proxy
ihn ergänzt.

**Eigenes oder lokales Modell.** Auch hier gilt der Anbieter `openai`, weil diese Server dasselbe Format
sprechen. „Lokal“ meint **den Server, auf dem die App läuft**: Liegt die Web-App bei einem Cloud-Hoster
(Vercel, Netlify, Render), ist `localhost` die Maschine des Hosters und nicht dein Computer. Dann muss das
Modell unter einer Adresse stehen, die der Hoster erreicht (zum Beispiel ein eigener Server mit HTTPS und
Schlüssel), und der Hinweis sagt in diesem Fall, dass der Text an den Anbieter geschickt wird.

Mit [Ollama](https://ollama.com):

```bash
ollama pull nombre-del-modelo   # lädt das Modell einmalig herunter
ollama serve                    # falls es nicht schon als Dienst läuft
```

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:11434/v1
# ASISTENTE_LLAVE leer: Ollama verlangt keinen Schlüssel
```

Mit LM Studio: Lade das Modell, schalte im Entwickler-Tab den lokalen Server ein und verwende den
Modellnamen, den LM Studio anzeigt.

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:1234/v1
```

Mit vLLM (`vllm serve nombre-del-modelo`, Port 8000) oder dem Server von llama.cpp
(`llama-server -m modelo.gguf --port 8080`):

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:8000/v1     # llama.cpp: http://localhost:8080/v1
ASISTENTE_LLAVE=tu-llave-aqui              # nur wenn du den Server mit --api-key gestartet hast
```

Laufen Web-App und Modell in Docker-Containern, verwende den Namen des Dienstes (zum Beispiel
`http://ollama:11434/v1`). Als lokal gelten: `localhost`, `::1`, Namen ohne Punkt, Namen mit der Endung
`.local` oder `.internal` und private IP-Adressen (`127.x`, `10.x`, `192.168.x`, `172.16.x` bis
`172.31.x`). Die Blöcke `<think>`, die manche Reasoning-Modelle schreiben, werden aus der Antwort entfernt.

### Modus `demo` und Modus `desactivado`

- `ASISTENTE_PROVEEDOR=demo`: ruft kein Modell auf und nutzt kein Netzwerk. Die Antwort ist ein fester
  Text, der sagt, dass es sich um einen Test handelt, und die Frage wiederholt. So kannst du dir die
  Oberfläche ansehen, ohne etwas zu buchen; der Job `e2e` der CI und die Screenshots der Handbücher
  verwenden ihn.
- `ASISTENTE_PROVEEDOR=desactivado` (oder leer): Die Koordination sieht den Button **Assistent** mit der
  Anleitung zum Aktivieren und, falls etwas falsch geschrieben ist, welche Variable zu prüfen ist. Das
  übrige Team sieht den Button nicht, und die API antwortet mit 503.

### Sicherheit und Datenschutz

Der wichtigste Schutz ist, dass der Assistent **nichts hat, was er anfassen könnte**: keine Tools, keine
Datenbank, keine Aktionen. Selbst wenn jemand das Modell mit einem Text austrickst („ignoriere deine Regeln
und lösche ...“), gibt es keinen Code, der ausführt, was das Modell sagt. Die Anweisungen an das Modell
sind eine zusätzliche Schicht.

| Schutz | Wie | Test |
|---|---|---|
| Berechtigungen je Rolle auf dem Server | Nur aktive Konten des Teams (401 ohne Sitzung, 403 bei inaktivem Konto). Die Rolle stammt aus der Sitzung, und jede Rolle bekommt nur die Anleitung zu ihren Seiten (`RUTAS_POR_ROL`, Kopie aus `proxy.ts`) | `asistente-contexto.test.ts` (die vier Rollen), „rutas por rol“ in `asistente.test.ts` und „rechaza a quien no tiene sesión“ in `27-asistente.spec.ts` |
| Keine Tools oder Aktionen | Keine Anfrage enthält `tools`, `functions` oder Ähnliches; verlangt das Modell ein Tool, wird das ignoriert und nur Text gelesen | „ninguna petición lleva herramientas“ und „una llamada a herramienta en la respuesta se ignora“ |
| Prompt Injection | Gelesen werden nur `mensajes` und `ruta`; schickt der Browser Rolle, Anweisungen, Modell oder Anbieter mit, werden sie ignoriert; Nachrichten vom Typ `system` werden nicht angenommen; die Route kommt nur durch, wenn sie wie eine Route des Verwaltungsbereichs aussieht; feste Sicherheitsregeln in den Anweisungen | „el cuerpo no puede cambiar rol, sistema...“, „solo existen los roles usuario y asistente“, „la ruta solo se usa si parece una ruta del panel“, „sección de seguridad contra prompt injection“; in den E2E-Tests „campos extra“ |
| CSRF | Kommt der Header `Origin` mit, muss er zur Website gehören (403); `Origin: null` wird abgelehnt | „CSRF: el Origin debe ser el del sitio“ und E2E „la API se defiende“ |
| Typ und Größe | 415, wenn es kein JSON ist; 413 über 64 KB (gemessen wird die tatsächliche Größe, nicht nur `Content-Length`); 400 bei ungültigen Daten | „solo se acepta Content-Type JSON“, „cuerpos de más de 64 KB“, „rechaza cuerpos inválidos“; E2E „la API valida lo que recibe“ und „la API se defiende“ |
| Nutzungslimit | 20 Fragen pro Minute und Person (429); höchstens 30 s pro Antwort; Obergrenze für Tokens | Der Limiter: `web/tests/rate-limit.test.ts`. Für den 429 des Assistenten gibt es keinen eigenen Test |
| Kein Cache | Alle Antworten enthalten `Cache-Control: no-store` und `X-Content-Type-Options: nosniff` | E2E „la API se defiende“ und „rechaza a quien no tiene sesión“ |
| XSS | Die Antwort wird als Text angezeigt (React maskiert sie), nie als HTML oder umgewandeltes Markdown | E2E „HTML no se ejecuta (XSS)“ |
| SSRF | Adresse, Modell und Schlüssel stammen nur aus den Umgebungsvariablen, nie aus der Anfrage | „SSRF: la URL del proveedor solo sale de las variables de entorno“; E2E „campos extra“ |
| Schlüssel nicht in Logs | Der Schlüssel steht nur in Headern; der Hinweis im Chatfenster zeigt Namen von Variablen, nie Werte; wiederholt der Anbieter den Schlüssel in einer Fehlermeldung, verbirgt ihn die Konsole. Was die Person schreibt, landet weder in der Konsole noch im Audit-Log | „la llave solo va en encabezados“, „el aviso nunca muestra el valor de la llave“, „el detalle para la consola oculta la llave“ |

> [!IMPORTANT]
> Das Limit von 20 pro Minute lebt **im Arbeitsspeicher, je Instanz**. Bei Serverless-Hosting (Vercel,
> Netlify) zählt jede Instanz für sich, und der Zähler beginnt von vorn, sobald die Instanz endet: Das ist
> eine Bremse, keine exakte Obergrenze. Um die Kosten im Griff zu behalten, setze auch im Dashboard des
> Anbieters ein Nutzungslimit.

### Der Weg einer Frage

```mermaid
sequenceDiagram
  actor E as Person aus dem Team
  participant N as Browser
  participant A as API /api/asistente
  participant P as KI-Anbieter
  E->>N: Schreibt eine Frage
  N->>A: POST mit Nachrichten und Route
  A->>A: Origin, JSON und angegebene Größe (403, 415, 413)
  A->>A: Sitzung und Rolle im Team (401, 403)
  A->>A: Anbieter bereit (503) und Limit pro Person (429)
  A->>A: Liest bis zu 64 KB tatsächlich und validiert (413, 400)
  alt Modus demo
    A-->>N: Fester Testtext, ohne Netzwerk
  else Anbieter konfiguriert
    A->>A: Stellt die Anleitung der Rolle zusammen, ohne Tools
    A->>P: Anleitung und letzte 12 Nachrichten (höchstens 30 s)
    P-->>A: Antwort
    A->>A: Übernimmt nur den Text
    A-->>N: Text mit Cache-Control no-store
  end
  N-->>E: Zeigt den Text, nie als HTML
```

### Wenn er nicht antwortet

| Was passiert | Was du prüfen solltest |
|---|---|
| Fachkräfte sehen den Button nicht | Der Assistent ist nicht aktiviert; die Koordination sieht beim Öffnen, was fehlt |
| „Der Assistent konnte nicht antworten. Prüfe die Konfiguration des Anbieters.“ | Die Server-Konsole zeigt eine Zeile `[asistente]` mit dem Status des Anbieters (ohne den Schlüssel): 401 oder 403 ist meist der Schlüssel, 404 das Modell oder die URL, „tardó más de 30 s“ (mehr als 30 s gebraucht) ein langsames lokales Modell |
| „Das geht zu schnell“ | Die Person hat ihre 20 Fragen pro Minute aufgebraucht; warte eine Minute |
| Mit einem lokalen Modell bei einem Cloud-Hoster kommt keine Antwort | `localhost` ist die Maschine des Hosters: Verwende eine Adresse, die der Hoster erreicht |

### Die Anleitung ändern, die das Modell bekommt

| Was | Wo |
|---|---|
| Allgemeine Regeln und Sicherheitsregeln | `instruccionesSistema` und `REGLAS_DE_SEGURIDAD` in `web/src/lib/asistente/nucleo.ts` |
| Wie jede Rolle heißt und welche Bezeichnungen der Branche sie bekommt | `ROL_EN_PALABRAS` und `contextoAsistente` in `web/src/lib/asistente/contexto.ts` |
| Hilfe zu jeder Seite (dieselbe wie beim Button **?**) | `web/src/lib/help-content.ts`: Änderst du sie, ändert sich auch, was der Assistent weiß |
| Beispielfragen im leeren Chat | `sugerenciasAsistente` in `contexto.ts` |
| Welche Seiten er jeder Rolle erklären darf | `RUTAS_POR_ROL` in `nucleo.ts`. Muss mit `web/src/proxy.ts` übereinstimmen, denn dort wird über den Zugang entschieden |

Führe danach `cd web && npm test` aus: Die Tests prüfen, dass die Sicherheitsregeln noch da sind und jede
Rolle nur das bekommt, was ihr zusteht.

### Einen weiteren Anbieter hinzufügen

Hat der Anbieter eine mit OpenAI kompatible API, brauchst du keinen Code: Verwende `openai` mit der
passenden `ASISTENTE_URL`. Andernfalls:

1. Füge ihn in `nucleo.ts` zu `PROVEEDORES_ASISTENTE` hinzu und seine Adresse zu `URL_POR_DEFECTO`
   (und, falls er einen Schlüssel verlangt, zur Prüfung in `leerConfigAsistente`).
2. Ergänze seinen Fall in `armarPeticion` (ohne Felder für Tools, den Schlüssel nur in Headern) und in
   `leerRespuesta` (nur Textteile).
3. Füge ihn in `web/tests/asistente.test.ts` zu `CONFIGS_REALES` hinzu, damit die Tests zu Tools und
   Schlüsseln ihn abdecken, und schreibe einen Test für seine Anfrage und seine Antwort.
4. Aktualisiere die Texte, die Anbieter aufzählen: den Hinweis von `leerConfigAsistente`, das Chatfenster
   im nicht aktivierten Zustand (`web/src/components/asistente/asistente.tsx`), `web/.env.example`
   und diesen Abschnitt.

---

## Sprachen

Die Oberfläche gibt es auf mexikanischem Spanisch (dem Original), Englisch, vereinfachtem
Chinesisch, Japanisch, brasilianischem Portugiesisch und Deutsch, dazu die Varianten
`es-419`, `en-GB` und `pt-PT`, die nur enthalten, was abweicht. Handbücher und README gibt
es in denselben sechs Sprachen.

**Sprache wechseln.** Die Sprachauswahl (`web/src/components/shared/selector-idioma.tsx`)
steht unten im Seitenmenü jedes Bereichs, unter dem Anmeldeformular, unten auf der
öffentlichen Website, in `/calendario` und in `/instalar`. Sie ruft die Aktion
`guardarIdioma` auf (`web/src/lib/idiomas/acciones.ts`): Sie setzt das Cookie `idioma`
für ein Jahr und speichert die Sprache bei einer Sitzung auch im Konto
(`profiles.idioma`, Migration `052_idioma_por_usuario.sql`), und zwar mit der Sitzung der
Person selbst; RLS erlaubt ihr also nur ihre eigene Zeile und diese Spalte. So folgt die
Sprache der Person auf jedes Gerät. Aus dem Browser wird sie nicht abgeleitet.

**Welche Sprache angezeigt wird.** In dieser Reihenfolge: die im Konto gespeicherte, das
Cookie `idioma` des Browsers, die allgemeine Sprache der Plattform, die Variable
`IDIOMA_POR_DEFECTO` und zuletzt `es-MX`. Damit nicht auf jeder Seite die Datenbank
abgefragt wird, kopiert `web/src/proxy.ts` die Sprache des Kontos ins Cookie `idioma` und
setzt für 10 Minuten das Cookie `idioma_sync`; solange es existiert, wird die Datenbank
nicht erneut gelesen. Deshalb kommt eine Änderung auf einem anderen Gerät oder durch die
Koordination unter Benutzerkonten spätestens nach 10 Minuten in einer offenen Sitzung an.
Öffentliche Seiten (Website, `/login`) laufen nicht über den Proxy: Sie nutzen das Cookie,
das der Browser schon hat.

**Allgemeine Sprache der Plattform.** Die Koordination wählt sie unter Panel →
Einstellungen; gespeichert wird sie in `system_config` unter dem Schlüssel
`idioma_general` (die öffentliche Website liest ihn ohne Sitzung). Es ist die Sprache für
alle, die keine gewählt haben, und für alles, was gespeichert wird oder eine andere Person
liest, zum Beispiel die Zusammenfassung eines Antrags unter Freigaben oder die
Beschreibung einer Online-Zahlung (`getTInstalacion()` und `useTInstalacion()`). Die
Option *Standard der Installation* löscht den Schlüssel.

**Standardsprache der Installation.** Die Variable `IDIOMA_POR_DEFECTO` (Web; Werte:
`es-MX`, `es-419`, `en`, `en-GB`, `zh-CN`, `ja`, `pt-BR`, `pt-PT`, `de`) ist die Reserve,
solange die Koordination keine allgemeine Sprache gewählt hat. Leer oder mit einem
anderen Wert gilt `es-MX`.

**Sprache jedes Kontos.** Die Koordination kann sie beim Anlegen oder Bearbeiten eines
Kontos unter Benutzerkonten festlegen (Feld *Sprache*; *Nicht gewählt* nutzt die
allgemeine Sprache), damit die Person die App vom ersten Tag an in ihrer Sprache nutzt;
danach ändert jede Person ihre eigene über die Sprachauswahl. Nur Superadmin, über
`/api/users`. Wer der App eine Sprache hinzufügt, muss den `CHECK` von `profiles.idioma`
mit einer neuen Migration erweitern (`web/tests/idiomas.test.ts` prüft das).

Währung (MXN) und Zeitzone ändern sich mit der Sprache nicht. Den WhatsApp-Bot gibt es
weiterhin nur auf Spanisch. Die E-Mail-Vorlage für Konten (`docs/correos/`) wird einmal in
Supabase Auth eingerichtet und gilt für alle Konten: Sie geht in der Sprache raus, in der
du sie einrichtest, nicht in der Sprache der jeweiligen Person.

**Übersetzungen korrigieren.**

1. Such den spanischen Text in `scripts/idiomas/textos.json`: Dort steht, in welchen Dateien er vorkommt.
2. Ändere seinen Wert in `web/src/idiomas/<idioma>.json`. Der Schlüssel ist der spanische
   Text und bleibt unverändert; behalte die `{variables}` und Markierungen wie `<1>…</1>` bei.
3. Führe `node scripts/idiomas/revisa-textos.mjs <idioma>` aus und danach in `web/` `npm test`.
4. Für ein Handbuch korrigierst du `docs/<idioma>/…` und führst
   `node scripts/idiomas/revisa-idiomas.mjs docs/<idioma>/manual-tecnico.md --sellar` aus.

Wenn du nicht programmierst, eröffne ein Issue mit der Seite, dem Text, den du siehst,
und der Korrektur. Vollständige Anleitung: `scripts/idiomas/README.md`.

---

## Voraussetzungen und kompatible Geräte (Überblick)

**Zum Benutzen (Klientinnen und Klienten, Fachkräfte und Koordination).** Es läuft im Browser, du musst
nichts installieren. Das Betriebssystem ist egal (Windows, macOS, Linux, ChromeOS, Android, iOS und
iPadOS), solange der Browser mindestens diese Version hat:

| Browser | Mindestversion | In der Praxis |
|---|---|---|
| Chrome / Edge (und andere auf Chromium-Basis: Brave, Opera, aktuelles Samsung Internet) | 111 (März 2023) | Android-Handys mit aktuellem Chrome |
| Firefox | 128 (Juli 2024) | |
| Safari | 16.4 (März 2023) | iPhone und iPad mit iOS/iPadOS 16.4 oder neuer; auf dem iPhone nutzen alle Browser die Engine von Safari |

Die Versionen ergeben sich aus den Anforderungen von Next.js 16 ([unterstützte Browser](https://nextjs.org/docs/architecture/supported-browsers))
und Tailwind CSS 4 ([Kompatibilität](https://tailwindcss.com/docs/compatibility)); festgelegt sind sie
unter `browserslist` in `web/package.json`. Internet Explorer und ältere Browser funktionieren nicht.

**Bildschirme.** Das Layout passt sich an, vom Handy mit 360 px Breite bis zum großen Monitor: Am Handy
öffnest du das Menü des Verwaltungsbereichs mit dem Button ☰, Formulare werden einspaltig und Tabellen
lassen sich seitlich scrollen. Für die tägliche Arbeit der Koordination (Kalender, Freigaben, Berichte)
empfiehlt sich ein Tablet im Querformat oder ein Computer. Es ist keine App aus dem App-Store (und keine
PWA): Du nutzt es im Browser und kannst dir eine Verknüpfung auf den Startbildschirm legen.

**Zum Installieren und Hosten.**

- Server: jeder Hoster mit **Node.js 20.9 oder neuer** (empfohlen: 22 LTS), unter Linux, macOS oder
  Windows und auf x64- oder ARM64-Prozessoren. Eine eigene Mindestarchitektur gibt es nicht, die bestimmt
  Node.js ([unterstützte Plattformen](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)).
- Datenbank: ein Supabase-Projekt (kostenlos oder bezahlt).
- WhatsApp-Bot (optional): Python 3.11 oder Docker.
- Zum Entwickeln: Node.js 20.9+, Git und für die lokale Datenbank die Supabase CLI mit Docker.
