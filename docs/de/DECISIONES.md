<!-- fuente: docs/DECISIONES.md 876cbe0ecc0a -->
# Standardentscheidungen

[Español](../DECISIONES.md) · [English](../en/DECISIONES.md) · [简体中文](../zh-CN/DECISIONES.md) · [日本語](../ja/DECISIONES.md) · [Português](../pt-BR/DECISIONES.md) · **Deutsch**

So ist Consultorio Abierto nach der Installation eingestellt, und das sind die Gründe.
Jede Entscheidung lässt sich ändern, ohne den Code anzufassen (außer wo es dabeisteht);
hier erfährst du, an welcher Stelle. Die Grundregel: **Der Standardwert ist immer der
sicherste**, und wer installiert, entscheidet, ob er ihn lockert.

| # | Entscheidung | Standardwert | Wo du sie änderst |
|---|---|---|---|
| 1 | Art der Praxis | `generico` | `NEXT_PUBLIC_NICHO` (und `NICHO` beim Bot) |
| 2 | Online-Zahlung | Ausgeschaltet | `PAGOS_EN_LINEA` und die Schlüssel des Anbieters |
| 3 | Personen unter 18 im öffentlichen Formular | Online nicht möglich | `NEXT_PUBLIC_ACEPTA_MENORES=true` |
| 4 | CSV der Klientinnen und Klienten | Ohne Anliegen, Notizen und Notfallkontakt | `EXPORTAR_DATOS_SENSIBLES=true` |
| 5 | Erstes Konto der Koordination | Nur mit `CLAVE_INSTALACION` unter `/instalar` | Variable beim Hoster |
| 6 | Installation der Datenbank | Eine SQL-Datei zum Einfügen | `supabase/instalacion-completa.sql` |
| 7 | Hosting und Anbieter | Entscheidet, wer installiert | README, „Wo du es veröffentlichen kannst“ |
| 8 | Automatische Backups | Ausgeschaltet | Secrets `RESPALDO_DB_URL` und `RESPALDO_CLAVE` in GitHub |
| 9 | Bibliotheken des Bots | Auf Versionen mit Sicherheitspatches aktualisiert | `bot/requirements.txt` |
| 10 | Datenschutzhinweise | Vorlage | Variablen für die rechtlichen Angaben und anwaltliche Prüfung |
| 11 | Reihenfolge der Branches | `refactor/logica-central` → `auditoria-calidad-2026-12` → `docs-manuales-cuentas` | (bereits in `main` zusammengeführt) |

---

## 1. Standardmäßig die allgemeine Branche

**Warum:** Das System ist für eine Organisation für gemeindenahe Psychologie entstanden,
aber die meisten, die es installieren, sind keine. Mit `generico` spricht es von
„Kunden“, „Fachkräften“, „Sitzungen“ und „Räumen“, und das passt auf fast jede Praxis,
die mit Terminen arbeitet. Die ursprünglichen Bezeichnungen gibt es weiterhin als
`psicologia-comunitaria`.

- An der Datenbank ändert sich nichts: Die Tabellen heißen weiter `patients`,
  `therapists` usw. Die Branche ändert nur, was auf dem Bildschirm steht.
- Was das System ausmacht, bleibt in jeder Branche gleich: ein eigener Tarif pro Person
  (auch kostenlos) und die Aufteilung zwischen Organisation und Fachkraft. Arbeitest du
  allein, setzt du den Anteil der Fachkraft einfach auf 100.
- Spenden erscheinen nur bei `psicologia-comunitaria` (oder mit
  `NEXT_PUBLIC_DONATIVOS_ACTIVOS=true`).

## 2. Die Online-Zahlung ist ab Werk ausgeschaltet

**Warum:** Wer online kassiert, muss ein Konto bei einem Anbieter eröffnen, dessen
Gebühren und Bedingungen akzeptieren und sich um Rückerstattungen kümmern. Das
entscheidet, wer die Praxis betreibt, nicht die Software. Auch ohne Online-Zahlung
funktioniert das System vollständig, mit Bargeld und Überweisung.

