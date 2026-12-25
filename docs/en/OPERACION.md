<!-- fuente: docs/OPERACION.md f86ef476b797 -->
# Operations: backups, monitoring and recovery

[Español](../OPERACION.md) · **English** · [简体中文](../zh-CN/OPERACION.md) · [日本語](../ja/OPERACION.md) · [Português](../pt-BR/OPERACION.md) · [Deutsch](../de/OPERACION.md)

A short guide for whoever maintains an installation in production. Go through it once
a month and after any incident.

## 1. Database backups

Supabase only makes automatic daily backups on paid plans, and
point-in-time recovery (PITR) is a separate add-on. On the free
plan **there are no backups**: make them yourself.

Manual backup (you need the connection string from *Project Settings → Database*):

```bash
# Schema and data separately, compressed and dated
pg_dump "$DB_URL" --schema=public --schema-only -Fc -f "respaldo_esquema_$(date +%F).dump"
pg_dump "$DB_URL" --schema=public --data-only   -Fc -f "respaldo_datos_$(date +%F).dump"
```

- Store the backups **encrypted** (for example `gpg -c archivo.dump`) and outside
  Supabase. They contain health data: never put them in a repo, a chat or an
  unencrypted shared folder.
- Storage files (receipts, signed documents, INE cards, which are Mexico's voter ID) aren't included in
  `pg_dump`. Download them with the Supabase CLI or from the dashboard.
- Suggested frequency: daily if there is activity every day; at least weekly.
- Keep 4 weekly and 3 monthly backups; delete the older ones.

### Automatic backup with GitHub (optional)

The repository includes `.github/workflows/respaldo.yml`. It comes **turned off**: it does
nothing until you add two secrets in *Settings > Secrets and variables > Actions*:

- `RESPALDO_DB_URL`: the Supabase connection string (*Connect > Session pooler*).
- `RESPALDO_CLAVE`: a long password for encryption (keep it in a password
  manager; without it, the backup can't be opened).

Every day it runs `pg_dump`, encrypts the result with `gpg` and keeps it for 7 days as an *artifact* of the
run (Actions > Respaldo > that day's run > *respaldo-cifrado*). Use it only in a
**private** repository, and download any backups you want to keep longer.
To open one: `gpg -d respaldo_AAAA-MM-DD.dump.gpg > respaldo.dump` and then
`pg_restore` as in section 2. It doesn't include the Storage files.

## 2. Test that the backup works (every month)

A backup that has never been restored hasn't been tested.

```bash
supabase start && supabase db reset          # empty local database with the migrations
pg_restore --data-only --disable-triggers -d "$LOCAL_DB_URL" respaldo_datos_AAAA-MM-DD.dump
psql "$LOCAL_DB_URL" -c "select count(*) from patients; select count(*) from sessions;"
```

## 3. If something breaks

1. **Contain it:** if there's a leak or unauthorized access, deactivate the account in
   */admin/usuarios* (since migration 046, that cuts off its access to the database) and
   rotate the keys in Supabase (*Project Settings → API*).
2. **Measure it:** check `audit_log` (who did what and when) and the logs from
   Vercel and Supabase (*Logs → API / Auth / Postgres*).
3. **Restore** only what you need from the most recent backup.
4. **Notify:** the LFPDPPP (Mexico's private-sector data protection law) requires you to inform the people affected
   immediately when a breach significantly affects their rights.
5. **Write down** what happened and what changed, so it doesn't happen again.

## 4. Minimum monitoring

| What | How |
|---|---|
| The site responds | A free external monitor (UptimeRobot, Better Stack) on `/` and `/login` every 5 min. |
| Server errors | Vercel logs; for alerts, connect Sentry or a *log drain*. |
| The bot is alive | A monitor on the bot's `GET /health`. |
| Database usage | *Supabase → Reports*: connections, CPU and size. |

## 5. Personal data retention

The system doesn't delete data automatically yet. In the meantime:

- `contact_messages` and rejected `intake_submissions`: delete the ones that are
  more than 12 months old.
- `audit_log` stores the IP address and browser: decide how long to keep them
  (suggested: 2 years) and clear out anything older.
- Records of discharged patients: keep them for as long as the regulations
  on clinical records require, and then delete or anonymize them.
- Respond to the ARCO requests (Mexico's rights to access, correct, delete or object to the use of personal data) that arrive at the
  `siteConfig.privacy.contactEmail` address within 20 business days.
