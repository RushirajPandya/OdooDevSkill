# Coding Standards — Module Structure, Multi-Company, Access, Method Design
# Load when: multi-company setup, defining access groups, localization rules,
#            or designing the method structure of a new feature.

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
  ✓ Check CLAUDE.md Active Coding Patterns "Standard groups:" entry (detected by STEP G)
    → Never name a standard group from memory — group XML IDs change between versions
  ✓ base.group_user              → all internal users (verify XML ID in CLAUDE.md)
  ✓ base.group_portal            → portal/customer users

ir.model.access.csv:
  id, name, model_id:id, group_id:id, perm_read, perm_write, perm_create, perm_unlink
  Regular users:  perm_unlink = 0
  Portal users:   perm_read = 1 only, all others 0
```

---

## Localization Rules

→ Read the **"Country / Localization"** section in this project's CLAUDE.md Active Coding Patterns.

STEP G (scan-mail-groups.md SCAN 11b) detects the installed `l10n_*` module and writes the country-specific compliance rules there. Do not apply localization rules from memory — read CLAUDE.md first. The project may have no l10n module installed, in which case the section reads "not detected" and no country-specific rules apply.

**Always, regardless of country:**
- Never hardcode tax rates or account codes — use fiscal positions
- Every monetary field must have a paired `currency_id` field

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
| `@api.constrains` raising `UserError` | Raise `ValidationError` — see coding-standards-errors.md |
| `sudo()` with no comment | `sudo()  # reason: portal user needs partner read` |
| `self.env['model'].search([])` inside a loop | Batch fetch once before the loop |
| Hardcoded tax rate or account code | Use fiscal position + tax mapping |
| Email body as Python string | Use `mail.template` XML record |
| Hardcoded record ID integer | `ref('module.xml_id')` |
| `time.sleep()` for scheduling | `ir.cron` XML record |
| New business model without `company_id` | Every business model needs `company_id` |
| API key hardcoded in Python | `ir.config_parameter`, read at runtime |
| Editing standard Odoo source files | `_inherit` in a new custom module only |
| Standard group name from memory | Read `Standard groups:` from CLAUDE.md Active Coding Patterns |
