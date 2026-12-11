# Coding Standards — Performance & Scheduling
# Load when: writing batch operations, cron jobs, computed fields on large models,
#            or any date comparison in business logic.

---

## Performance Rules

**Never search + loop — use search_read:**
```python
# WRONG — two queries + N field reads
records = self.env['sale.order'].search([...])
for r in records: print(r.name)

# CORRECT — single query
rows = self.env['sale.order'].search_read([...], fields=['name', 'amount_total'])
```

**Use read_group for aggregations** — never load all records to sum in Python.

**Add `index=True`** to any field used in domain filters on models with >10k rows.

**Relational field access inside a loop triggers N queries** — use `mapped()` before the loop to prefetch.

---

## Date / Datetime — Timezone Bug

Odoo stores all datetimes as UTC. User timezone applies only at display time.

```python
fields.Date.today()              # server date (UTC) — use for cron, internal logic
fields.Datetime.now()            # server datetime (UTC) — use for timestamps
fields.Date.context_today(self)  # user's local date — USE THIS for business rules and reports
```

**Common bug:** `delivery_date < fields.Date.today()` is wrong for clients in South Africa (UTC+2), UAE (UTC+4), India (UTC+5:30) — their "today" is ahead of the server UTC date.

Always use `context_today()` for any "today" comparison in business rules.

---

## `ir.cron` vs `ir.actions.server` vs `base_automation`

| | `ir.cron` | `ir.actions.server` | `base_automation` |
|---|---|---|---|
| Trigger | Time schedule | Manual / button | Record create / write / unlink |
| Use for | Nightly sync, weekly report, cleanup | One-time batch, confirm all drafts | Auto-email on confirm, set state on create |

**Cron job performance pattern — always paginate large datasets:**
```python
def action_process_batch(self):
    limit = 500
    offset = 0
    while True:
        records = self.env['my.model'].search([('state', '=', 'pending')],
                                               limit=limit, offset=offset)
        if not records:
            break
        records.with_context(mail_notrack=True)._process()
        offset += limit
        self.env.cr.commit()  # commit each batch — prevents full rollback on timeout
```
