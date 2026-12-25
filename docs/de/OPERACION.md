<!-- fuente: docs/OPERACION.md f86ef476b797 -->
# Betrieb: Backups, Monitoring und Wiederherstellung

[Español](../OPERACION.md) · [English](../en/OPERACION.md) · [简体中文](../zh-CN/OPERACION.md) · [日本語](../ja/OPERACION.md) · [Português](../pt-BR/OPERACION.md) · **Deutsch**

Eine kurze Anleitung für alle, die eine produktive Installation betreuen. Geh sie einmal
im Monat und nach jedem Vorfall durch.

## 1. Backups der Datenbank

Tägliche automatische Backups macht Supabase nur in den kostenpflichtigen Tarifen, und die
Wiederherstellung auf einen genauen Zeitpunkt (PITR) ist ein separates Add-on. Im
kostenlosen Tarif gibt es **keine Backups**: Mach sie selbst.

Manuelles Backup (dafür brauchst du den Connection String aus *Project Settings → Database*):

```bash
# Schema und Daten getrennt, komprimiert und mit Datum
pg_dump "$DB_URL" --schema=public --schema-only -Fc -f "respaldo_esquema_$(date +%F).dump"
pg_dump "$DB_URL" --schema=public --data-only   -Fc -f "respaldo_datos_$(date +%F).dump"
```

- Bewahre die Backups **verschlüsselt** (zum Beispiel mit `gpg -c archivo.dump`) und
  außerhalb von Supabase auf. Sie enthalten Gesundheitsdaten: nie in ein Repo, einen Chat
  oder unverschlüsselt in einen freigegebenen Ordner legen.
- Die Dateien aus dem Storage (Belege, unterschriebene Dokumente, Kopien des INE, des
  mexikanischen Ausweises) sind in `pg_dump` nicht enthalten. Lade sie mit der Supabase CLI
  oder über das Dashboard herunter.
- Empfohlene Häufigkeit: täglich, wenn jeden Tag gearbeitet wird, sonst mindestens
  wöchentlich.
- Behalte 4 wöchentliche und 3 monatliche Backups und lösche die ältesten.

### Automatisches Backup mit GitHub (optional)

Im Repository liegt `.github/workflows/respaldo.yml`. Der Workflow ist ab Werk
**ausgeschaltet**: Er tut nichts, bis du unter *Settings > Secrets and variables > Actions*
zwei Secrets hinterlegst:

- `RESPALDO_DB_URL`: der Connection String von Supabase (*Connect > Session pooler*).
- `RESPALDO_CLAVE`: ein langes Passwort zum Verschlüsseln (bewahre es in einem
  Passwortmanager auf; ohne dieses Passwort lässt sich das Backup nicht öffnen).

Jeden Tag führt er `pg_dump` aus, verschlüsselt das Ergebnis mit `gpg` und legt es für 7 Tage
als *Artifact* des Laufs ab (Actions > Respaldo > Lauf des Tages > *respaldo-cifrado*).
Nutze ihn nur in einem **privaten** Repository und lade Backups herunter, die du länger
behalten willst. So öffnest du eines: `gpg -d respaldo_AAAA-MM-DD.dump.gpg > respaldo.dump`
und danach `pg_restore` wie in Abschnitt 2. Die Dateien aus dem Storage sind nicht dabei.

## 2. Prüfen, ob das Backup funktioniert (jeden Monat)

Ein Backup, das nie wiederhergestellt wurde, ist nicht getestet.

```bash
supabase start && supabase db reset          # leere lokale Datenbank mit den Migrationen
pg_restore --data-only --disable-triggers -d "$LOCAL_DB_URL" respaldo_datos_AAAA-MM-DD.dump
psql "$LOCAL_DB_URL" -c "select count(*) from patients; select count(*) from sessions;"
```

## 3. Wenn etwas schiefgeht

1. **Eindämmen:** Bei einem Datenleck oder unbefugten Zugriff deaktivierst du das Konto
   unter */admin/usuarios* (seit Migration 046 sperrt das auch den Zugriff auf die
   Datenbank) und erneuerst die Schlüssel in Supabase (*Project Settings → API*).
2. **Ausmaß feststellen:** Sieh in `audit_log` nach (wer was wann getan hat) und in den Logs
   von Vercel und Supabase (*Logs → API / Auth / Postgres*).
3. **Wiederherstellen:** Hole nur das Nötige aus dem neuesten Backup zurück.
4. **Informieren:** Die LFPDPPP (das mexikanische Datenschutzgesetz) verlangt, die
   Betroffenen unverzüglich zu informieren, wenn eine Datenschutzverletzung ihre Rechte
   erheblich beeinträchtigt.
5. **Festhalten:** Schreib auf, was passiert ist und was du geändert hast, damit es nicht
   wieder vorkommt.

## 4. Mindestmaß an Monitoring

| Was | Wie |
|---|---|
| Die Website antwortet | Ein kostenloser externer Monitor (UptimeRobot, Better Stack), der alle 5 min `/` und `/login` aufruft. |
| Serverfehler | Logs von Vercel; für Alarme verbindest du Sentry oder einen *Log Drain*. |
| Der Bot läuft | Monitor auf `GET /health` des Bots. |
| Auslastung der Datenbank | *Supabase → Reports*: Verbindungen, CPU und Größe. |

## 5. Aufbewahrung personenbezogener Daten

Das System löscht Daten noch nicht automatisch. Bis dahin gilt:

- `contact_messages` und abgelehnte `intake_submissions`: Lösche alles, was älter als
  12 Monate ist.
- `audit_log` speichert IP-Adresse und Browser: Lege fest, wie lange du das aufbewahrst
  (Vorschlag: 2 Jahre), und bereinige, was älter ist.
- Akten von Patientinnen und Patienten, deren Behandlung abgeschlossen ist: Bewahre sie so
  lange auf, wie es die geltende Vorschrift für Patientenakten verlangt, und lösche oder
  anonymisiere sie danach.
- Beantworte ARCO-Anträge (nach mexikanischem Recht: Auskunft, Berichtigung, Löschung und
  Widerspruch), die an die Adresse aus `siteConfig.privacy.contactEmail` gehen, innerhalb
  von höchstens 20 Werktagen.
