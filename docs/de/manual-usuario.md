<!-- fuente: docs/manual-usuario.md f97786f2b13a -->
# Benutzerhandbuch · Consultorio Abierto

[Español](../manual-usuario.md) · [English](../en/manual-usuario.md) · [简体中文](../zh-CN/manual-usuario.md) · [日本語](../ja/manual-usuario.md) · [Português](../pt-BR/manual-usuario.md) · **Deutsch**

> Die Screenshots zeigen die App auf Spanisch. Klingt hier etwas schief? Dann eröffne
> bitte ein Issue mit deinem Korrekturvorschlag.

Eine Anleitung für den Alltag mit dem System, geschrieben für alle, die **nicht
programmieren**. Jede Aufgabe ist Schritt für Schritt erklärt, mit echten Screenshots vom
laufenden System am Computer und am Handy.

> [!NOTE]
> Die Screenshots zeigen Beispieldaten mit erfundenen Namen (Lucía, Mateo, Ana …) und den
> Modus für **gemeindenahe Psychologie**. In deinem System können die Bezeichnungen
> (Patient, Schülerin, Kunde …), die Farben, die Schriften und der Name der Organisation
> anders sein (siehe [Erscheinungsbild](#714-erscheinungsbild-farben-schriften-und-bereiche-der-startseite)).
> Die Funktionen sind dieselben. Siehe [An deine Praxis anpassen](#10-an-deine-praxis-anpassen-beispiele-je-branche).

---

## Inhalt

1. [Bevor du anfängst: So liest du dieses Handbuch](#1-bevor-du-anfängst-so-liest-du-dieses-handbuch)
2. [Das System auf einen Blick](#2-das-system-auf-einen-blick)
3. [Rollen und Berechtigungen](#3-rollen-und-berechtigungen)
4. [Anmelden, Passwort und Zwei-Faktor-Authentifizierung](#4-anmelden-passwort-und-zwei-faktor-authentifizierung)
5. [Öffentliche Website: für Menschen, die Hilfe suchen](#5-öffentliche-website-für-menschen-die-hilfe-suchen)
6. [Portal für Fachkräfte](#6-portal-für-fachkräfte)
7. [Bereich der Koordination](#7-bereich-der-koordination) (mit [Erscheinungsbild](#714-erscheinungsbild-farben-schriften-und-bereiche-der-startseite))
8. [Die Rollen Lesen und Kalender](#8-die-rollen-lesen-und-kalender)
9. [Vollständige Abläufe (Anwendungsbeispiele)](#9-vollständige-abläufe-anwendungsbeispiele)
10. [An deine Praxis anpassen: Beispiele je Branche](#10-an-deine-praxis-anpassen-beispiele-je-branche) (mit [So bittest du eine KI um Hilfe](#wie-du-eine-ki-bittest-dir-beim-bearbeiten-oder-anpassen-an-dein-geschäft-zu-helfen))
11. [Am Handy benutzen](#11-am-handy-benutzen)
12. [KI-Assistent](#12-ki-assistent)
13. [Problemlösung](#13-problemlösung)
14. [Häufige Fragen](#14-häufige-fragen)
15. [Sprache: wechseln und Übersetzungen korrigieren](#15-sprache-wechseln-und-übersetzungen-korrigieren)
16. [Glossar](#16-glossar)

---

## 1. Bevor du anfängst: So liest du dieses Handbuch

| Du … | Lies zuerst | Danach |
|---|---|---|
| suchst Hilfe oder Beratung | [5. Öffentliche Website](#5-öffentliche-website-für-menschen-die-hilfe-suchen) | [14. Häufige Fragen](#14-häufige-fragen) |
| bist Therapeutin oder Therapeut | [4. Anmelden](#4-anmelden-passwort-und-zwei-faktor-authentifizierung) und [6. Portal für Fachkräfte](#6-portal-für-fachkräfte) | [9. Abläufe](#9-vollständige-abläufe-anwendungsbeispiele) |
| arbeitest in der Koordination | [3. Rollen](#3-rollen-und-berechtigungen) und [7. Bereich der Koordination](#7-bereich-der-koordination) | Den Rest |
| bist für die Finanzen zuständig oder sitzt im Vorstand | [8. Rolle Lesen](#8-die-rollen-lesen-und-kalender) | [7.10 Berichte](#710-berichte-und-export) |

Das bedeuten die hervorgehobenen Hinweise:

> [!TIP]
> Eine Abkürzung oder etwas, das sich bewährt hat.

> [!IMPORTANT]
> Etwas, das du nicht übersehen solltest.

> [!WARNING]
> Etwas, das Probleme machen kann (Daten, Geld oder Privatsphäre), wenn es falsch gemacht wird.

Auch im System selbst findest du Hilfe: Der Button **?** auf jeder Seite erklärt genau diese
Seite, und **Hilfe** im Menü öffnet ein Hilfezentrum mit Glossar.

---

## 2. Das System auf einen Blick

Consultorio Abierto besteht aus drei Teilen: der **öffentlichen Website** (für alle
sichtbar), dem **Portal für Fachkräfte** und dem **Bereich der Koordination**. Alles, was
den Kalender oder Geld betrifft, **beantragt** eine Fachkraft, und die Koordination **gibt
es frei**.

```mermaid
flowchart LR
  subgraph Publico["Öffentliche Website (ohne Konto)"]
    P1[Startseite] --> P2[Termin vereinbaren]
    P1 --> P3["Therapeut:innen"]
    P1 --> P4[Anfrageformular]
    P1 --> P5[Veranstaltungen]
  end
  subgraph Terapeuta["Portal für Fachkräfte"]
    T1[Mein Kalender] --> T2[Heute bestätigen]
    T3["Meine Nutzer:innen"] --> T4[Datenblatt]
    T5[Meine Anträge]
    T6[Meine Zahlungen]
  end
  subgraph Coordinacion["Bereich der Koordination"]
    C1[Freigaben]
    C2[Kalender]
    C3["Nutzer:innen"]
    C4[Zahlungen]
    C5[Berichte]
  end
  P4 -- "kommt als Neuaufnahme an" --> C1
  T5 -- "beantragt Änderungen" --> C1
  C1 -- "gibt frei: legt Sitzungen, Zahlungen und Neuaufnahmen an" --> C2
  C1 --> C4
```

### Übersicht der Seiten

| Öffentliche Website | Portal für Fachkräfte (`/terapeuta`) | Bereich der Koordination (`/admin`) |
|---|---|---|
| Startseite | Dashboard | Dashboard |
| Termin vereinbaren | Mein Kalender | Kalender |
| Therapeut:innen | Heute bestätigen | Nutzer:innen und Datenblatt |
| Veranstaltungen | Meine Nutzer:innen und Datenblatt | Therapeut:innen |
| Anfrageformular | Meine Anträge | Freigaben |
| Kontakt | Meine Zahlungen | Zahlungen |
| Datenschutzhinweise | Räume und Veranstaltungen | Räume, Veranstaltungen und Erinnerungen |
| Anmelden / Passwort zurücksetzen | Dokumente | Berichte |
| | Meine Statistik | Bot-Simulator |
| | Mein Konto | Systemparameter |
| | Hilfe | Benutzerkonten · Hilfe · Erscheinungsbild |

---

## 3. Rollen und Berechtigungen

Niemand registriert sich selbst: Die Konten legt die Koordination an (das erste entsteht bei
der Installation).

| Rolle | Wer das ist | Zugang zu | Was sie macht |
|---|---|---|---|
| Klientin oder Klient (Patient) | Wer behandelt oder beraten wird | Öffentliche Website und WhatsApp | Hat kein Konto. Stellt eine Anfrage, bezahlt und bekommt Erinnerungen. |
| Therapeutische Fachkraft | Wer die Sitzungen gibt | `/terapeuta` | Sieht **nur** die ihr zugewiesenen Personen, bestätigt Sitzungen, schreibt Notizen und **beantragt** Änderungen. |
| Koordination | Wer verwaltet | `/admin` | Alles: Kalender, Personen, Fachkräfte, Zahlungen, Freigaben, Einstellungen und Konten. |
| Lesen | Finanzen, Vorstand, Prüfung | `/admin/reportes` | Sieht nur Berichte. Exportiert und ändert nichts. |
| Kalender | Wer Räume oder Veranstaltungen organisiert | `/calendario` | Sieht den Kalender und beantragt Veranstaltungen. |

### Wer darf was?

| Aktion | Fachkraft | Koordination | Lesen | Kalender |
|---|:---:|:---:|:---:|:---:|
| Eigene Sitzungen sehen | ✅ | ✅ (alle) | — | ✅ (Kalender) |
| Anwesenheit eintragen und Notiz schreiben | ✅ | ✅ | — | — |
| Eine Sitzung oder Serie anlegen | Beantragt | ✅ | — | — |
| Eine Zahlung erfassen | Beantragt | ✅ | — | — |
| Link zur Online-Zahlung erstellen¹ | ✅ | ✅ | — | — |
| Tarif ändern, Betreuung abschließen, neu zuweisen | Beantragt | ✅ | — | — |
| Anträge freigeben oder ablehnen | — | ✅ | — | — |
| Berichte sehen | Die eigenen | ✅ | ✅ | — |
| CSV exportieren | — | ✅ | — | — |
| Konten anlegen und Parameter ändern | — | ✅ | — | — |
| Erscheinungsbild ändern (Farben, Schriften, Startseite) | — | ✅ | — | — |
| KI-Assistent benutzen² | ✅ | ✅ | ✅ | ✅ |

¹ Nur wenn die Organisation die Online-Zahlung aktiviert hat.

² Nur wenn die Organisation ihn aktiviert hat. Er erklärt die Seiten der jeweiligen Rolle und ändert nichts ([12](#12-ki-assistent)).

> [!IMPORTANT]
> „Beantragt“ heißt: Die Fachkraft füllt das Formular aus, und die Änderung bleibt **offen**,
> bis die Koordination sie unter *Freigaben* genehmigt. So ändert niemand etwas am Kalender
> oder am Geld, ohne dass eine zweite Person darauf schaut.

---

## 4. Anmelden, Passwort und Zwei-Faktor-Authentifizierung

### 4.1 Anmelden

| Computer | Handy |
|---|---|
| ![Anmeldeseite am Computer](../img/escritorio/login.png) | <img src="../img/celular/login.png" alt="Anmeldung am Handy" width="260"> |

1. Öffne die Adresse des Systems und wähle **Anmelden**.
2. Gib deinen **Benutzernamen** ein (zum Beispiel `ana.morales`), nicht deine E-Mail-Adresse.
3. Gib dein Passwort ein und klicke auf **Anmelden**.
4. **Angemeldet bleiben**: Setze das Häkchen nur auf deinem eigenen Gerät.

> [!TIP]
> Ohne „Angemeldet bleiben“ wirst du abgemeldet, sobald du den Browser schließt. Zur
> Sicherheit passiert das auch, wenn du das System eine Weile nicht benutzt.

### 4.2 Erste Anmeldung: temporäres Passwort ändern

![Seite zum Ändern des temporären Passworts](../img/escritorio/cambiar-contrasena.png)

Beim ersten Mal meldest du dich mit dem temporären Passwort an, das du von der Koordination
bekommen hast. Das System bringt dich von selbst auf diese Seite:

1. Gib ein neues Passwort ein (mindestens 8 Zeichen; besser ein langer Satz).
2. Wiederhole es und bestätige. Ab jetzt meldest du dich mit deinem eigenen Passwort an.

### 4.3 Passwort vergessen

| Computer | Handy |
|---|---|
| ![Passwort zurücksetzen](../img/escritorio/recuperar.png) | <img src="../img/celular/recuperar.png" alt="Passwort zurücksetzen am Handy" width="260"> |

```mermaid
flowchart TD
  A["Passwort vergessen?"] --> B{"Kommst du an deine E-Mails?"}
  B -- Ja --> C["Wähle „Passwort vergessen“ und gib deine E-Mail-Adresse ein"]
  C --> D[Öffne den Link in der E-Mail und lege ein neues fest]
  D --> E{"Ist die E-Mail angekommen?"}
  E -- Nein --> F["Sieh im Spam nach; ist sie dort nicht, frag die Koordination"]
  B -- Nein --> F
  F --> G[Die Koordination gibt dir ein temporäres Passwort]
  G --> H[Bei der Anmeldung bittet dich das System, es zu ändern]
```

> [!WARNING]
> Der Link in der E-Mail funktioniert **nur einmal** und läuft schnell ab. Ist er abgelaufen,
> fordere einen neuen an. Kommt die E-Mail nie an, hat die Organisation vielleicht noch
> keinen E-Mail-Server eingerichtet (technisches Handbuch, Abschnitt *E-Mail*).

### 4.4 Zwei-Faktor-Authentifizierung (empfohlen)

Zusätzlich zum Passwort fragt das System nach einem 6-stelligen Code, der in einer App auf
deinem Handy alle 30 Sekunden wechselt. Selbst wer dein Passwort kennt, kommt so nicht hinein
und sieht keine Akten.

| Schritt 1: aktivieren | Schritt 2: Code scannen |
|---|---|
| ![Seite der Zwei-Faktor-Authentifizierung](../img/escritorio/seguridad-1.png) | ![QR-Code für die Authenticator-App](../img/escritorio/seguridad-2-qr.png) |

1. Installiere eine Authenticator-App: Google Authenticator, Microsoft Authenticator, 1Password oder eine andere.
2. Tippe im System auf das **Schloss** neben deinem Namen (unten im Menü) oder öffne `/seguridad`.
3. Wähle **Zwei-Faktor-Authentifizierung aktivieren**.
4. Füge in der App ein Konto hinzu und **scanne den QR-Code**. Klappt das nicht, gib den Schlüssel ein, der darunter steht.
5. Gib den 6-stelligen Code aus der App ein und klicke auf **Bestätigen und aktivieren**.

Von da an fragt das System nach dem Passwort auch nach dem Code.

> [!IMPORTANT]
> **Handy verloren?** Bitte die Koordination, die Zwei-Faktor-Authentifizierung für dein
> Konto zu entfernen (das wird im Audit-Log festgehalten). Melde dich mit deinem Passwort an
> und aktiviere sie neu.

> [!NOTE]
> Der Schlüssel und der Code im Screenshot stammen aus einer Testdatenbank, die es nicht mehr
> gibt.

---

## 5. Öffentliche Website: für Menschen, die Hilfe suchen

Klientinnen und Klienten **haben kein Konto**. Alles läuft über die öffentliche Website und,
wenn die Organisation das nutzt, über WhatsApp.

### 5.1 Startseite

| Computer | Handy | Menü am Handy |
|---|---|---|
| ![Startseite](../img/escritorio/publico-inicio.png) | <img src="../img/celular/publico-inicio.png" alt="Startseite am Handy" width="230"> | <img src="../img/celular/publico-menu.png" alt="Geöffnetes Menü am Handy" width="230"> |

Die Startseite stellt die Organisation und ihre Angebote vor und enthält den Button zur
Terminvereinbarung. Am Handy findest du das Menü oben rechts hinter dem Symbol ☰.

### 5.2 Termin vereinbaren

![Termin vereinbaren](../img/escritorio/publico-como-agendar.png)

Hier ist der ganze Weg erklärt: Du schreibst über WhatsApp, ihr vereinbart einen Tarif, der zu
deiner Situation passt, du bekommst eine Fachkraft zugewiesen und es geht los.

### 5.3 Das Team kennenlernen

![Verzeichnis der Fachkräfte](../img/escritorio/publico-terapeutas.png)

Im Verzeichnis stehen die Fachkräfte, die die Koordination als öffentlich markiert hat, mit
ihrem Ansatz und ihren Schwerpunkten.

### 5.4 Eine Anfrage über das Formular stellen

| Computer | Handy |
|---|---|
| ![Anfrageformular](../img/escritorio/publico-solicitud.png) | <img src="../img/celular/publico-solicitud.png" alt="Formular am Handy" width="260"> |

1. Gib deinen Namen an, wie du gern genannt werden möchtest, und deine Altersgruppe.
2. Hinterlasse eine Telefonnummer (am besten mit WhatsApp) und, wenn du magst, eine E-Mail-Adresse.
3. Beschreibe kurz dein Anliegen.
4. Nenne einen Notfallkontakt.
5. Wenn du Wünsche hast, wähle eine Fachkraft und Tage aus.
6. Stimme den Datenschutzhinweisen zu und klicke auf **Absenden**.

Deine Anfrage kommt bei der Koordination als **Neuaufnahme** an (siehe [7.5](#75-freigaben-und-neuaufnahmen)), und sie meldet sich bei dir.

> [!IMPORTANT]
> **Unter 18 Jahren.** Standardmäßig nimmt das Formular keine Minderjährigen an und bittet
> darum, der Organisation zu schreiben. Erlaubt die Organisation es, erscheint die Option
> „< 18“, und es werden die Daten und die Einwilligung von Mutter, Vater oder Vormund abgefragt.

### 5.5 Veranstaltungen

![Öffentliche Veranstaltungen](../img/escritorio/publico-eventos.png)

Workshops und offene Angebote. Welche Veranstaltungen öffentlich sind, entscheidet die
Koordination.

### 5.6 Online bezahlen (wenn die Organisation das aktiviert hat)

1. Du bekommst per WhatsApp oder E-Mail einen **Zahlungslink**.
2. Öffne ihn: Er führt dich auf die sichere Seite von Stripe oder Mercado Pago.
3. Bezahle mit Karte oder einer anderen Zahlungsart, die der Anbieter anbietet.
4. Fertig: Du musst keinen Beleg schicken. Die Zahlung erscheint von selbst im System.

### 5.7 WhatsApp (wenn die Organisation das aktiviert hat)

Sobald die Koordination dich aufgenommen hat, erkennt dich der WhatsApp-Assistent an deiner
Nummer und bietet dir an:

| Option | Was passiert |
|---|---|
| Zahlungsbeleg schicken | Du schickst das Foto, und die Koordination prüft es. |
| Andere Uhrzeit beantragen | Einmalig oder dauerhaft; die Koordination gibt es frei. |
| Termin absagen | Die Absage wird festgehalten. |

Du bekommst auch Erinnerungen: eine etwa 48 Stunden vor jeder Sitzung und, wenn dein Tarif
über null liegt, montags den Hinweis auf die Zahlungen der Woche.

### 5.8 Deine Daten

Die **Datenschutzhinweise** (`/aviso-de-privacidad`) erklären, welche Daten gespeichert
werden, wofür, und wie du sie berichtigen oder löschen lässt (in Mexiko die sogenannten
ARCO-Rechte).

---

## 6. Portal für Fachkräfte

Dein Portal findest du unter `/terapeuta`. Du siehst **nur** die Personen, die dir zugewiesen
sind.

| Computer | Handy | Menü am Handy |
|---|---|---|
| ![Dashboard der Fachkraft](../img/escritorio/terapeuta-dashboard.png) | <img src="../img/celular/terapeuta-dashboard.png" alt="Dashboard am Handy" width="230"> | <img src="../img/celular/terapeuta-menu.png" alt="Menü des Portals am Handy" width="230"> |

### 6.1 Dashboard

Überblick über die Personen, die du gerade betreust, die Sitzungen von heute, deine
Einnahmen im Monat und Hinweise.

> [!WARNING]
> Erscheint ein orangefarbener Hinweis auf **Sitzungen ohne Notiz**, wird die Auszahlung
> deiner Wochenabrechnung angehalten, bis du diese Notizen nachgetragen hast.

### 6.2 Mein Kalender

| Computer | Handy |
|---|---|
| ![Mein Kalender in der Wochenansicht](../img/escritorio/terapeuta-mi-agenda.png) | <img src="../img/celular/terapeuta-mi-agenda.png" alt="Mein Kalender am Handy" width="260"> |

Deine Woche von Montag bis Samstag, nach Uhrzeiten eingeteilt und in der Ortszeit von
Mexiko-Stadt. Mit **Zurück** und **Weiter** wechselst du die Woche. Tippe auf eine Sitzung,
um Einzelheiten und Raum zu sehen. Am Handy stehen die Tage untereinander.

### 6.3 Heute bestätigen: Anwesenheit und Notizen

| Computer | Handy |
|---|---|
| ![Sitzungen des Tages bestätigen](../img/escritorio/terapeuta-confirmar.png) | <img src="../img/celular/terapeuta-confirmar.png" alt="Bestätigen am Handy" width="260"> |

1. Öffne nach jeder Sitzung **Heute bestätigen**.
2. Wähle **Erschienen** oder **Nicht erschienen**.
3. Schreibe die Notiz (standardmäßig mindestens 100 Zeichen; die Koordination kann das ändern).
4. Wenn du bar kassiert hast, trage es gleich hier ein.

Oben stehen die Sitzungen von heute, die schon erfasst sind, unten die von morgen. Du kannst
bis zu 24 Stunden im Voraus bestätigen.

### 6.4 Meine Nutzer:innen und das Datenblatt

| Liste | Datenblatt |
|---|---|
| ![Liste der zugewiesenen Personen](../img/escritorio/terapeuta-mis-pacientes.png) | ![Datenblatt einer Person](../img/escritorio/terapeuta-ficha.png) |

Jede Karte öffnet das **Datenblatt** der Person. Dort findest du:

- **Aktive wöchentliche Serie** (grüner Streifen): fester Tag und feste Uhrzeit der Person.
- **Persönliche Daten** → *Änderung vorschlagen*: Du beantragst, eine Angabe zu korrigieren.
- **Betreuung** → *Tarif*, *Abschluss*, *Neu zuweisen*, *Bearbeiten*: Jeder Button erzeugt einen Antrag.
- **Dokumente** → *Hochladen*: Dateien an die Akte anhängen.
- **Letzte Sitzungen** und **Letzte Zahlungen**.
- **Neue Sitzung** und **Neue Serie** (oben rechts): beantragen Sitzungen bei der Koordination.

### 6.5 Einen Link zur Online-Zahlung erstellen

![Letzte Zahlungen mit dem Button „Zahlungslink erstellen“](../img/escritorio/terapeuta-ficha-pagos.png)

Den Button gibt es nur, wenn die Organisation die Online-Zahlung aktiviert hat.

1. Gehe im Datenblatt zu **Letzte Zahlungen**.
2. Prüfe den Betrag (eingetragen ist der Tarif der Person) und klicke auf **Zahlungslink erstellen**.
3. Der Link wird automatisch kopiert: Füge ihn in WhatsApp oder in eine E-Mail ein.
4. Sobald die Person bezahlt, erscheint die Zahlung als **geprüft**, mit derselben Aufteilung wie eine Überweisung.

| Status des Links | Bedeutung |
|---|---|
| Wartet auf Zahlung | Die Person hat noch nicht bezahlt. |
| Bezahlt | Der Anbieter hat die Zahlung bestätigt, und sie ist schon erfasst. |
| Zahlung fehlgeschlagen | Die Karte wurde abgelehnt oder der Vorgang abgebrochen. |

### 6.6 Meine Anträge

![Meine Anträge](../img/escritorio/terapeuta-mis-solicitudes.png)

Alles, was den Kalender oder Geld betrifft: neue Sitzung, wöchentliche Serie, andere Uhrzeit,
Abschluss, Zahlung, Tarifänderung oder neue Zuweisung. Hier siehst du, ob ein Antrag **offen**,
**genehmigt** oder **abgelehnt** ist (mit Begründung).

```mermaid
stateDiagram-v2
  [*] --> Offen: die Fachkraft schickt ihn ab
  Offen --> Genehmigt: die Koordination genehmigt
  Offen --> Abgelehnt: die Koordination lehnt ab (mit Begründung)
  Offen --> Zurückgezogen: wird vor der Prüfung zurückgezogen
  Offen --> Abgelaufen: 7 Tage ohne Antwort
  Genehmigt --> [*]: das System übernimmt die Änderung
```

### 6.7 Meine Zahlungen

![Meine Zahlungen](../img/escritorio/terapeuta-pagos.png)

Dein Anteil an jeder Zahlung und deine Wochenabrechnungen. Die **Saldoregelung** legt fest,
was mit dem Bargeld passiert, das du kassiert hast:

| Regelung | Was mit dem Bargeld passiert |
|---|---|
| Übertragen | Es sammelt sich an und wird von der nächsten Abrechnung abgezogen. |
| Ausgleichen | Es wird jede Woche an die Organisation eingezahlt. |

### 6.8 Räume, Veranstaltungen, Dokumente und Statistik

| Räume | Veranstaltungen |
|---|---|
| ![Verfügbarkeit der Räume](../img/escritorio/terapeuta-consultorios.png) | ![Veranstaltungen des Zentrums](../img/escritorio/terapeuta-eventos.png) |

| Dokumente | Meine Statistik |
|---|---|
| ![Freigegebene Dokumente](../img/escritorio/terapeuta-documentos.png) | ![Persönliche Statistik](../img/escritorio/terapeuta-mi-estadistica.png) |

- **Räume**: Sieh nach, was frei ist, bevor du eine Sitzung beantragst.
- **Veranstaltungen**: Schließtage, Workshops und Besprechungen des Zentrums.
- **Dokumente**: was die Koordination mit dir teilt; braucht etwas deine Unterschrift, unterschreibst du direkt am Bildschirm.
- **Meine Statistik**: Sitzungen pro Monat, aufgelaufene Einnahmen und Anwesenheit.

### 6.9 Mein Konto

![Mein Konto](../img/escritorio/terapeuta-cuenta.png)

Hier änderst du dein Passwort (das aktuelle wird abgefragt). Die Zwei-Faktor-Authentifizierung
verwaltest du über das **Schloss** im Menü ([4.4](#44-zwei-faktor-authentifizierung-empfohlen)).

---

## 7. Bereich der Koordination

Dein Bereich liegt unter `/admin`.

### 7.1 Dashboard

| Computer | Handy | Menü am Handy |
|---|---|---|
| ![Dashboard der Koordination](../img/escritorio/admin-dashboard.png) | <img src="../img/celular/admin-dashboard.png" alt="Dashboard am Handy" width="230"> | <img src="../img/celular/admin-menu.png" alt="Menü des Bereichs am Handy" width="230"> |

| Karte | Was sie zählt |
|---|---|
| Nutzer:innen in Betreuung | Personen, die heute aktiv sind. |
| Neu in diesem Monat | Neuaufnahmen des Monats. |
| Sitzungen diese Woche | Geplante Sitzungen von Montag bis Samstag. |
| Einnahmen der Woche | In dieser Woche erfasste Zahlungen. |
| Offene Belege | Überweisungen, die noch nicht geprüft sind. |
| Offene Freigaben | Anträge, die auf deine Prüfung warten. |

Darunter stehen der Kalender der Woche, die offenen Freigaben und die unvollständigen
*Onboardings* (Personen, bei denen noch Angaben fehlen).

### 7.2 Kalender

| Woche | Neue Sitzung |
|---|---|
| ![Wochenkalender](../img/escritorio/admin-calendario.png) | ![Fenster zum Anlegen einer Sitzung](../img/escritorio/admin-calendario-nueva-sesion.png) |

Er zeigt die vergangene Woche, die laufende und die beiden folgenden. Jede Sitzung hat die
Farbe ihrer Fachkraft.

**Eine Sitzung anlegen**

1. Klicke auf **Neue Sitzung**.
2. Wähle Person, Fachkraft, Datum, Dauer und Raum.
3. Das System bietet dir nur Uhrzeiten an, zu denen der Raum frei ist.
4. Klicke auf **Sitzung anlegen**.

**Eine Serie anlegen** (zum Beispiel jeden Montag um 10:00 Uhr): Klicke auf **Serie planen**
und lege fest, in welchem Wochenabstand sie stattfindet und wie viele Sitzungen es werden sollen.
Bevor du sie anlegst, siehst du, wie viele tatsächlich entstehen.

> [!TIP]
> Hat die Fachkraft um diese Zeit schon eine andere Sitzung, markiert das System das mit ⚠.
> Du kannst den Termin trotzdem anlegen, wenn du es bestätigst. **Unbegrenzte** virtuelle
> Räume verursachen keine Raumkonflikte.

### 7.3 Nutzer:innen und Datenblatt

| Liste | Datenblatt |
|---|---|
| ![Liste der Nutzer:innen](../img/escritorio/admin-pacientes.png) | ![Vollständiges Datenblatt in der Koordination](../img/escritorio/admin-ficha.png) |

Personen aufnehmen, bearbeiten und die Betreuung abschließen. Der **Rufname** erscheint im
Kalender und in WhatsApp. Der Status **Abgeschlossen** archiviert, ohne zu löschen. Das
Datenblatt der Koordination zeigt außerdem den Verlauf der Notizen, die Herkunft (Formular,
WhatsApp) und die Dokumente, die noch fehlen (zum Beispiel der INE, der mexikanische Ausweis,
oder die Vereinbarung).

![Zahlungen im Datenblatt mit Zahlungslink](../img/escritorio/admin-ficha-pagos.png)

### 7.4 Therapeut:innen

![Team der Fachkräfte](../img/escritorio/admin-terapeutas.png)

Angaben zur Person, Honorarsatz, Farbe im Kalender, ob sie auf der öffentlichen Website
erscheint, und ihre Saldoregelung.

### 7.5 Freigaben und Neuaufnahmen

| Offen | Neuaufnahmen aus dem Formular |
|---|---|
| ![Offene Anträge](../img/escritorio/admin-aprobaciones.png) | ![Neuaufnahmen](../img/escritorio/admin-aprobaciones-ingresos.png) |

Jede Karte zeigt **Vorher** und **Beantragt**, wer den Antrag gestellt hat und wann er abläuft.

| Wenn du das freigibst … | … macht das System Folgendes |
|---|---|
| Eine Zahlung | Es erfasst sie mit der richtigen Aufteilung zwischen Organisation und Fachkraft. |
| Eine Serie | Es legt alle Sitzungen der Serie an. |
| Eine Sitzung | Es verwirft von selbst die Raumreservierungen, die sich damit überschnitten haben. |
| Eine Tarifänderung | Es speichert den neuen Tarif im Datenblatt. |
| Einen Abschluss | Es setzt die Person auf den Status **Abgeschlossen**; ihr Verlauf bleibt erhalten. |
| Eine Neuaufnahme | Es legt die Person an; danach weist du ihr eine Fachkraft und einen Tarif zu. |

Abgelehntes bleibt mit der Begründung im **Verlauf** stehen. Mit **Vorab freigeben**
hinterlegst du die Telefonnummer einer Person, die sich über WhatsApp melden wird, samt
Fachkraft und Tarif. So erkennt der Assistent sie und nimmt sie von selbst auf.

### 7.6 Zahlungen

| Computer | Handy |
|---|---|
| ![Zahlungen](../img/escritorio/admin-pagos.png) | <img src="../img/celular/admin-pagos.png" alt="Zahlungen am Handy" width="260"> |

Alle Zahlungen auf einer Seite. Prüfe Überweisungen (orange Markierung = noch nicht geprüft),
kontrolliere die Aufteilung und lade Belege herunter. Bargeld gilt bis zur Wochenabrechnung
als Schuld der Fachkraft. Online-Zahlungen kommen schon geprüft an, mit dem Vermerk
„Online-Zahlung“ und dem Anbieter.

```mermaid
flowchart LR
  A[Sitzung hat stattgefunden] --> B{"Wie wurde bezahlt?"}
  B -- Überweisung --> C[Beleg] --> D[Koordination prüft]
  B -- Bar --> E[Die Fachkraft erfasst es] --> F[Schuld bis zur Abrechnung]
  B -- Zahlungslink --> G[Der Anbieter bestätigt] --> H[Zahlung automatisch geprüft]
  D --> I["Aufteilung Organisation / Fachkraft"]
  F --> I
  H --> I
  I --> J[Wochenabrechnung]
```

### 7.7 Räume und Veranstaltungen

| Räume | Veranstaltungen |
|---|---|
| ![Räume](../img/escritorio/admin-consultorios.png) | ![Veranstaltungen](../img/escritorio/admin-eventos.png) |

- **Räume**: Behandlungsräume, andere Räume und virtuelle Räume anlegen. Deaktiviere einen, damit er bei der Terminplanung nicht mehr erscheint.
- **Veranstaltungen**: Schließtage, Workshops und Besprechungen; du entscheidest, ob sie öffentlich sind.

### 7.8 Erinnerungen

![Erinnerungen](../img/escritorio/admin-recordatorios.png)

Hier siehst du, was der WhatsApp-Assistent von selbst verschickt (montags um 9:00 Uhr die Zahlungen der Woche;
stündlich die Sitzungen der nächsten 48 Stunden), und deine internen Erinnerungen.

### 7.9 Bot-Simulator

![Simulator des WhatsApp-Assistenten](../img/escritorio/admin-simulador.png)

Probiere Unterhaltungen mit dem WhatsApp-Assistenten aus, ohne echte Daten anzurühren.

### 7.10 Berichte und Export

![Berichte](../img/escritorio/admin-reportes.png)

Zahlen für den laufenden Monat, das Quartal und das Jahr: Einnahmen und stattgefundene
Sitzungen je Zeitraum, dazu, wie viele Nutzer:innen gerade betreut werden und wie viele
einen kostenlosen Tarif haben. Darunter stehen drei Diagramme: stattgefundene Sitzungen
pro Therapeut:in im Jahr, Nutzer:innen mit Tarif und mit kostenlosem Tarif sowie die
Einnahmen der letzten 6 Monate.

Die Zeiträume sind fest: Es gibt keine Wochenansicht und keinen Filter nach Datum oder
Therapeut:in. Die Abrechnung (Bruttoanteil, Bargeldschuld und auszuzahlender Nettobetrag)
findest du unter *Zahlungen*, wo du Zeitraum und Therapeut:in auswählst. Einen Button
zum Exportieren gibt es auf dieser Seite nicht.

Als CSV exportieren kann nur die Koordination. Die Buttons findest du auf den einzelnen Seiten:
**Sitzungen exportieren** im *Kalender*, **Veranstaltungen exportieren** unter
*Veranstaltungen*, **CSV exportieren** unter *Therapeut:innen* und *Nutzer:innen* und
**Exportieren** unter *Zahlungen*.

> [!WARNING]
> Die CSV-Dateien enthalten personenbezogene Daten. Jeder Export wird im Audit-Log
> festgehalten, auch der unter *Zahlungen*, obwohl die Datei direkt in deinem Browser entsteht.
> Bewahre die Dateien verschlüsselt auf und lösche sie, sobald du sie nicht mehr brauchst.
> Standardmäßig enthalten sie weder Anliegen noch Notizen oder Notfallkontakt.

### 7.11 Systemparameter

![Systemparameter](../img/escritorio/admin-configuracion.png)

Grundtarif, Tarifschwelle, Prozentsätze der Aufteilung, Mindestlänge der Notizen und
Abrechnungsregeln. Ganz oben steht die **allgemeine Sprache der Plattform**: die Sprache
für alle, die keine gewählt haben, und für Nachrichten an andere Personen (Abschnitt 15).

> [!IMPORTANT]
> Änderungen gelten ab der **nächsten Abrechnung**, nie rückwirkend.

### 7.12 Benutzerkonten

![Benutzerkonten](../img/escritorio/admin-usuarios.png)

1. **Konto anlegen**: Name, Benutzername, E-Mail-Adresse, Telefon, Rolle, Sprache (optional) und ein temporäres Passwort. Das Konto einer Fachkraft muss mit ihrem Eintrag als Fachkraft verknüpft sein.
2. Die Person meldet sich an, und das System bittet sie, das Passwort zu ändern ([4.2](#42-erste-anmeldung-temporäres-passwort-ändern)).
3. **Deaktivieren** statt löschen: Der Verlauf bleibt erhalten, und der Zugang ist sofort gesperrt.
4. **Passwort ändern**: Vergib ein temporäres, wenn die E-Mail bei jemandem nicht ankommt.
5. **Zwei-Faktor-Authentifizierung entfernen**: wenn jemand das Handy verloren hat. Das wird im Audit-Log festgehalten.

### 7.13 Hilfe

![Hilfezentrum](../img/escritorio/admin-ayuda.png)

Glossar und Erklärungen zu jeder Seite, mit den Bezeichnungen deiner Branche.

### 7.14 Erscheinungsbild: Farben, Schriften und Bereiche der Startseite

Hier legst du ohne Programmieren fest, wie das System aussieht: Die öffentliche Website, das
Portal für Fachkräfte und der Verwaltungsbereich ändern sich gemeinsam. Zugang hat nur die
Koordination (Superadmin).

![Editor für das Erscheinungsbild mit gewähltem Thema und Vorschau](../img/escritorio/apariencia-1-tema.png)

Die Seite ist zweigeteilt: Links wählst du aus, rechts siehst du eine **Vorschau** der Website
mit deinen Änderungen. Für die Öffentlichkeit ändert sich nichts, bis du speicherst.

```mermaid
flowchart LR
  A[Wähle ein Thema] --> B[Passe Farben und Schriften an]
  B --> C[Ordne die Bereiche der Startseite]
  C --> D{"Gefällt dir die Vorschau?"}
  D -- Nein --> E[Änderungen verwerfen]
  E --> A
  D -- Ja --> F[Änderungen speichern]
  F --> G[Die Website aktualisiert sich in wenigen Sekunden]
```

**Schritt für Schritt**

1. Öffne **Erscheinungsbild** (im Menü unter *Einstellungen*).
2. **Thema**: Tippe eines an, um damit anzufangen. Jedes Thema bringt Farben, Schriften und
   eine Form für die Ecken mit.
3. **Farben**: Tippe auf das Farbfeld, um eine Farbe auszuwählen, oder gib den Code ein (zum
   Beispiel `#3F6B57`). Es sind sechs: Akzent (Buttons und Links), Text, Hintergrund, Karten,
   Rahmen und Nebentext.
4. **Schrift**: Wähle die Schrift für Überschriften und die für den Text. Unter jeder Liste
   siehst du ein Muster. Überschriften kannst du auch in Großbuchstaben setzen.
5. **Form**: eckige, leicht abgerundete oder runde Ecken bei Buttons und Karten.
6. **Bereiche der Startseite**: Verschiebe die Bereiche mit den Pfeilen nach oben oder unten
   und entferne das Häkchen bei allen, die du nicht zeigen willst.
7. Sieh dir die Vorschau an und tippe auf **Änderungen speichern**. Öffne **Website ansehen**,
   um das Ergebnis zu prüfen.

![Bereiche der Startseite: „Angebote“ ist nach oben gerückt, „Leitbild und Tarife“ ist ausgeblendet](../img/escritorio/apariencia-2-inicio.png)

**Die mitgelieferten Themen**

| Thema | Wie es aussieht | Für wen |
|---|---|---|
| **Salvia** (Standard) | Salbeigrün, gebrochenes Weiß und Überschriften mit Serifen | Praxen und Organisationen, die Ruhe ausstrahlen wollen |
| **Bruma** | Blau und Grau, moderne Schrift | Kliniken und Praxen mit nüchternem, professionellem Auftritt |
| **Arcilla** | Terrakotta und Creme, runde Ecken | Praxen, die nah und warm wirken wollen |
| **Lavanda** | Tiefes Lila auf Weiß | Orte rund ums Wohlbefinden |
| **Noche** | Nachtblauer Hintergrund mit goldenem Akzent | Wer dunkle Bildschirme mag |

| Bruma | Arcilla | Lavanda | Noche |
|---|---|---|---|
| ![Startseite mit dem Thema Bruma](../img/escritorio/tema-bruma.png) | ![Startseite mit dem Thema Arcilla](../img/escritorio/tema-arcilla.png) | ![Startseite mit dem Thema Lavanda](../img/escritorio/tema-lavanda.png) | ![Startseite mit dem Thema Noche](../img/escritorio/tema-noche.png) |

**Anwendungsbeispiele**

- *Die Farben deines Logos verwenden*: Wähle das Thema, das am besten passt, und ersetze nur
  den **Akzent** durch die Hauptfarbe deines Logos.
- *Eine kürzere Startseite*: Blende *Leitbild und Tarife* aus und schiebe *Angebote* nach oben.
- *Ohne Spenden*: Der Bereich *Spenden* erscheint nur, wenn Spenden eingeschaltet sind; hier
  kannst du ihn zusätzlich ausblenden.

> [!TIP]
> Erscheint ein gelber Hinweis („schlecht lesbar“), hat diese Farbe zu wenig Kontrast, und
> manche Menschen werden Mühe beim Lesen haben. Passe sie an, bevor du speicherst.

> [!NOTE]
> **Änderungen verwerfen** bringt dich zum zuletzt gespeicherten Stand zurück. **Zum
> Originalthema zurück** setzt das Thema Salvia (du kannst danach immer noch auf das Speichern
> verzichten). Eine falsch geschriebene Farbe wird nicht gespeichert: Das System weist dich
> darauf hin.

---

## 8. Die Rollen Lesen und Kalender

| Rolle | Zugang zu | Kann | Kann nicht |
|---|---|---|---|
| Lesen | Berichte | Zahlen für Monat, Quartal und Jahr ansehen | Daten exportieren oder ändern |
| Kalender | `/calendario` | Den Kalender sehen und Veranstaltungen beantragen | Akten oder Zahlungen sehen |

Beide können unter `/seguridad` die Zwei-Faktor-Authentifizierung aktivieren.

---

## 9. Vollständige Abläufe (Anwendungsbeispiele)

### 9.1 Von der Anfrage zur ersten Sitzung

```mermaid
sequenceDiagram
  actor Paula as Paula (sucht Hilfe)
  participant Sitio as Öffentliche Website
  actor Coord as Koordination
  actor Ana as Ana (Therapeutin)
  Paula->>Sitio: Füllt das Anfrageformular aus
  Sitio->>Coord: Kommt unter Freigaben › Neuaufnahmen an
  Coord->>Coord: Gibt frei und weist Ana zu, Tarif $200
  Coord->>Coord: Plant eine Serie, montags 10:00 Uhr
  Ana->>Ana: Sieht Paula unter Meine Nutzer:innen und im Kalender
  Note over Paula,Ana: Montag, erste Sitzung
  Ana->>Ana: Heute bestätigen › Erschienen + Notiz
```

1. **Paula** füllt das Formular aus ([5.4](#54-eine-anfrage-über-das-formular-stellen)).
2. **Die Koordination** sieht sie unter *Freigaben › Neuaufnahmen*, gibt sie frei und weist ihr Ana zu, mit einem Tarif von $200 (mexikanische Pesos) ([7.5](#75-freigaben-und-neuaufnahmen)).
3. **Die Koordination** plant eine wöchentliche Serie, montags um 10:00 Uhr ([7.2](#72-kalender)).
4. **Ana** sieht Paula unter *Meine Nutzer:innen* und die Sitzung unter *Mein Kalender*.
5. Am Montag wählt Ana **Erschienen** und schreibt die Notiz ([6.3](#63-heute-bestätigen-anwesenheit-und-notizen)).

### 9.2 Eine Sitzung per Zahlungslink abrechnen

1. Ana öffnet das Datenblatt von Lucía › *Letzte Zahlungen* › **Zahlungslink erstellen** ($200).
2. Sie fügt den Link in WhatsApp ein.
3. Lucía bezahlt am Handy.
4. Die Zahlung erscheint als **geprüft** im Datenblatt und bei der Koordination unter *Zahlungen*.

### 9.3 Den Tarif einer Person ändern

1. Ana öffnet das Datenblatt von Sofía › *Betreuung* › **Tarif** und schlägt $200 vor, mit Begründung.
2. Die Koordination sieht unter *Freigaben* „Vorher: $150 · Beantragt: $200“ und gibt es frei.
3. Im Datenblatt von Sofía steht der neue Tarif.

### 9.4 Wochenabschluss (Abrechnung)

1. Die Koordination prüft unter *Zahlungen*, ob noch ungeprüfte Überweisungen übrig sind.
2. Ana sieht im *Dashboard* nach, dass sie keine Sitzungen **ohne Notiz** hat.
3. Die Koordination öffnet *Zahlungen*, wählt die Woche und klickt auf **Exportieren**: In der CSV-Datei steht zu jeder Zahlung der Anteil der Fachkraft.
4. Jede Fachkraft sieht ihren Nettobetrag unter *Meine Zahlungen*.

---

## 10. An deine Praxis anpassen: Beispiele je Branche

Das System passt zu jeder Praxis, die mit Terminen und individuellen Tarifen arbeitet. Wer
es installiert, wählt die Branche mit einer einzigen Einstellung (`NEXT_PUBLIC_NICHO`, siehe
technisches Handbuch). Es ändern sich die Bezeichnungen, die Status, die Hilfe und die
Startseite; die Funktionen bleiben gleich.

| Branche | Betreute Person | Fachkraft | Termin | Ort | Notiz |
|---|---|---|---|---|---|
| `psicologia-comunitaria` | Nutzer:in | Therapeut:in | Sitzung | Raum | klinische Notiz |
| `psicologia` | Patientin oder Patient | Therapeutin oder Therapeut | Sitzung | Behandlungsraum | klinische Notiz |
| `nutricion` | Patientin oder Patient | Spezialistin oder Spezialist | Beratung | Behandlungsraum | Verlaufsnotiz |
| `fisioterapia` | Patientin oder Patient | Physiotherapeutin oder Physiotherapeut | Sitzung | Raum | Behandlungsnotiz |
| `tutorias` | Schülerin oder Schüler | Lehrkraft | Unterricht | Unterrichtsraum | Lernstandsnotiz |
| `coaching` | Kundin oder Kunde | Coach | Sitzung | Raum | Verlaufsnotiz |
| `generico` (Standard) | Kundin oder Kunde | Fachkraft | Sitzung | Raum | Verlaufsnotiz |

### Anwendungsbeispiele

| Praxis | So nutzt sie das System |
|---|---|
| **Gemeindenahes Zentrum für Psychologie** | Individuelle Tarife je nach Situation der Person, Aufteilung 80/20 mit dem Verein, eingeschaltete Spenden und ein WhatsApp-Bot für Belege. |
| **Praxis für Ernährungsberatung** | Eine Spezialistin plant Beratungen im Zweiwochentakt als Serie alle 2 Wochen; in der Verlaufsnotiz stehen Gewicht und Ziele; bezahlt wird per Zahlungslink vor jeder Beratung. |
| **Praxis für Physiotherapie** | Drei Räume und fünf Fachkräfte; der Kalender verhindert, dass ein Raum doppelt belegt wird; zu jeder Sitzung gibt es eine Behandlungsnotiz; die Koordination sieht die Anwesenheit je Fachkraft unter „Berichte“. |
| **Nachhilfezentrum** | Schülerinnen und Schüler haben wöchentlich Unterricht, in Unterrichtsräumen oder im unbegrenzten virtuellen Raum; die Lehrkräfte bestätigen die Anwesenheit und schreiben Lernstandsnotizen für die Familien. |
| **Professionelles Coaching** | Kundinnen und Kunden mit wöchentlichen Sitzungen; jeder Coach erstellt seinen eigenen Zahlungslink; keine Spenden. |

> [!TIP]
> In diesem Handbuch stehen die Bezeichnungen der gemeindenahen Psychologie. In deinem System
> stehen die deiner Branche, auch im WhatsApp-Bot.

### Wie du eine KI bittest, dir beim Bearbeiten oder Anpassen an dein Geschäft zu helfen

Ein KI-Assistent (ChatGPT, Claude, Gemini, Copilot oder der, den du sonst nutzt) kann dir
helfen, Farben auszusuchen, die Texte der Website zu schreiben oder Änderungen für die Person
vorzubereiten, die programmiert. Programmieren musst du dafür nicht können, du musst der KI nur
**guten Kontext** geben.

```mermaid
flowchart LR
  A["1. Erkläre dein Geschäft"] --> B["2. Sag, was du ändern willst"]
  B --> C["3. Teile Screenshots oder Dateien"]
  C --> D["4. Bitte um ein klares Format"]
  D --> E["5. Prüfe und teste vor dem Veröffentlichen"]
```

**1. Was du erzählst**

- Was für eine Praxis du hast, für wen du da bist und in welcher Stadt.
- Dass du **Consultorio Abierto** nutzt, ein Open-Source-System für Termine.
- Was du erreichen willst („es soll wärmer wirken“, „da soll *Patient* stehen und nicht *Nutzer:in*“).
- Was sich nicht ändern darf (zum Beispiel die Aufteilung der Zahlungen).

**2. Was du mitgibst**

| Für … | Gib mit |
|---|---|
| Farben und Schriften | Einen Screenshot deiner Website und dein Logo als Bild |
| Texte der Website | Den Screenshot der Startseite und die aktuellen Texte |
| Anpassungen, die jemand programmiert | Die Dateien, die das [technische Handbuch](manual-tecnico.md#19-wie-du-eine-ki-bittest-dir-beim-bearbeiten-oder-anpassen-an-dein-geschäft-zu-helfen) nennt |

> [!WARNING]
> Gib niemals Passwörter, Schlüssel (`SUPABASE_SERVICE_ROLE_KEY`, Schlüssel von Stripe oder
> Mercado Pago), die Datei `.env` oder Daten von Klientinnen und Klienten weiter.

**3. Beispielanweisungen zum Kopieren**

- *Farben*: „Ich habe eine Praxis für Ernährungsberatung in Puebla. Mein Logo ist olivgrün
  (#6B7A2E). Ich nutze Consultorio Abierto, das einen Editor mit 6 Farben hat: Akzent, Text,
  Hintergrund, Karten, Rahmen und Nebentext. Schlag mir die 6 Codes im Format #RRGGBB vor, so
  dass der Text gut lesbar ist (Kontrast 4,5 zu 1 oder mehr), und erkläre jeden einzelnen.“
- *Texte*: „Schreib die Überschrift, den Haupttext, das Leitbild und sechs Angebote für die
  Startseite eines Nachhilfezentrums für die Mittelstufe. Nahbarer Ton, ohne zu übertreiben.
  Jedes Angebot mit kurzem Titel und einem Satz.“
- *Art der Praxis*: „Ich möchte Consultorio Abierto für eine Musikschule verwenden. Welche
  Wörter würdest du für betreute Person, Fachkraft, Termin, Ort und Notiz nehmen?“

**4. Vor dem Veröffentlichen**

1. Füge die Farben unter **Erscheinungsbild** ein und sieh dir die Vorschau an: Erscheint ein
   Hinweis zum Kontrast, bitte die KI um einen anderen Vorschlag.
2. Lies die Texte laut vor: Steht da, was du wirklich anbietest?
3. Änderungen am Code gibst du an die Person weiter, die programmiert, zusammen mit der
   Prüfliste aus dem technischen Handbuch: Ohne Test wird nichts veröffentlicht.

---

## 11. Am Handy benutzen

Das ganze System läuft auf Handy, Tablet und Computer und mit jedem Betriebssystem, solange der
Browser aktuell ist (Chrome, Edge, Firefox oder Safari ab 2023).

| Portal für Fachkräfte | Bereich der Koordination | Kalender |
|---|---|---|
| <img src="../img/celular/terapeuta-mis-pacientes.png" alt="Meine Nutzer:innen am Handy" width="230"> | <img src="../img/celular/admin-aprobaciones.png" alt="Freigaben am Handy" width="230"> | <img src="../img/celular/admin-calendario.png" alt="Kalender am Handy" width="230"> |

- **Fachkräfte**: Unten gibt es eine Leiste mit Kalender, Nutzer:innen, Bestätigen und Anträge; alles andere steckt hinter ☰.
- **Koordination**: Das komplette Menü steckt hinter ☰.
- Breite Tabellen schiebst du mit dem Finger zur Seite.

> [!TIP]
> Am Handy kannst du das System über das Menü des Browsers auf den Startbildschirm legen („Zum
> Startbildschirm hinzufügen“) und dann mit einem Tippen öffnen.

---

## 12. KI-Assistent

Hat deine Organisation ihn aktiviert, erscheint im Verwaltungsbereich unten rechts der Button
**Assistent**. Das ist ein Chat, der dir erklärt, wie du das System benutzt, und dir beim
Schreiben von Texten hilft (Mitteilungen, Erinnerungen, Nachrichten). Er sieht die Daten im
System nicht und ändert nichts für dich: Er nennt dir die Schritte, und du führst sie aus.

| Koordination am Computer | Koordination am Handy |
|---|---|
| ![Geöffneter Assistent im Bereich der Koordination](../img/escritorio/asistente.png) | <img src="../img/celular/asistente.png" alt="Assistent am Handy" width="260"> |

| Fachkraft am Computer | Fachkraft am Handy |
|---|---|
| ![Geöffneter Assistent im Portal für Fachkräfte](../img/escritorio/asistente-profesional.png) | <img src="../img/celular/asistente-profesional.png" alt="Assistent des Portals am Handy" width="260"> |

*Die Screenshots zeigen den Testmodus: Die Antwort ist ein fester Text und kommt nicht von einem
KI-Modell. Ist der Assistent wirklich aktiviert, erklärt die Antwort die einzelnen Schritte.*

### 12.1 So benutzt du ihn

1. Öffne deinen Bereich und tippe auf **Assistent** (am Handy über der unteren Leiste).
2. Schreibe deine Frage und tippe auf **Senden** (oder drücke Enter; Shift + Enter macht einen
   Zeilenumbruch). Ist der Chat noch leer, kannst du auch eine der Beispielfragen antippen.
3. Lies die Antwort und führe die Schritte auf deinem Bildschirm aus.
4. Um von vorn anzufangen, tippe auf **Neue Unterhaltung** (der runde Pfeil oben; er erscheint,
   sobald es Nachrichten gibt). Zum Schließen tippe auf **X** oder drücke Esc.

Die Unterhaltung wird nicht gespeichert: Sie verschwindet, wenn du die Seite neu lädst oder den
Tab schließt.

### 12.2 Was du ihn fragen kannst

| Deine Rolle | Beispiele |
|---|---|
| Koordination | „Wie erfasse ich eine Zahlung?“, „Was bedeutet ‚Pausiert‘?“, „Wie plane ich eine wöchentliche Serie von Sitzungen?“, „Schreib eine Mitteilung, dass wir vom 24. bis 26. Dezember wegen Ferien geschlossen haben.“ |
| Fachkraft | „Wie bestätige ich einen Termin?“, „Was passiert, wenn ich die klinische Notiz nicht schreibe?“, „Hilf mir, eine Erinnerung an die Sitzung morgen um 17 Uhr zu schreiben.“ |
| Lesen | „Was bedeuten die kostenlosen Tarife im Bericht?“, „Was zeigt die Wochenabrechnung?“ |
| Kalender | „Wie beantrage ich eine Veranstaltung?“, „Wer gibt meine Veranstaltungsanträge frei?“ |

In anderen Arten von Praxen verwendet der Assistent deren Wörter: in der Ernährungsberatung
„Wie ändere ich den Tarif eines Patienten?“, in der Nachhilfe „Schreib eine Mitteilung an die
Schülerinnen und Schüler, dass wir am Donnerstag in einem anderen Raum sind“.

### 12.3 Was er nicht macht

- **Er sieht deine Daten nicht.** Er weiß nicht, welche Termine, Zahlungen oder Personen es
  gibt. Fragst du nach etwas Konkretem („Wann ist Anas nächste Sitzung?“), sagt er dir, auf
  welcher Seite du es findest.
- **Er ändert nichts.** Er plant keine Termine, erfasst keine Zahlungen, gibt nichts frei und
  löscht nichts.
- **Er gibt keinen klinischen Rat** und stellt keine Diagnosen: Er hilft nur bei der Bedienung
  des Systems und bei Verwaltungsaufgaben.
- **Er kann sich irren.** Passt etwas nicht zu dem, was du siehst, klicke auf der Seite auf den
  Button **?** oder frag die Koordination.

> [!WARNING]
> **Schreibe keine personenbezogenen Daten** von Klientinnen und Klienten hinein (Namen,
> Telefonnummern, Anliegen, Notizen). Je nachdem, wie deine Organisation ihn eingerichtet hat,
> geht dein Text an einen KI-Anbieter oder wird auf dem Server der Organisation verarbeitet; der
> Hinweis oben im Chat sagt dir, was davon zutrifft. Wenn du einen Text brauchst, arbeite mit
> Platzhaltern: „Schreib eine Erinnerung für [Name] am [Tag]“.

### 12.4 Was jede Rolle sieht

Der Assistent erklärt nur Seiten, die du mit deinem Konto öffnen kannst, und er weiß, auf
welcher Seite du gerade bist.

| Rolle | Was er erklärt | Wenn du nach etwas anderem fragst |
|---|---|---|
| Koordination | Den ganzen Bereich der Koordination | Hier kannst du nach jeder Seite des Bereichs fragen |
| Fachkraft | Nur das eigene Portal (Kalender, Bestätigen, Nutzer:innen, Anträge, Zahlungen …) | Er antwortet, dass das für dein Konto nicht verfügbar ist und du die Koordination darum bitten sollst |
| Lesen | Nur Berichte | Ebenso |
| Kalender | Nur den Kalender und die Veranstaltungsanträge | Ebenso |

### 12.5 Wenn er nicht aktiviert ist oder nicht antwortet

- **Er ist nicht aktiviert:** Nur die Koordination sieht den Button; beim Öffnen steht dort,
  dass er noch aktiviert werden muss und was zu prüfen ist. Aktivieren kann ihn, wer das System
  installiert hat (technisches Handbuch, *KI-Assistent*). Das übrige Team sieht den Button nicht.
- **„Das geht zu schnell“:** Jede Person kann 20 Fragen pro Minute stellen. Warte eine Minute.
- **„Der Assistent konnte nicht antworten“:** Sag der Person Bescheid, die das System verwaltet; die
  Ursache liegt in der Konfiguration des Anbieters.

---

## 13. Problemlösung

| Symptom | Wahrscheinliche Ursache | Was du tun kannst |
|---|---|---|
| „Benutzername oder Passwort falsch“ | Du hast die E-Mail-Adresse statt des Benutzernamens eingegeben, oder Groß- und Kleinschreibung stimmen nicht | Nimm deinen **Benutzernamen**; weißt du ihn nicht mehr, frag die Koordination. |
| „Zu viele Versuche“ | Viele Fehlversuche hintereinander | Warte 15 Minuten oder bitte um ein temporäres Passwort. |
| Die E-Mail zum Zurücksetzen kommt nicht an | Sie liegt im Spam, oder der E-Mail-Versand ist nicht eingerichtet | Sieh im Spam nach; ist sie dort nicht, bitte die Koordination um ein temporäres Passwort. |
| „Der Code stimmt nicht“ (Zwei-Faktor-Authentifizierung) | Der Code hat schon gewechselt, oder die Uhrzeit am Handy ist falsch | Nimm den aktuellen Code und stelle die Uhrzeit am Handy auf automatisch. Nach 5 Versuchen warte 5 Minuten. |
| „Dein Konto ist inaktiv“ | Die Koordination hat das Konto deaktiviert | Bitte sie, es wieder zu aktivieren. |
| Die gewünschte Uhrzeit wird nicht angezeigt | Der Raum ist schon belegt | Wähle einen anderen Raum oder den virtuellen Raum. |
| Ich habe eine Zahlung erfasst, sehe sie aber nicht | Sie wartet auf Freigabe | Sieh unter *Meine Anträge* nach. |
| Meine Abrechnung ist angehalten | Es gibt Sitzungen ohne Notiz | Trage die Notizen unter *Heute bestätigen* nach. |
| Ich sehe den Button „Zahlungslink erstellen“ nicht | Die Online-Zahlung ist nicht aktiviert | Das übernimmt, wer das System installiert hat (technisches Handbuch, *Online-Zahlung*). |
| Beim Link steht „Zahlung fehlgeschlagen“ | Karte abgelehnt oder Zahlung abgebrochen | Erstelle einen neuen Link oder nimm eine andere Zahlungsart. |
| Ich sehe den Button „Assistent“ nicht | Der KI-Assistent ist nicht aktiviert | Bitte die Koordination darum; aktivieren kann ihn, wer das System installiert hat (technisches Handbuch, *KI-Assistent*). |

---

## 14. Häufige Fragen

**Kann ich es am Handy benutzen?** Ja, siehe [11](#11-am-handy-benutzen).

**Brauchen Klientinnen und Klienten ein Konto?** Nein. Sie nutzen die öffentliche Website und WhatsApp.

**Kann eine Fachkraft Personen sehen, die von anderen betreut werden?** Nein. Sie sieht nur ihre eigenen.

**Was ist, wenn ich beim Bestätigen einer Sitzung einen Fehler mache?** Bitte die Koordination, ihn zu korrigieren; die Änderung steht danach im Audit-Log.

**Werden die Daten gelöscht, wenn die Betreuung einer Person abgeschlossen wird?** Nein. Die Person wird mit ihrem Verlauf archiviert (Status **Abgeschlossen**).

**Warum kann eine Fachkraft Termine nicht direkt anlegen?** Damit Kalender und Geld noch einmal von der Koordination geprüft werden.

**Ist die Online-Zahlung Pflicht?** Nein. Sie ist optional, und die Organisation entscheidet darüber.

**Wo sehe ich, wie viel ich von jeder Zahlung bekomme?** Unter *Meine Zahlungen*.

**Wie ändere ich die Bezeichnungen (Patient, Sitzung …)?** Über die Branche, die bei der Installation gewählt wird ([10](#10-an-deine-praxis-anpassen-beispiele-je-branche)).

**Kann ich Farben und Schriften ohne Programmieren ändern?** Ja, unter *Erscheinungsbild* ([7.14](#714-erscheinungsbild-farben-schriften-und-bereiche-der-startseite)).

**Kann ich mein Logo einsetzen?** Das System zeigt den Anfangsbuchstaben des Namens in der Akzentfarbe. Für ein Logo als Bild muss jemand, der programmiert, eine Datei ändern (technisches Handbuch, *Erscheinungsbild*).

**Sieht der KI-Assistent die Akten, oder kann er etwas ändern?** Nein. Er erklärt nur, wie man das System benutzt, und hilft beim Schreiben von Texten ([12](#12-ki-assistent)).

**Kann mir eine KI beim Anpassen helfen?** Ja, mit gutem Kontext und wenn du alles prüfst, bevor du es veröffentlichst ([Anleitung](#wie-du-eine-ki-bittest-dir-beim-bearbeiten-oder-anpassen-an-dein-geschäft-zu-helfen)).

---

## 15. Sprache: wechseln und Übersetzungen korrigieren

Die App gibt es auf Spanisch, Englisch, vereinfachtem Chinesisch, Japanisch, Portugiesisch
und Deutsch, dazu Varianten für Lateinamerika, Großbritannien und Portugal.

**Sprache wechseln.** Nutze die Sprachauswahl (Übersetzungssymbol). Im System steht sie
unten im Menü, über deinem Namen; außerdem findest du sie unter dem Anmeldeformular und
unten auf der öffentlichen Website. Wenn du angemeldet bist, wird deine Wahl in deinem
Konto gespeichert und folgt dir auf jedes Gerät und in jeden Browser. Ohne Anmeldung wird
sie nur in diesem Browser gespeichert.

- Wer noch nichts gewählt hat, sieht die allgemeine Sprache der Plattform, die die
  Koordination unter *Einstellungen* wählt. Hat sie keine gewählt, gilt die Sprache der
  Installation ([technisches Handbuch, *Sprachen*](manual-tecnico.md#sprachen)); ist auch die nicht festgelegt, ist es mexikanisches Spanisch.
- Die Koordination kann die Sprache eines Kontos beim Anlegen oder Bearbeiten unter
  *Benutzerkonten* festlegen (Feld *Sprache*), damit die Person die App vom ersten Tag an
  in ihrer Sprache nutzt. Danach ändert jede Person ihre eigene über die Sprachauswahl.
  Ist die Person gerade angemeldet, kommt die Änderung spätestens nach 10 Minuten an.
- Datum und Zahlen richten sich nach der gewählten Sprache; Währung (MXN) und Zeitzone ändern sich nicht.
- Was das System speichert oder für eine andere Person vorbereitet (zum Beispiel die
  Zusammenfassung eines Antrags unter *Freigaben*), erscheint in der allgemeinen Sprache der Plattform, nicht in deiner.
- Den WhatsApp-Bot gibt es weiterhin nur auf Spanisch. Die E-Mail zum Zurücksetzen des
  Passworts ist für die ganze Installation dieselbe: Sie kommt in der Sprache, in der ihre
  Vorlage eingerichtet wurde.

**Übersetzungen korrigieren.** Die Übersetzungen sind mit Hilfe von KI entstanden und
wurden noch nicht von Muttersprachler:innen gelesen. Klingt ein Text schief oder ist er
falsch, eröffne auf GitHub ein Issue mit der Seite, dem Text, den du siehst, und wie er
lauten sollte. Wer programmiert, korrigiert ihn im Katalog der jeweiligen Sprache,
`web/src/idiomas/<idioma>.json` ([technisches Handbuch, *Sprachen*](manual-tecnico.md#sprachen)).

---

## 16. Glossar

| Begriff | Bedeutung |
|---|---|
| Akzent | Hauptfarbe von Buttons, Links und Details. Du änderst sie unter *Erscheinungsbild*. |
| Abschluss | Formales Ende der Betreuung einer Person. Ihr Verlauf bleibt erhalten. |
| Freigabe | Die Koordination prüft den Antrag einer Fachkraft. |
| KI-Assistent | Chat im Verwaltungsbereich, der die Bedienung des Systems erklärt und beim Schreiben von Texten hilft. Er sieht keine Daten und ändert nichts. |
| Audit-Log | Protokoll, wer was wann getan hat (Änderungen, Exporte, Zugriffe). |
| Wochenabrechnung | Berechnung, was jeder Fachkraft für die Woche zusteht. |
| Kontrast | Wie deutlich sich eine Farbe von einer anderen abhebt. Bei wenig Kontrast ist Text schlecht lesbar. |
| Tarif | Was eine Person pro Sitzung bezahlt. Kann auch $0 sein (kostenloser Platz). |
| Datenblatt | Akte einer Person: Angaben, Betreuung, Notizen, Sitzungen, Zahlungen und Dokumente. |
| Neuaufnahme | Anfrage, die über das öffentliche Formular hereinkommt. |
| Zahlungslink | Link, um online mit Stripe oder Mercado Pago zu bezahlen. |
| Branche | Art der Praxis (Psychologie, Ernährungsberatung, Nachhilfe …). Sie bestimmt die Bezeichnungen im System. |
| Notiz | Schriftlicher Eintrag nach jeder Sitzung (klinische Notiz, Verlaufsnotiz, Lernstandsnotiz …). |
| Onboarding | Anfangsangaben, die bei einer gerade aufgenommenen Person noch fehlen. |
| Saldoregelung | Was mit dem Bargeld passiert, das eine Fachkraft kassiert (übertragen oder ausgleichen). |
| Vorab freigeben | Jemanden, der sich über WhatsApp melden wird, im Voraus hinterlegen, damit der Assistent die Person aufnimmt. |
| Aufteilung | Wie sich jede Zahlung zwischen Organisation und Fachkraft aufteilt. |
| Serie | Sitzungen, die sich in einem festen Wochenabstand wiederholen, am selben Tag und zur selben Uhrzeit. |
| Thema | Kombination aus Farben, Schriften und Ecken, die du unter *Erscheinungsbild* auswählst. |
| Zwei-Faktor-Authentifizierung | Code vom Handy, der zusätzlich zum Passwort abgefragt wird. |