So ist dafür gesorgt, dass du sie gefahrlos einschalten kannst:
- Fehlt ein Schlüssel, stürzt das System nicht ab: Es läuft ohne Online-Zahlung weiter
  und vermerkt das im Log (nur die Namen der Variablen).
- Eine Zahlung wird **erst** erfasst, wenn der Anbieter sie bestätigt, mit geprüfter
  Signatur und exakt passendem Betrag; nie aufgrund dessen, was der Browser meldet.
- Erfasst wird sie über die zentrale Zahlungsregel (`registrarPago`), mit derselben
  Aufteilung wie eine Überweisung, und sie wird nicht doppelt gebucht, wenn die
  Benachrichtigung mehrmals kommt.
- Klientinnen und Klienten brauchen kein Konto: Sie bekommen einen Link.
- Keine SDKs (nur `fetch` und `node:crypto`): weniger Abhängigkeiten, die du pflegen musst.

## 3. Minderjährige: online standardmäßig nicht möglich

**Warum:** In Mexiko dürfen Gesundheitsdaten von Minderjährigen nur mit Einwilligung der
Sorgeberechtigten oder des Vormunds verarbeitet werden, und das öffentliche Formular kann
weder das Alter noch dieses Verhältnis prüfen. Standardmäßig fehlt deshalb die Option
„< 18“, und das Formular bittet darum, sich an die Organisation zu wenden. Diese kann die
Person nach einem Gespräch mit den Sorgeberechtigten im Verwaltungsbereich anlegen.

Mit `NEXT_PUBLIC_ACEPTA_MENORES=true` nimmt das Formular auch Minderjährige an und
**verlangt** Name und Telefonnummer von Mutter, Vater oder Vormund sowie das Häkchen zur
Einwilligung. Der Server prüft das auch dann, wenn jemand das Formular umgeht, und der
Zeitpunkt der Einwilligung wird gespeichert (`guardian_consent_at`). Hole anwaltlichen Rat
ein, bevor du das einschaltest.

## 4. CSV standardmäßig ohne sensible Daten

**Warum:** Für eine heruntergeladene Datei gelten weder die Berechtigungen noch das
Audit-Log des Systems: Sie lässt sich weiterleiten oder bleibt auf einem Laptop oder in
einem freigegebenen Ordner liegen. Die CSV der Klientinnen und Klienten enthält, was du für
den Betrieb brauchst (Name, Kontakt, Status, Tarif, Fachkraft), aber nicht das Anliegen, die
Notizen der Koordination und den Notfallkontakt. Mit `EXPORTAR_DATOS_SENSIBLES=true` sind
sie dabei. Nur die Koordination kann exportieren, und jeder Export wird protokolliert.

## 5. Erstes Konto mit Installationsschlüssel

**Warum:** Ein frisch deploytes System hat noch keine Konten. Könnte man unter `/instalar`
das erste ohne Weiteres anlegen, hätte jeder die Kontrolle, der die URL vor dir findet.
Deshalb fragt die Seite nach `CLAVE_INSTALACION` (den Schlüssel kennt nur, wer das Hosting
eingerichtet hat), begrenzt die Versuche und verschwindet, sobald es ein Konto der
Koordination gibt.

## 6. Installation der Datenbank in einer einzigen Datei

**Warum:** Für die Supabase CLI brauchst du ein Terminal und Docker, für das Einfügen einer
Datei in den SQL Editor nicht. Die Datei wird aus `supabase/migrations/` erzeugt, und die CI
prüft, dass sie aktuell ist. Zwischen den Migrationen steht jeweils ein `COMMIT`, weil der
SQL Editor alles als eine einzige Abfrage schickt und einige neue Enum-Werte erst bestätigt
sein müssen, bevor man sie verwenden kann. Getestet wurde das in Postgres 16 auf beide Arten
(in einem Durchlauf und Anweisung für Anweisung).

