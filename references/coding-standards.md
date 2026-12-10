# Odoo — Coding Rules, Gotchas & Version-Specific APIs

This file contains only what Claude cannot derive from reading the project — version-specific APIs, common silent bugs, decision rules, and localization facts. Read before writing any code.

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

```python
# Suppress chatter messages during bulk writes — prevents spamming the log
records.with_context(mail_notrack=True).write({'state': 'done'})

# Suppress tracking AND activity creation (stronger than mail_notrack)
records.with_context(tracking_disable=True).write({...})

# Skip recomputing stored computed fields — use in migration scripts only
# Dangerous in normal code — values become stale
records.with_context(no_recompute=True).write({...})

# Include archived records in search
self.env['my.model'].with_context(active_test=False).search([])

# Force a specific language for translatable fields / email templates
template.with_context(lang=partner.lang).send_mail(record.id)
```

**Common use in migration/batch:** Always use `mail_notrack=True` when writing to thousands of records — without it, every `write()` creates a chatter message, filling `mail_message` table.

---

## Version-Sensitive APIs — Detect from Installed Source, Never Guess

**Rule:** Do NOT use the table below as a decision table. The table documents historical introduction points
as reference only. What to use on the current project is determined by reading the actual installed Odoo
source code (STEP G) and is written into this project's CLAUDE.md under "Active Coding Patterns".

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

## Multi-Company Rules

- Business models (orders, invoices, HR records) → `company_id = fields.Many2one('res.company')`
- Shared master data (products, partners) → `company_ids = fields.Many2many('res.company')`
- Add `_check_company_auto = True` to any model that has Many2one fields pointing to company-dependent models (product, partner, account, warehouse). Tells the ORM to automatically validate those fields belong to the same company.
- Every business model needs an `ir.rule` with `domain_force` using `company_ids` context variable
- `domain_force`: `['|', ('company_id', '=', False), ('company_id', 'in', company_ids)]`

If the record rule is missing, users in Company A will see Company B's data.

---

## Access Rights — When to Create vs Reuse Groups

```
CREATE a new group only when:
  ✓ Permission is unique to this module
  ✓ You need two levels: User + Manager within this module

REUSE existing groups when:
  ✓ base.group_user              → all internal users
  ✓ account.group_account_manager → accounting managers
  ✓ stock.group_stock_manager    → warehouse managers
  ✓ base.group_portal            → portal/customer users

ir.model.access.csv:
  id, name, model_id:id, group_id:id, perm_read, perm_write, perm_create, perm_unlink
  Regular users:  perm_unlink = 0
  Portal users:   perm_read = 1 only, all others 0
```

---

## Localization Rules

```
India (l10n_in):
  - GST: CGST + SGST (intra-state) or IGST (inter-state) — never hardcode rates
  - TDS: withholding on vendor payments — use fiscal position
  - HSN codes required on invoice lines (l10n_in module)
  - e-Invoice: l10n_in_edi for IRN generation

UAE (l10n_ae):
  - VAT 5% standard, reverse charge on B2B services
  - Use tax groups: output VAT / input VAT

EU countries:
  - VAT registration validation (VIES)
  - Intrastat reporting for cross-border goods

Always:
  - Never hardcode tax rates or account codes — use fiscal positions
  - Every monetary field must have a paired currency_id field
```

---

## Many2one Field Rules

**`ondelete` — always set explicitly, never rely on the default:**

| Value | Behaviour | Use for |
|---|---|---|
| `'restrict'` | Block parent deletion if this record exists | Mandatory references (order → partner) |
| `'cascade'` | Delete this record when parent is deleted | Owned child records (order line → order) |
| `'set null'` | Set field to NULL when parent is deleted | Optional references |

Wrong `ondelete` causes production integrity errors when users try to delete records. The ORM default is `'set null'` — almost always wrong for required fields.

**`copy=False` — required on any field that holds a unique reference:**

```python
name = fields.Char(default='/', copy=False)   # sequence number — must not duplicate
external_id = fields.Char(copy=False)          # external system ID
```

Without `copy=False`, duplicating a record copies the sequence number → two records with the same reference → integrity errors and reporting confusion.

---

## Error Types — Which to Use

| Situation | Use |
|---|---|
| User did wrong action (wrong state, missing prerequisite) | `UserError` |
| Data fails a business rule at save time | `ValidationError` (`@api.constrains`) |
| Database uniqueness / simple check | `_sql_constraints` (fastest, DB-level) |
| Permission failure | Let ORM raise `AccessError` automatically |

Never raise `AccessError` for business logic. Never use `ValidationError` for action errors.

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

---

## `ir.cron` vs `ir.actions.server` vs `base_automation`

