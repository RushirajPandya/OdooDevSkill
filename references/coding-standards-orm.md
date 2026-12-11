# Coding Standards — ORM Layer
# Load when: writing any model override, computed field, context usage, or ORM call.

---

## `@api.model_create_multi` — Mandatory for `create()` Overrides

Every `create()` override must use this decorator. Without it, `Model.create([{...}, {...}])` calls your method once per record (losing batch efficiency) instead of once for the whole list.

```python
@api.model_create_multi
def create(self, vals_list):
    # vals_list is ALWAYS a list of dicts — even for a single record create
    for vals in vals_list:
        if not vals.get('name'):
            vals['name'] = self.env['ir.sequence'].next_by_code('my.model') or '/'
    return super().create(vals_list)
```

**Rule:** Any `create()` override without `@api.model_create_multi` is wrong if the decorator is present in this project's installed Odoo source (check CLAUDE.md Active Coding Patterns — STEP G detects this from `odoo/api.py`).

---

## `with_context()` — Important Keys for Batch Operations

**Before using any context key name — read CLAUDE.md Active Coding Patterns "Mail context keys".**
SCAN 7a detects the actual key names from the installed mail module. Key names change between versions. Never use a key name from memory.

```python
# Suppress chatter messages during bulk writes
# KEY NAME → check CLAUDE.md "Mail context keys" (commonly: mail_notrack or tracking_disable)
records.with_context(mail_notrack=True).write({'state': 'done'})

# Stronger suppression — also suppresses activity creation
# KEY NAME → check CLAUDE.md "Mail context keys"
records.with_context(tracking_disable=True).write({...})

# Skip recomputing stored computed fields — migration scripts only
# Dangerous in normal code — values become stale
records.with_context(no_recompute=True).write({...})

# Include archived records in search — ORM core key, stable across versions
self.env['my.model'].with_context(active_test=False).search([])

# Force a specific language for translatable fields / email templates
template.with_context(lang=partner.lang).send_mail(record.id)
```

**Common use in migration/batch:** Suppress chatter tracking when writing to thousands of records — without it, every `write()` creates a chatter message, filling `mail_message` table. The correct key name is in CLAUDE.md "Mail context keys".

---

## Version-Sensitive APIs — Detect from Installed Source, Never Guess

**Rule:** Do NOT use the table below as a decision table. The table documents historical introduction points as reference only. What to use on the current project is determined by reading the actual installed Odoo source code (STEP G) and is written into this project's CLAUDE.md under "Active Coding Patterns".

Always read CLAUDE.md Active Coding Patterns before writing any code that touches these APIs.

| API | Introduced around | Replaced |
|---|---|---|
| `_rec_names_search = [...]` | Later Odoo versions | `name_search()` override |
| `from odoo.fields import Command, Domain` | Later Odoo versions | Tuple syntax: `(0,0,{})` create, `(4,id)` link, `(6,0,[ids])` set |
| `SQL("...", val)` from `odoo.tools` | Later Odoo versions | `cr.execute("...", (val,))` |
| `export_string_translation=False` | Later Odoo versions | No equivalent |
| `ruff check` | Later Odoo versions | `flake8` |

The "Introduced around" column is intentionally vague — the installed source is the authority, not this table.
If STEP G has not been run on this project, run /odoo-dev to populate CLAUDE.md Active Coding Patterns first.

---

## Computed Fields — Silent Bug: Incomplete `@api.depends`

```python
# WRONG — partner_id.property_payment_term_id never triggers recompute
@api.depends('partner_id')
def _compute_payment_term(self):
    for rec in self:
        rec.payment_term_id = rec.partner_id.property_payment_term_id

# CORRECT — include every field in the full dependency chain
@api.depends('partner_id', 'partner_id.property_payment_term_id')
def _compute_payment_term(self):
    for rec in self:
        rec.payment_term_id = rec.partner_id.property_payment_term_id
```

If a field that affects the result is missing from `@api.depends`, the value silently goes stale — no error, no warning.

**store=True** → saved in DB, can be searched/filtered. Use for fields shown in list views or used in report domains.
**compute_sudo=True** → bypasses record rules during compute. Use when aggregating across companies.

---

## `_onchange` vs `compute` — Decision Rule

| Scenario | Use |
|---|---|
| Field must always be correct (imports, API, UI) | `compute` with `store=True, readonly=False` |
| UI-only suggestion the user overrides freely | `_onchange` |
| Client uses data import or external API writes | NEVER use `_onchange` — it won't fire |

`_onchange` fires ONLY when the user changes a field in the UI. Never on `create()`, `write()`, imports, or API calls.

---

## `active` Field — Archiving Behavior

```python
active = fields.Boolean(default=True)
# ORM auto-adds ('active', '=', True) to every search() — archived records excluded
# To include archived: .with_context(active_test=False).search([])
# To archive: record.write({'active': False})
```

Prefer archive over `unlink()` for business records. Users expect to restore mistakes.

**Archival side-effects:** Any model that drives side-effects (adds groups, creates assignments, links records) must handle `active` → `False` in its `write()` override — undo the side-effects on archive.
