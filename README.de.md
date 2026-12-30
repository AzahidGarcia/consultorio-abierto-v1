<!-- fuente: README.md 6e6411b19319 -->
# Consultorio Abierto

[Español](README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Português](README.pt-BR.md) · **Deutsch**

> Die App und die Handbücher gibt es jetzt auf Deutsch, nur die Screenshots sind
> noch auf Spanisch. Die Sprache wählst du unten im Seitenmenü oder unten auf der
> Seite; wenn du angemeldet bist, wird sie in deinem Konto gespeichert. Die Koordination
> wählt die allgemeine Sprache der Plattform unter Einstellungen und kann die Sprache
> jedes Kontos unter Benutzerkonten festlegen. Klingt hier etwas schief? Dann eröffne bitte ein Issue mit deinem
> Korrekturvorschlag.

![Ein Behandlungsraum mit zwei Sesseln, daneben der Wochenkalender der Koordination mit Beispieldaten](docs/img/portada.png)

**Das komplette System für Praxen, die mit Terminen arbeiten.** Consultorio
Abierto (spanisch für „offene Praxis“) bringt eine öffentliche Website mit
Anfrageformular, einen gemeinsamen Kalender, Akten, Zahlungen mit Aufteilung
zwischen Organisation und Fachkraft, Freigaben, Dokumente und einen optionalen
WhatsApp-Bot mit. Du installierst es ohne Programmieren, passt es an deine Art
von Praxis an und entscheidest selbst, ob du Online-Zahlung brauchst.

