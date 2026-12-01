# Odoo — Integration Guide

For connecting Odoo to external systems (payment gateways, government APIs, logistics, third-party ERPs). Read before producing anything for INTEGRATION work type.

---

## Which API Mode to Use

| Scenario | Use |
|---|---|
| External system reads/writes Odoo data | XML-RPC (`/xmlrpc/2/object`) |
| External system sends events to Odoo | HTTP Controller (`auth='public'`, `csrf=False`, `type='json'`) |
| Odoo calls external system | `requests.post()` in a model method or `ir.cron` |
| Heavy async / large data / retries | OCA `queue_job` |

---

## Inbound Webhook (External → Odoo)

Build a `http.Controller` with `auth='public'`, `csrf=False`.

Odoo-specific: get JSON body with `request.get_json_data()`, not `request.jsonrequest`.

---

## Idempotency — Last Line of Defense

Add a `UNIQUE` constraint on the external reference field. Even if your duplicate check fails, the DB rejects the insert.

```python
_sql_constraints = [
    ('unique_external_ref', 'UNIQUE(external_ref)', 'This event was already received.'),
]
```

Same webhook fires twice → first insert succeeds, second raises `IntegrityError` → caught → return `{'status': 'ok', 'duplicate': True}`.

---

## Outbound Call Rules (Odoo → External)

1. **API keys from `ir.config_parameter`** — read at runtime: `self.env['ir.config_parameter'].sudo().get_param('my_integration.api_key')`. Never hardcoded.
2. **Log to chatter** — `self.message_post(body=...)`. Team sees sync history without touching server logs.
3. **Store `external_id` on the Odoo record** — link back to the external system for debugging.

---

## OAuth 2.0 — Token Storage and Auto-Refresh

Many APIs use expiring Bearer tokens. Store and refresh using `ir.config_parameter`:

- Store: `my_integration.access_token` and `my_integration.token_expires`
- On each outbound call: check if `token_expires` has passed → refresh if so
- Refresh: POST to token URL with `client_id` + `client_secret` (both from `ir.config_parameter`)
- Buffer: subtract 60 seconds from `expires_in` before storing expiry
- If refresh fails: raise `UserError` — do not proceed with no token

**All 4 values** (`access_token`, `token_expires`, `client_id`, `client_secret`) live in `ir.config_parameter`. Never in source.

---

## API Key Storage Pattern

Ship config parameter records with **empty values** in `data/`. Document which keys to fill.

```python
# ir.config_parameter keys to document in your module's README:
my_integration.api_url
my_integration.api_key
my_integration.webhook_secret
my_integration.client_id      # OAuth only
my_integration.client_secret  # OAuth only
```

Client fills values in: Settings → Technical → System Parameters.

---

## Integration Log Model — What to Track

Every integration needs a log model with these fields minimum:

```
external_ref   Char       — unique ID from external system (UNIQUE constraint)
direction      Selection  — 'in' (inbound) or 'out' (outbound)
state          Selection  — received / processed / error / duplicate
payload        Text       — raw request/response for debugging
error_message  Text       — what went wrong
res_model      Char       — linked Odoo model name
res_id         Integer    — linked Odoo record ID
```

Visible in Technical menu. Full audit trail without digging in server logs.

---

## Government API Patterns

### India — e-Invoice (IRN)
Use `l10n_in_edi` (Enterprise). Never build custom IRN logic — extend the standard module only.
Flow: `account.move` confirmed → POST to IRP → store IRN + QR code on the move.

### India — e-Way Bill
Use `l10n_in_ewaybill` (Enterprise) or custom REST. Triggered before delivery dispatch.

### UAE — FTA VAT
`l10n_ae` generates the VAT return. Most clients upload manually. API filing is rare.

---

## Anti-Patterns

| Wrong | Correct |
|---|---|
| API key hardcoded in Python | `ir.config_parameter` |
| No idempotency check | `UNIQUE(external_ref)` + duplicate check before processing |
| No integration log model | Always create a log model for audit trail |
| `requests` call inside a compute field | Only in methods triggered by action or cron |
| Both systems write the same field | One system is master per field — document it |
