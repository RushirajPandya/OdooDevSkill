# Odoo — Database Operations Guide

For DB restore, duplication, anonymization, sequence fixes, and constraint resolution. Read before producing anything for DB_OPS work type.

---

## Pre-Flight — Before Any DB Operation

```
[ ] Identify source and target databases clearly (never assume)
[ ] Confirm target environment (dev / staging / production)
[ ] Take a backup of the TARGET database before touching it
[ ] Confirm Odoo server is STOPPED on target before restore
[ ] Confirm no active users on target during operation
[ ] Document the rollback step before starting
```

---

## Restore Production → Staging / Dev

1. Dump production database (`pg_dump -Fc`)
2. Drop and recreate the target database
3. Restore the dump (`pg_restore`)
4. **Anonymize before giving to any developer** (see section below)
5. Update `web.base.url` and `web.base.url.freeze` in `ir_config_parameter` to staging URL
6. Disable outbound mail — set test mail server in Settings → Technical → Outgoing Mail, or disable the mail server entirely
7. If Odoo version differs: run `./odoo-bin -d staging_db -u all --stop-after-init`

---

## Anonymization — Before Sharing DB with Developers

Never share a production database without anonymizing personal data. GDPR/privacy obligation.

Fields to clear at minimum:

**`res_partner`** — email, phone, mobile, street, name (keep company names, anonymize individual names)

**`res_users`** — reset passwords via Odoo after restore: Settings → Users → Reset Password (do not update the hash directly)

**`payment_provider`** — client_id, client_secret, journal_id

**`ir_config_parameter`** — clear all keys matching:
- `%api_key%`
- `%secret%`
- `%token%`
- `%password%`
- Any integration-specific keys your project added

---

## Fix Broken Sequences

After bulk import or pg_restore, PostgreSQL sequences fall out of sync. Symptoms: `duplicate key value violates unique constraint` on next record creation.

```sql
-- Fix all Odoo model sequences in one pass
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT sequence_name
        FROM information_schema.sequences
        WHERE sequence_schema = 'public'
    LOOP
        EXECUTE format(
            'SELECT setval(%L, COALESCE((SELECT MAX(id) FROM %I), 1))',
            r.sequence_name,
            replace(r.sequence_name, '_id_seq', '')
        );
    END LOOP;
END $$;
```

Run this after any restore or bulk import.

---

## Resolve Constraint Violations

When a module install/upgrade fails with `UniqueViolation` or `ForeignKeyViolation`:

- **Duplicates** — query the failing table, group by the unique columns, find COUNT > 1. Merge or delete the duplicate keeping the most complete record.
- **Orphaned records** — query the child table for rows whose parent ID no longer exists in the parent table. Delete or reassign to a valid parent.
- Never delete without confirming the record is not referenced elsewhere.

---

## Duplicate a Database

Preferred: **Settings → Database Manager → Duplicate** (safest, Odoo handles filestore too).

Via PostgreSQL directly (server must be stopped): `createdb new_db -T source_db`

After duplication: update `web.base.url` in `ir_config_parameter`.

---

## Odoo.sh Specific Operations

```
Restore: Odoo.sh dashboard → Production → Backups → Restore to Staging
Duplicate: Odoo.sh dashboard → Staging → Duplicate branch
Shell access: Odoo.sh → branch → Shell tab
Logs: Odoo.sh → branch → Logs tab (filter by level)
```

On Odoo.sh, never run `pg_dump`/`pg_restore` manually — use the dashboard. Direct DB access is restricted.

---

## Neutralize a Restored DB (Checklist)

```
[ ] web.base.url updated to staging URL
[ ] Outgoing mail server disabled or pointed to test SMTP
[ ] Scheduled actions disabled (or set to manual trigger only)
[ ] Payment providers set to test mode
[ ] API keys / integration credentials cleared
[ ] ir.config_parameter values reviewed for environment-specific keys
[ ] User passwords reset (avoid using production passwords in dev)
[ ] Filestore copied alongside the DB (attachments will 404 without it)
```

**Filestore location:** `data_dir` from odoo.conf → `filestore/{db_name}/`
Always copy filestore when copying the database, or attachments will be missing.

---

## Rollback Plan

Always document before starting:

```
Operation:   Restore prod to staging
Rollback:    Re-restore from backup taken at [timestamp]
Backup path: /backups/staging_before_restore_[date].dump
Time needed: ~15 minutes
Who to notify: [team lead] if rollback needed
```

If production is affected: stop Odoo immediately, restore from the pre-operation backup, start Odoo, verify record counts match.