> **In 30 Sekunden.** Was es ist: Kalender, Akten, Zahlungen und Freigaben für Praxen mit
> Terminen, auf Wunsch mit internem KI-Assistenten. Für wen: Organisationen und
> selbstständige Fachkräfte (Psychologie, Ernährungsberatung, Nachhilfe, Coaching ...). So
> installierst du es: Du legst ein kostenloses Projekt bei Supabase an, fügst eine SQL-Datei
> ein und veröffentlichst `web/` bei deinem Hoster ([Installieren](#installieren)). Du
> programmierst oder bist ein KI-Agent? Fang mit [AGENTS.md](AGENTS.md) an (oder mit
> [llms.txt](llms.txt)).

| Koordination: Wochenkalender | Fachkraft: Datenblatt einer Klientin oder eines Klienten |
|---|---|
| ![Kalender der Koordination](docs/img/escritorio/admin-calendario.png) | ![Datenblatt einer Person](docs/img/escritorio/terapeuta-ficha.png) |

> Ein Open-Source-Projekt von [Strivark](https://strivark.com), entwickelt von
> [Azahid García](https://github.com/AzahidGarcia) (MIT-Lizenz). Die Screenshots sind echt und zeigen
> Beispieldaten mit erfundenen Namen, im Modus für gemeindenahe Psychologie.

**Inhalt:** [Für wen](#für-wen-es-gedacht-ist) · [Funktionen](#was-alles-dabei-ist) ·
[Galerie](#galerie) · [Erscheinungsbild](#dein-eigenes-erscheinungsbild) · [KI-Assistent](#ki-assistent-optional) ·
[Mit KI-Hilfe](#mit-hilfe-einer-ki-anpassen) ·
[So funktioniert es](#in-einer-minute-erklärt) ·
[Arten von Praxen](#arten-von-praxen-branchen) · [Installieren ohne Programmieren](#ohne-programmieren-für-selbstständige-und-organisationen) ·
[Für die Entwicklung](#für-die-entwicklung) · [Voraussetzungen](#voraussetzungen-und-kompatible-geräte) ·
[Handbücher](#handbücher) · [Lizenz](#lizenz)

---

## Für wen es gedacht ist

| Du bist … | Das hast du davon |
|---|---|
| eine Organisation oder ein Verein mit mehreren Therapeutinnen und Therapeuten | Einen gemeinsamen Kalender, einen eigenen Tarif pro Person (auch solidarisch oder kostenlos) und die Aufteilung jeder Zahlung. |
| eine private Praxis für Psychologie, Ernährungsberatung oder Physiotherapie | Akten, Termine, Zahlungen und Erinnerungen an einem Ort. |
| eine Nachhilfe- oder Coachingschule | Unterricht oder Sitzungen mit Lehrkräften, Räumen und Abrechnung pro Schülerin oder Schüler. |
| in der Softwareentwicklung oder eine Agentur | Eine getestete Basis mit Berechtigungen je Rolle, die du um das ergänzt, was noch fehlt. |

**Das Besondere daran:** ein eigener Tarif pro Person und die automatische
Aufteilung jeder Zahlung zwischen der Organisation und der behandelnden Fachkraft.
Alles, was Kalender oder Geld verändert, wird von einer Fachkraft **beantragt** und
von der Koordination **freigegeben**.

---

## Was alles dabei ist

| Für die Öffentlichkeit | Für Fachkräfte | Für die Koordination |
|---|---|---|
| Website mit Team, Veranstaltungen und Infos zur Terminvereinbarung | Dashboard mit den offenen Punkten des Tages | Dashboard der Woche |
| Anfrageformular | Mein Kalender und Anwesenheit bestätigen | Kalender, der Konflikte bei Räumen und Fachkräften zeigt |
| Link zur Online-Zahlung (optional) | Datenblätter mit klinischen Notizen | Klientinnen und Klienten, Fachkräfte und Räume |
| WhatsApp-Bot (optional) | Änderungsanträge an die Koordination | Freigaben und Neuaufnahmen |
| Datenschutzhinweise mit deinen Angaben | Meine Zahlungen und Statistik | Zahlungen, Wochenabrechnung, Berichte und CSV-Export |
| | Dokumente und Unterschreiben von PDFs | Erinnerungen, Parameter und Benutzerkonten |
| | | Editor für das Erscheinungsbild: Farben, Schriften und Bereiche der Startseite |
| | KI-Assistent im Verwaltungsbereich (optional) | KI-Assistent im Verwaltungsbereich (optional) |

Außerdem: Zwei-Faktor-Authentifizierung, vier Kontotypen mit unterschiedlichen
Berechtigungen, geführte Installation unter `/instalar` und End-to-End-Tests in
Chromium, Firefox und Safari, auf Handy, Tablet und Desktop
([Tests](e2e/README.md)). Es läuft auf jedem Betriebssystem mit einem aktuellen
Browser ([Voraussetzungen](#voraussetzungen-und-kompatible-geräte)).

---

## Galerie

**Koordination**

| Dashboard | Freigaben (*Aprobaciones*) | Zahlungen (*Pagos*) |
|---|---|---|
| ![Dashboard der Koordination](docs/img/escritorio/admin-dashboard.png) | ![Freigaben](docs/img/escritorio/admin-aprobaciones.png) | ![Zahlungen](docs/img/escritorio/admin-pagos.png) |

**Fachkräfte**

| Dashboard | Heute bestätigen (*Confirmar hoy*) | Meine Anträge (*Mis solicitudes*) |
|---|---|---|
| ![Dashboard der Fachkraft](docs/img/escritorio/terapeuta-dashboard.png) | ![Anwesenheit bestätigen](docs/img/escritorio/terapeuta-confirmar.png) | ![Meine Anträge](docs/img/escritorio/terapeuta-mis-solicitudes.png) |

**Öffentliche Website und Handy**

| Startseite | Anfrageformular | Kalender am Handy | Datenblatt am Handy |
|---|---|---|---|
| <img src="docs/img/celular/publico-inicio.png" width="180" alt="Öffentliche Website am Handy"> | <img src="docs/img/celular/publico-solicitud.png" width="180" alt="Anfrageformular am Handy"> | <img src="docs/img/celular/terapeuta-mi-agenda.png" width="180" alt="Kalender am Handy"> | <img src="docs/img/celular/terapeuta-ficha.png" width="180" alt="Datenblatt am Handy"> |

Alle Seiten sind im [Benutzerhandbuch](docs/de/manual-usuario.md) Schritt für Schritt erklärt.

---

## Dein eigenes Erscheinungsbild

Das System bringt keine fremde Marke mit: Wähle ein Thema und passe es unter
**Panel → Erscheinungsbild** (*Panel → Apariencia*) an deine eigene an, ohne zu
programmieren. Du siehst das Ergebnis vor dem Speichern, und die Website
aktualisiert sich in wenigen Sekunden.

| Salvia (Standard) | Bruma | Arcilla | Noche |
|---|---|---|---|
| ![Thema Salvia](docs/img/escritorio/publico-inicio.png) | ![Thema Bruma](docs/img/escritorio/tema-bruma.png) | ![Thema Arcilla](docs/img/escritorio/tema-arcilla.png) | ![Thema Noche](docs/img/escritorio/tema-noche.png) |

![Editor für das Erscheinungsbild mit Vorschau](docs/img/escritorio/apariencia-1-tema.png)

| Wer | Was sich ändern lässt | Wo |
|---|---|---|
| Ohne Programmieren | Thema, 6 Farben, Schrift für Überschriften und Text, Großschreibung, Ecken, Reihenfolge und Sichtbarkeit der Bereiche auf der Startseite | Panel → Erscheinungsbild ([Handbuch](docs/de/manual-usuario.md#714-erscheinungsbild-farben-schriften-und-bereiche-der-startseite)) |
| Mit Programmieren | Neue Themen, neue Schriften, neue Bereiche für die Startseite, Design-Tokens | `web/src/config/apariencia.ts`, `web/src/app/globals.css`, `web/src/lib/fuentes.ts` ([technisches Handbuch](docs/de/manual-tecnico.md#18-erscheinungsbild-themen-und-design-tokens)) |

Der Editor warnt, wenn eine Farbe schlecht lesbar ist (Kontrast unter 4,5:1), und
lehnt falsch geschriebene Farbwerte ab. Nur die Koordination (Superadmin) kann
Änderungen speichern.

---

## KI-Assistent (optional)

Ein Chat im Verwaltungsbereich, der erklärt, wie das System funktioniert, und beim
Formulieren von Mitteilungen und Erinnerungen hilft. Er antwortet nur mit Text: Er
liest die Datenbank nicht, ändert nichts, und jede Rolle bekommt nur die Anleitung
zu ihren eigenen Seiten. Er läuft mit OpenAI und kompatiblen APIs, Anthropic, Gemini
oder einem eigenen Modell auf deinem Server (Ollama, LM Studio, vLLM). Er ist ab
Werk ausgeschaltet; du aktivierst ihn mit den Variablen `ASISTENTE_*`. Schritte und
Schutzmaßnahmen stehen im
[technischen Handbuch](docs/de/manual-tecnico.md#ki-assistent).

![Geöffneter Assistent im Bereich der Koordination, im Testmodus](docs/img/escritorio/asistente.png)

---

## Mit Hilfe einer KI anpassen

Jeder KI-Assistent (ChatGPT, Claude, Gemini, Copilot oder ein anderer) kann dir
helfen, Texte, Farben, die Art der Praxis, Felder oder Abläufe zu ändern. Am besten
klappt es mit Kontext: was du anbietest, was du ändern willst und die passenden
Dateien.

| Ich möchte ändern … | Dateien, die du der KI gibst |
|---|---|
| Farben und Schriften | `web/src/config/apariencia.ts`, `web/src/app/globals.css` |
| Texte der Website oder die Art der Praxis | `web/src/config/nichos.ts`, `web/src/config/site.ts` |
| ein Feld im Formular oder im Datenblatt | Die Seite (`web/src/app/...`), ihre API-Route und die Migration der Tabelle |
| einen Ablauf (Freigaben, Zahlungen) | `docs/MAPA.md`, `web/src/lib/domain/` und die Tests zu diesem Teil |

Bevor du veröffentlichst, was die KI geändert hat: Sieh dir den Diff an, führe
`npm test` und die E2E-Tests aus und probiere es in einem Branch aus. Die
vollständige Anleitung mit Beispielanweisungen zum Kopieren steht im
[Benutzerhandbuch](docs/de/manual-usuario.md#wie-du-eine-ki-bittest-dir-beim-bearbeiten-oder-anpassen-an-dein-geschäft-zu-helfen)
(ohne Programmieren) und im [technischen Handbuch](docs/de/manual-tecnico.md#19-wie-du-eine-ki-bittest-dir-beim-bearbeiten-oder-anpassen-an-dein-geschäft-zu-helfen) (mit Programmieren).

---

## In einer Minute erklärt

```mermaid
flowchart LR
  A[Eine Person füllt die Anfrage aus] --> B[Koordination gibt sie frei und weist eine Fachkraft zu]
  B --> C[Die Sitzungen werden im Kalender angelegt]
  C --> D[Fachkraft bestätigt die Anwesenheit und schreibt Notizen]
  D --> E{"Wie wird bezahlt?"}
  E -- "Bar oder Überweisung" --> F[Zahlung erfasst, mit Aufteilung]
  E -- "Link zur Online-Zahlung" --> G[Stripe oder Mercado Pago meldet sich, Erfassung läuft automatisch]
  G --> F
  F --> H[Wochenabrechnung und Berichte]
```

---

## Handbücher

| Handbuch | Für wen | Was drinsteht |
|---|---|---|
| [Benutzerhandbuch](docs/de/manual-usuario.md) | Öffentlichkeit, Fachkräfte und Koordination | Jede Seite mit Screenshots, Ablaufdiagramme, Rollen und Berechtigungen, vollständige Durchläufe, Beispiele je Art der Praxis, Problemlösung, häufige Fragen und Glossar. |
| [Technisches Handbuch](docs/de/manual-tecnico.md) | Wer installiert oder wartet | Architektur in Diagrammen, Installation mit Screenshots, Variablen, E-Mail, Zwei-Faktor-Authentifizierung, Backups, Online-Zahlung, Bot, KI-Assistent und technisches Glossar. |
| [Betrieb](docs/de/OPERACION.md) | Wer es wartet | Backups, Monitoring und Wiederherstellung. |
| [Standardentscheidungen](docs/de/DECISIONES.md) | Wer es anpasst | Warum es so voreingestellt ist. |

---

## Installieren

| Weg | Für wen | Was du brauchst |
|---|---|---|
| [Ohne Programmieren](#ohne-programmieren-für-selbstständige-und-organisationen) | Organisationen und Fachkräfte: alles im Browser, per Button | Konten bei GitHub, Supabase und einem Hoster |
| [Für die Entwicklung](#für-die-entwicklung) | Wer mit Terminal und Git arbeitet | Node.js 20.9+, Supabase CLI und Docker |

## Arten von Praxen (Branchen)

| `NEXT_PUBLIC_NICHO` | Klient / Fachkraft / Termin / Ort (in Klammern das spanische Original) |
|---|---|
| `generico` (Standard) | Kundin oder Kunde (*cliente*) / Fachkraft (*profesional*) / Sitzung (*sesión*) / Raum (*sala*) |
| `psicologia` | Patientin oder Patient (*paciente*) / Therapeutin oder Therapeut (*terapeuta*) / Sitzung / Behandlungsraum (*consultorio*) |
| `psicologia-comunitaria` | Nutzer:in (*usuarix*) / Therapeut:in (*terapeutx*) / Sitzung / Raum (*espacio*) (inklusive Sprache, Spenden) |
| `nutricion` | Patientin oder Patient / Spezialistin oder Spezialist (*especialista*) / Beratung (*consulta*) / Behandlungsraum |
| `fisioterapia` | Patientin oder Patient / Physiotherapeutin oder Physiotherapeut (*fisioterapeuta*) / Sitzung / Raum |
| `tutorias` | Schülerin oder Schüler (*estudiante*) / Lehrkraft (*docente*) / Unterricht (*clase*) / Unterrichtsraum (*aula*) |
| `coaching` | Kundin oder Kunde / Coach (*coach*) / Sitzung / Raum |

Die Branche ändert die Wörter im ganzen System (Menüs, Formulare, Hilfe, öffentliche
Website und Nachrichten des Bots) und schlägt Werte vor, zum Beispiel die Dauer der
Termine. So fügst du eine neue hinzu: [technisches Handbuch](docs/de/manual-tecnico.md#13-eine-branche-hinzufügen-art-der-praxis).

---

## Ohne Programmieren (für Selbstständige und Organisationen)

Du brauchst ein Konto bei GitHub, eines bei Supabase und eines beim Hoster (Vercel,
Netlify oder Render). Alle haben für den Anfang einen kostenlosen Tarif; lies den
Hinweis zum [Hosting](#wo-du-es-veröffentlichen-kannst-hosting), bevor du Geld
einnimmst.

1. **Lege deine Kopie des Projekts an.** Klicke auf GitHub auf **Fork**. Die
   Deploy-Buttons weiter unten funktionieren, wenn dieses Repository öffentlich ist;
   willst du lieber aus deiner Kopie deployen, ersetze in der Adresse der Buttons
   `AzahidGarcia` durch deinen Benutzernamen.
2. **Lege ein Projekt bei Supabase an** (kostenlos): [supabase.com](https://supabase.com).
   Bewahre das Datenbankpasswort an einem sicheren Ort auf.
3. **Lege die Datenbank an.** Öffne [`supabase/instalacion-completa.sql`](supabase/instalacion-completa.sql),
   kopiere den ganzen Inhalt, füge ihn in Supabase > **SQL Editor** ein und klicke
   genau einmal auf **Run**. Es muss ohne Fehler durchlaufen.
4. **Stelle Supabase ein** (zwei Minuten): Schalte unter *Authentication > Sign In / Providers*
   die Option **Allow new users to sign up** aus (Konten legt die Koordination an)
   und trage unter *URL Configuration* die Adresse deiner Website ein. Mehr dazu im
   [technischen Handbuch, 4.1](docs/de/manual-tecnico.md#41-supabase).
5. **Kopiere deine Supabase-Schlüssel** aus *Project Settings > API*: die Projekt-URL,
   den Schlüssel `anon` und den Schlüssel `service_role` (dieser ist geheim).
6. **Veröffentliche die Website** per Button und fülle die abgefragten Variablen aus
   (was jede bedeutet: [Variablen](docs/de/manual-tecnico.md#5-umgebungsvariablen)):

   [![Auf Vercel deployen](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1&root-directory=web&project-name=consultorio&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,NEXT_PUBLIC_SITE_URL,CLAVE_INSTALACION,NEXT_PUBLIC_NICHO,NEXT_PUBLIC_NOMBRE_ORGANIZACION&envDefaults=%7B%22NEXT_PUBLIC_NICHO%22%3A%22generico%22%7D&envDescription=Llaves%20de%20tu%20proyecto%20de%20Supabase%2C%20la%20direcci%C3%B3n%20del%20sitio%2C%20una%20clave%20para%20%2Finstalar%2C%20el%20tipo%20de%20pr%C3%A1ctica%20y%20el%20nombre.&envLink=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1%2Fblob%2Fmain%2Fdocs%2Fmanual-tecnico.md%235-variables-de-entorno) [![Auf Render deployen](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/AzahidGarcia/consultorio-abierto-v1)

   Bei Netlify: *Add new site > Import an existing project*, wähle deine Kopie aus und
   trage `web` als *Base directory* ein. Denke dir einen **Installationsschlüssel**
   aus (`CLAVE_INSTALACION`), zum Beispiel vier zufällige Wörter.
7. **Öffne `/instalar`** auf deiner Website (zum Beispiel `https://tu-sitio.vercel.app/instalar`).
   Du siehst eine Liste mit ✓, ✗ und Hinweisen: Variablen, Datenbank, Konto der
   Koordination, Art der Praxis, Online-Zahlung, E-Mail, Minderjährige und
   Datenschutzhinweise. Korrigiere alles, was ein ✗ hat.
8. **Lege das Konto der Koordination an**, auf derselben Seite: Installationsschlüssel,
   dein Name, ein Benutzername, deine E-Mail-Adresse und ein Passwort mit mindestens
   12 Zeichen. Lösche danach `CLAVE_INSTALACION` bei deinem Hoster.

   | 7. Prüfung in `/instalar` | 8. Erstes Konto |
   |---|---|
   | ![Prüfung der Installation](docs/img/instalacion/instalar-1-revision.png) | ![Konto der Koordination anlegen](docs/img/instalacion/instalar-2-formulario.png) |
9. **Richte deine Praxis ein**, direkt im Verwaltungsbereich: *Einstellungen > Parameter*
   (*Configuración > Parámetros*; Dauer, Anteil bei der Aufteilung, Öffnungszeiten),
   Räume, Fachkräfte und Konten des Teams.
10. **Richte die E-Mail ein**, damit „Passwort vergessen“ (*Olvidé mi contraseña*)
    funktioniert ([technisches Handbuch, Abschnitt 6](docs/de/manual-tecnico.md#6-e-mail-passwort-zurücksetzen)).
11. **(Optional) Aktiviere die Online-Zahlung**: [Online-Zahlung](#online-zahlung-optional).

Bevor du öffentlich startest, fülle die Angaben für die Datenschutzhinweise aus
(`NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`)
und **lass sie anwaltlich prüfen**: `/aviso-de-privacidad` ist nur eine Vorlage, und
das System speichert sensible Daten (Gesundheitsdaten).

### Wo du es veröffentlichen kannst (Hosting)

Du entscheidest, wo es läuft; das Projekt funktioniert bei jedem Node.js-Hoster. Das
sagen die kostenlosen Tarife heute (abgerufen am 18. Dezember 2026):

| Hoster | Was auf der Seite steht | Quelle |
|---|---|---|
| Vercel Hobby (kostenlos) | Laut den Bedingungen ist der Hobby-Tarif nur für private oder nicht kommerzielle Nutzung gedacht. Nimmt deine Praxis Geld ein, nutze Vercel Pro oder einen anderen Hoster. | [Bedingungen von Vercel, Abschnitt 4](https://vercel.com/terms) |
| Render Free | Schläft nach 15 Minuten ohne Besuche ein und braucht rund eine Minute zum Aufwachen; 750 kostenlose Stunden im Monat. Render schreibt: „Do not use them for production applications“ (nicht für den Produktivbetrieb verwenden). | [render.com/docs/free](https://render.com/docs/free) |
| Netlify Free | 300 Credits im Monat mit festem Limit, ohne automatisches Nachladen; laut Netlify ideal für kleine Experimente. Kommerzielle Nutzung erwähnt die Preisseite nicht. | [Preise](https://netlify.com/pricing) und [Tarife mit Credits](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) |

Auch Supabase Free hat Grenzen (zum Beispiel pausiert es das Projekt nach einer Woche
ohne Aktivität und macht keine Backups): siehe [technisches Handbuch, Abschnitt 2](docs/de/manual-tecnico.md#2-kostenloser-stack-und-seine-grenzen).

### Online-Zahlung (optional)

Sie ist ab Werk **ausgeschaltet**: Zahlungen erfasst du wie gewohnt von Hand (bar oder
Überweisung). So schaltest du sie ein:

1. Eröffne ein Konto beim Anbieter deiner Wahl (Stripe oder Mercado Pago, ein
   Zahlungsdienst aus Lateinamerika). Gebühren und Bedingungen legt jeder Anbieter
   selbst fest.
2. Setze bei deinem Hoster `PAGOS_EN_LINEA=stripe` (oder `mercadopago`), die
   zugehörigen Schlüssel und `NEXT_PUBLIC_SITE_URL` und deploye neu.
3. Trage im Dashboard des Anbieters die URL für Benachrichtigungen (Webhook) ein:
   `https://tu-sitio/api/pagos-en-linea/aviso`.
4. Sieh in `/instalar` nach: Der Punkt „Online-Zahlung“ (*Pago en línea*) muss auf ✓
   stehen.

Ab dann erscheint in jedem Datenblatt der Button **Zahlungslink erstellen** (*Crear
liga de pago*). Du schickst den Link per WhatsApp oder E-Mail. Sobald der Anbieter die
Zahlung bestätigt, wird sie mit derselben Aufteilung erfasst wie eine Überweisung.
Schritt für Schritt, mit Testmodus: [technisches Handbuch, Online-Zahlung](docs/de/manual-tecnico.md#14-online-zahlung-optional).

---

## Voraussetzungen und kompatible Geräte

**Zum Benutzen (Klientinnen und Klienten, Fachkräfte und Koordination).** Es läuft im
Browser, du musst nichts installieren. Das Betriebssystem ist egal (Windows, macOS,
Linux, ChromeOS, Android, iOS und iPadOS), solange der Browser mindestens diese
Version hat:

| Browser | Mindestversion | In der Praxis |
|---|---|---|
| Chrome / Edge (und andere auf Chromium-Basis: Brave, Opera, aktuelles Samsung Internet) | 111 (März 2023) | Android-Handys mit aktuellem Chrome |
| Firefox | 128 (Juli 2024) | |
| Safari | 16.4 (März 2023) | iPhone und iPad mit iOS/iPadOS 16.4 oder neuer; auf dem iPhone nutzen alle Browser die Engine von Safari |

Die Versionen ergeben sich aus den Anforderungen von Next.js 16 ([unterstützte Browser](https://nextjs.org/docs/architecture/supported-browsers))
und Tailwind CSS 4 ([Kompatibilität](https://tailwindcss.com/docs/compatibility)); festgelegt
sind sie unter `browserslist` in `web/package.json`. Internet Explorer und ältere Browser
funktionieren nicht.

**Bildschirme.** Das Layout passt sich an, vom Handy mit 360 px Breite bis zum großen
Monitor: Am Handy öffnest du das Menü des Verwaltungsbereichs mit dem Button ☰,
Formulare werden einspaltig und Tabellen lassen sich seitlich scrollen. Für die tägliche
Arbeit der Koordination (Kalender, Freigaben, Berichte) empfiehlt sich ein Tablet im
Querformat oder ein Computer. Es ist keine App aus dem App-Store (und keine PWA): Du
nutzt es im Browser und kannst dir eine Verknüpfung auf den Startbildschirm legen.

**Zum Installieren und Hosten.**

- Server: jeder Hoster mit **Node.js 20.9 oder neuer** (empfohlen: 22 LTS), unter Linux,
  macOS oder Windows und auf x64- oder ARM64-Prozessoren. Eine eigene Mindestarchitektur
  gibt es nicht, die bestimmt Node.js ([unterstützte Plattformen](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)).
- Datenbank: ein Supabase-Projekt (kostenlos oder bezahlt).
- WhatsApp-Bot (optional): Python 3.11 oder Docker.
- Zum Entwickeln: Node.js 20.9+, Git und für die lokale Datenbank die Supabase CLI mit Docker.

---

## Für die Entwicklung

### Was im Repo steckt

| Ordner | Was es ist |
|---|---|
| `web/` | Next.js 16 (App Router): öffentliche Website, Verwaltungsbereich (`/admin/*`), Portal für Therapeutinnen und Therapeuten (`/terapeuta/*`), Kalenderrolle (`/calendario`) und die API (`/api/*`). |
| `bot/` | WhatsApp-Bot in Python 3.11 + FastAPI (über die Evolution API): Bestätigungen, eine Erinnerung etwa 48 h vor jeder Sitzung und montags ein Zahlungshinweis. Optional. |
| `supabase/migrations/` | Postgres-Schema, RLS, Funktionen und Storage-Buckets (001 → 051). |
| `supabase/seed.sql` | Fiktive Beispieldaten für die lokale Entwicklung. |
| `supabase/instalacion-completa.sql` | Alle Migrationen in einer Datei (erzeugt mit `npm run sql:instalacion`), zum Installieren ohne CLI. |
| `render.yaml`, `web/netlify.toml` | Deployment auf Render oder Netlify. |
| `scripts/tests/` | Smoke-Tests, Berechtigungen je Rolle, Geldregeln, Verfügbarkeit und Integrität (laufen gegen eine Testumgebung). |

### Wichtigste Funktionen

- **Rollen:** Superadmin (Koordination), Admin (Therapeutin oder Therapeut mit erweiterten Rechten, die über die Freigaben laufen), Lesen (nur Berichte) und Kalender (nur Veranstaltungen).
- **Kalender:** einzelne Sitzungen und wöchentliche Serien, Erkennung von Konflikten bei Räumen und Therapeuten, virtuelle Räume mit unbegrenzter Kapazität, einstellbare Öffnungszeiten.
- **Zahlungen:** Aufteilung zwischen Organisation und Therapeut, einstellbar nach Betrag der Sitzung und Zahlungsart (Überweisung/bar), Wochenabrechnung, Bargeldsaldo zum Übertragen oder Ausgleichen.
- **Freigaben:** Was Therapeutinnen und Therapeuten beantragen (neue Sitzung, Serie, Zahlung, Neuaufnahme, Tarifänderung, neue Zuweisung), genehmigt die Koordination.
- **Dokumente:** Upload in private Buckets mit kurzlebigen signierten URLs und Unterschreiben von PDFs im Browser.
- **Zwei-Faktor-Authentifizierung**, optional, mit Authenticator-App (TOTP, bei Supabase kostenlos), auch von der Datenbank erzwungen.
- **Branche und Marke ohne Code:** `NEXT_PUBLIC_NICHO` ändert die Wörter im ganzen System, die Variablen `NEXT_PUBLIC_*` ändern die Marke (`web/src/config/nichos.ts` und `site.ts`).
- **Optionale Online-Zahlung:** Zahlungslinks von Stripe oder Mercado Pago (`web/src/lib/pagos-en-linea/`), erfasst über die zentrale Zahlungsregel.
- **Geführte Installation:** `/instalar` prüft die Konfiguration und legt das erste Konto der Koordination an.
- **Optionaler KI-Assistent:** Chat im Verwaltungsbereich, der nur mit Text antwortet, mit der Anleitung zu den Seiten der jeweiligen Rolle, ohne Tools und ohne Zugriff auf die Datenbank (`web/src/lib/asistente/`). Den Anbieter legst du über die Variablen `ASISTENTE_*` fest.

### Lokal starten

Voraussetzungen: Node.js ≥ 20.9, [Supabase CLI](https://supabase.com/docs/guides/cli) und Docker.

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) Lokale Datenbank: spielt die Migrationen und den Beispiel-Seed ein
supabase init        # nur beim ersten Mal, falls supabase/config.toml fehlt
supabase start
supabase db reset    # führt supabase/migrations/* und danach supabase/seed.sql aus

# 2) Web
cd web
cp .env.example .env.local   # URL und Schlüssel aus der Ausgabe von `supabase start` eintragen
npm install
npm run dev                  # http://localhost:3000
```

Die Beispieldaten gehören zu einer Organisation für gemeindenahe Psychologie: Setze lokal
`NEXT_PUBLIC_NICHO=psicologia-comunitaria` in `web/.env.local`, damit die Texte dazu passen.

Beispielkonten (Anmeldung mit dem **Benutzernamen**; alle haben das Passwort
`cambia-esta-clave-123`, **nur für die lokale Entwicklung**, und das System verlangt bei der Anmeldung ein neues):
`admin` (Superadmin), `terapeuta1` … `terapeuta4`, `lectura` und `calendario` (siehe `supabase/seed.sql`).

Trage in Supabase Auth `http://localhost:3000/**` bei den *Redirect URLs* ein (zum
Zurücksetzen des Passworts) und aktiviere *Secure password change*. In der
Produktivumgebung braucht die E-Mail zum Zurücksetzen einen eigenen SMTP-Server: siehe
[technisches Handbuch](docs/de/manual-tecnico.md#6-e-mail-passwort-zurücksetzen).

### WhatsApp-Bot (optional)

```bash
cd bot
cp .env.example .env      # WEBHOOK_SECRET und DEMO_TOKEN sind Pflicht (≥ 16 Zeichen)
pip install -r requirements.txt
uvicorn main:app --port 8080
```

`DEMO_MODE=true` schaltet `POST /demo/simulate` frei, das der Simulator im Verwaltungsbereich nutzt. Lass es in der Produktivumgebung auf `false`.

### Tests

```bash
cd web && npm test                                  # reine Regeln: Zahlungen, Öffnungszeiten, CSV
psql "$DB_URL" -f supabase/tests/rls_test.sql      # Berechtigungen (RLS) auf der lokalen Datenbank
```

End-to-End-Tests (brauchen die App und ein Supabase zum Testen):

```bash
cd scripts/tests
cp .env.example .env      # auf eine TESTUMGEBUNG zeigen lassen, nie auf die Produktivumgebung
npm install && node run-all.js
```

### Deployment

- **Web:** jeder Node.js-Hoster mit dem Stammverzeichnis `web/` (Vercel, Netlify, Render, ein VPS).
  Setze die Variablen aus `web/.env.example`. `SUPABASE_SERVICE_ROLE_KEY` bleibt ausschließlich auf dem Server.
- **Datenbank:** ein **eigenes** Supabase-Projekt für Tests und ein zweites für die Produktivumgebung.
  Spiele die Migrationen mit `supabase db push` ein (oder füge `supabase/instalacion-completa.sql` in ein
  neues Projekt ein). Führe `seed.sql` nicht in der Produktivumgebung aus. Wenn du eine Migration hinzufügst,
  führe `npm run sql:instalacion` aus und committe die erzeugte Datei (die CI prüft das).
- **Bot:** jeder Container-Host (es gibt `bot/Dockerfile`).

### Geschäftsregeln und Nachvollziehbarkeit

Jede Geschäftsregel steht an **genau einer Stelle**, und alles andere ruft sie auf (wie die zentralen Befehle eines WMS):
- `web/src/lib/domain/pagos.ts`: eine Zahlung erfassen (Aufteilung, Abrechnungswoche).
- `web/src/lib/domain/reglas-pago.ts`: Formel für die Aufteilung zwischen Organisation und Therapeut (nutzt auch die Oberfläche).
- `web/src/lib/domain/tiempo.ts`: Tage und Wochen in der Zeitzone des Betriebs.
- `web/src/lib/conflict-checker.ts`, `web/src/lib/availability.ts`, `web/src/lib/auth.ts`: Terminkonflikte, Verfügbarkeit und Berechtigungen.
- SQL-Funktionen in `supabase/migrations/` (es gilt die letzte Definition).

Bevor du eine dieser Funktionen änderst:

```bash
npm run impacto -- <nombreDeLaFuncion>   # ganze Aufrufkette und welche Seiten/APIs du neu testen musst
npm run mapa                              # erzeugt docs/MAPA.md neu (listet auch SQL-Funktionen, Trigger, Policies und .rpc())
```

[docs/MAPA.md](docs/MAPA.md) wird automatisch erzeugt, und die CI schlägt fehl, wenn die Datei veraltet ist. So zeigt jede Regeländerung im selben Commit, wen sie betrifft.

### Betrieb

Backups, Monitoring, Wiederherstellung und Aufbewahrung von Daten: [docs/OPERACION.md](docs/de/OPERACION.md).
Es gibt ein tägliches verschlüsseltes Backup über GitHub Actions, das ab Werk ausgeschaltet ist (`.github/workflows/respaldo.yml`).
Bevor du das System öffentlich machst, fülle die Angaben für die Datenschutzhinweise aus (`NEXT_PUBLIC_RAZON_SOCIAL`,
`NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`) und **lass sie anwaltlich prüfen**:
Die Seite `/aviso-de-privacidad` ist nur eine Vorlage.

### Sicherheit

Die Autorisierung hat zwei Schichten: Prüfungen von Rolle und Zugehörigkeit in jeder Route unter `/api`
und RLS-Policies in Postgres (Abfragen mit Sitzung laufen mit dem JWT der angemeldeten Person).
Die Migration `045_oss_security_hardening.sql` dokumentiert die umgesetzten Härtungen.
Zum Melden von Sicherheitslücken siehe [SECURITY.md](SECURITY.md).

### Lizenz

[MIT](LICENSE)

### Das Projekt unterstützen

Wenn es dir hilft, kannst du das Projekt über den Button **Sponsor** in diesem Repository
unterstützen ([GitHub Sponsors](https://github.com/sponsors/AzahidGarcia)). Für
maßgeschneiderte Umsetzungen oder Support besuche [strivark.com](https://strivark.com).