## 7. Hosting und Anbieter wählt, wer installiert

Das Projekt läuft bei jedem Node.js-Hoster. Das README fasst zusammen, was die kostenlosen
Tarife heute sagen, jeweils mit Quelle. Achtung: Der kostenlose Tarif von Vercel ist laut
dessen Bedingungen nur für private oder nicht kommerzielle Nutzung gedacht.

## 8. Automatische Backups sind ausgeschaltet

**Warum:** Sie enthalten Gesundheitsdaten. Der Workflow `respaldo.yml` tut nichts, bis du
seine Secrets hinterlegst. Ist er aktiv, verschlüsselt er jedes Backup mit einem Passwort,
das nur du kennst, und bewahrt es 7 Tage auf. Nutze ihn nur in einem privaten Repository.
Supabase Free macht keine Backups: siehe `docs/OPERACION.md`.

## 9. Bibliotheken des Bots

`Pillow` und `python-multipart` wurden entfernt (der Bot nutzt sie nicht, also gibt es
weniger Angriffsfläche). `fastapi` wurde auf 0.125, `starlette` auf 0.50 und `python-dotenv`
auf 1.2.4 aktualisiert, damit die Sicherheitspatches dabei sind. Die CI installiert die
Abhängigkeiten und importiert den Bot, um zu prüfen, dass er startet. Probiere vor dem
Produktivbetrieb in deiner Testumgebung einen echten Ablauf mit WhatsApp durch: Für die
Abläufe des Bots gibt es noch keine Tests.

## 10. Datenschutzhinweise: eine Vorlage

`/aviso-de-privacidad` ist eine Vorlage für das mexikanische Bundesgesetz zum Schutz
personenbezogener Daten im Besitz von Privaten (Ley Federal de Protección de Datos
Personales en Posesión de los Particulares). Sie wird über Variablen ausgefüllt
(`NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`)
und **muss anwaltlich geprüft werden**, bevor du öffentlich startest. `/instalar` warnt,
solange noch die Beispielwerte drinstehen.

## 11. Reihenfolge der Branches

Die drei früheren Arbeits-Branches bauten linear aufeinander auf (jeder ging aus dem
vorherigen hervor) und ließen sich deshalb in dieser Reihenfolge ohne Konflikte
zusammenführen: zentrale Logik, Qualitätsaudit und Handbücher mit Konten. Die Arbeit an
Branchen, Online-Zahlung und Installation kam darauf und ging mit grüner CI nach `main`.

## 12. Eigenes Design und Editor für das Erscheinungsbild

Das Projekt ist aus einem echten System mit eigener Marke entstanden. Damit die offene
Version diese Identität nicht kopiert, wurde sie durch eine neutrale ersetzt: helles Thema
„Salvia“, freie Schriften von Google, ein Markenzeichen mit dem Anfangsbuchstaben des Namens
und neue Beispieltexte. Außerdem kann jede Installation ihr Erscheinungsbild ohne
Programmieren unter **Panel → Erscheinungsbild** ändern (5 Themen, 6 Farben, 2 Schriften,
Ecken und Reihenfolge der Bereiche auf der Startseite).

- Gespeichert wird es in `system_config` (Schlüssel `apariencia`), damit keine weitere
  Tabelle nötig ist; Migration 049 erlaubt der Öffentlichkeit, nur diesen einen Schlüssel
  zu lesen.
- Die Werte laufen immer durch `normalizarApariencia`: Nur Farben im Format `#RRGGBB` und
  fest vorgegebene Optionen landen im CSS.
- Die Klassennamen `brand-teal`, `brand-purple` … sind geblieben, um nicht Hunderte Dateien
  anfassen zu müssen; welche Farbe sie haben, bestimmt das Thema.
- Die Website hält das Erscheinungsbild 10 Sekunden lang im Zwischenspeicher, damit sie
  nicht bei jedem Besuch die Datenbank abfragt.