| | `ir.cron` | `ir.actions.server` | `base_automation` |
|---|---|---|---|
| Trigger | Time schedule | Manual / button | Record create / write / unlink |
| Use for | Nightly sync, weekly report, cleanup | One-time batch, confirm all drafts | Auto-email on confirm, set state on create |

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

## Binary vs `ir.attachment`

| | `fields.Binary` | `ir.attachment` |
|---|---|---|
| Storage | Database column | Filestore on disk |
| Use for | Small images, avatars, thumbnails (<1MB) | PDFs, contracts, documents, photos |

Large files in `fields.Binary` bloat the database — every record read loads the full base64. Use `ir.attachment` or the chatter's built-in attachment support via `mail.thread`.

---

## Email Templates — `mail.template` Rules

Always use `mail.template` XML records. Never build HTML strings in Python.

**Key XML fields:**

| Field | Value |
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

**`send_mail()` vs `message_post()`:**

| | `send_mail()` | `message_post()` |
|---|---|---|
| Uses | `mail.template` XML record | Python call, no template |
| Sends to | `partner_to` / `email_to` from template | Followers of the record |
| Appears in | Outgoing mail server queue | Chatter only |
| Use for | Transactional emails (order confirmed, invoice sent) | Internal chatter notes + follower notifications |

**Common bug:** Forgetting `lang` in the template → email arrives in server language (English) even if partner's language is Arabic, Hindi, etc. Always set `lang` on customer-facing templates.

---

## Extending Existing Selection Fields

When adding a new option to an existing Odoo Selection field (e.g. a new `state` on `sale.order`):

```python
state = fields.Selection(
    selection_add=[('custom_state', 'Custom State')],
    ondelete={'custom_state': 'cascade'}
)
```

**`ondelete` is mandatory** for every new selection value. It tells Odoo what to do with records in that state when this module is uninstalled. Without it, uninstalling leaves records with an invalid/missing state value — silent data corruption.

| `ondelete` value | Behaviour on uninstall |
|---|---|
| `'cascade'` | Delete records in this state |
| `'set default'` | Reset to field's default value |
| `'set null'` | Set state to `False` (only if not required) |
| `{'state': 'other_state'}` | Move to another selection value |

---

## Method Design — Small, Reusable, Inheritable

Break business logic into small, single-purpose methods. A large method is a dead end for `_inherit` — another module can only override the whole thing or nothing.

Follow Odoo's own naming conventions when splitting:

| Prefix | Purpose | Returns |
|---|---|---|
| `_check_*` | Validation — raises `UserError` if invalid | Nothing |
| `_prepare_*` | Build a values dict for `write()` or `create()` | `dict` |
| `_get_*` | Compute and return a value | value |
| `_post_*` | Side effects after main action (email, related records) | Nothing |
| `_action_*` | Private implementation called by the public `action_*` | varies |

```python
# CORRECT — Odoo standard structure
def action_process(self):
    self._check_before_process()          # raises UserError if invalid
    self.write(self._prepare_process_values())  # clean dict, easy to override
    self._post_process()                  # side effects: email, related records

def _check_before_process(self): ...
def _prepare_process_values(self): return {...}
def _post_process(self): ...
```

**Rule:** Each named method is a hook point for `_inherit`. Another module overrides only the part it needs. If a method is longer than 20–25 lines, split it.

---

## Anti-Pattern Table

| Wrong | Correct |
|---|---|
| `self.env.cr.execute("SELECT %s" % val)` | `SQL("SELECT %s", val)` if available, else `cr.execute("...", (val,))` — check CLAUDE.md Active Coding Patterns |
| `import jQuery` / `$('#id')` in JS | OWL 2: `useRef`, `useService`, `useState` (if @odoo-module is required per CLAUDE.md) |
| `fields.Char(translate=True)` on code/ref fields | `fields.Char(export_string_translation=False)` if available — check CLAUDE.md Active Coding Patterns |
| `@api.constrains` for unique/DB checks | `_sql_constraints` |
| `sudo()` with no comment | `sudo()  # reason: portal user needs partner read` |
| `self.env['model'].search([])` inside a loop | Batch fetch once before the loop |
| Hardcoded tax rate or account code | Use fiscal position + tax mapping |
| Email body as Python string | Use `mail.template` XML record |
| Hardcoded record ID integer | `ref('module.xml_id')` |
| `time.sleep()` for scheduling | `ir.cron` XML record |
| New business model without `company_id` | Every business model needs `company_id` |
| API key hardcoded in Python | `ir.config_parameter`, read at runtime |
| Editing standard Odoo source files | `_inherit` in a new custom module only |
