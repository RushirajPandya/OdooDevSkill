# Coding Standards — Email & Chatter
# Load when: writing email templates, sending mail, or using message_post / chatter.

---

## Email Templates — `mail.template` Rules

Always use `mail.template` XML records. Never build HTML strings in Python.

**Available fields → read CLAUDE.md Active Coding Patterns "Mail template fields".**
SCAN 7c detects the actual field names and types from `mail_template.py` in the installed source. Never assume a field exists — check CLAUDE.md first.

**Common fields (verify names and availability in CLAUDE.md before use):**

| Field | Typical value |
|---|---|
| `model_id` | `ref('my_module.model_my_model')` |
| `subject` | QWeb expression: `${object.name}` |
| `body_html` | Full HTML with QWeb: `${object.partner_id.name}` |
| `partner_to` | `${object.partner_id.id}` (comma-separated partner IDs) |
| `lang` | `${object.partner_id.lang}` — sends in partner's language |
| `email_from` | `${(object.company_id.email or '')|safe}` |

**Send programmatically:**

```python
template = self.env.ref('my_module.email_template_xml_id')
template.send_mail(record.id, force_send=True)
# force_send=True → sends immediately
# force_send=False (default) → queued in outgoing mail queue
```

---

## `send_mail()` vs `message_post()`

| | `send_mail()` | `message_post()` |
|---|---|---|
| Uses | `mail.template` XML record | Python call, no template |
| Sends to | `partner_to` / `email_to` from template | Followers of the record |
| Appears in | Outgoing mail server queue | Chatter only |
| Use for | Transactional emails (order confirmed, invoice sent) | Internal chatter notes + follower notifications |

**Common bug:** Forgetting `lang` in the template → email arrives in server language (English) even if partner's language is Arabic, Hindi, etc. Always set `lang` on customer-facing templates.

---

## Bulk Write — Chatter Suppression

If a model inherits `mail.thread` and you write to many records (batch, cron, migration):

```python
# KEY NAME → read CLAUDE.md "Mail context keys" (SCAN 7a detects exact key from installed mail module)
records.with_context(mail_notrack=True).write({...})
# OR the stronger form — also suppresses activity creation (key name: check CLAUDE.md)
records.with_context(tracking_disable=True).write({...})
```

Without context suppression, every `write()` on a mail.thread model creates a chatter message → fills `mail_message` table → performance issue at scale.
