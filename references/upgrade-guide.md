# Odoo — Module Upgrade Guide

For upgrading custom modules when a client moves to a newer Odoo version.
This covers CODE migration, not data migration (see migration-guide.md for data).

---

## Python API Changes by Version

### Odoo 16 → 17

```python
# REQUIRED from 17+: _description on every custom model
# Missing it raises UserWarning on every module load — strict CI setups fail on this
# OLD (silent in 16, warning/CI-fail in 17+):
class MyModel(models.Model):
    _name = 'my.model'
# CORRECT:
class MyModel(models.Model):
    _name = 'my.model'
    _description = 'My Model'

# REMOVED: fields.Html sanitize_tags
# OLD:
body = fields.Html(sanitize_tags=True)
# NEW: use sanitize_attributes instead, or just sanitize=True
body = fields.Html(sanitize=True)

# CHANGED: ir.actions.act_window 'type' field removed from many places
# Check any server action records if they stopped working

# CHANGED: mail.thread tracking — _track_subtype() deprecated
# OLD:
def _track_subtype(self, init_values):
    if 'state' in init_values and self.state == 'confirmed':
        return self.env.ref('my_module.mt_confirmed')
    return super()._track_subtype(init_values)
# NEW: use tracking=True on fields and define subtypes in XML data
```

### Odoo 17 → 18

```python
# CHANGED: OWL 2 became mandatory — legacy widget system deprecated
# Any component using old Widget class must be rewritten in OWL 2 (see JS/OWL Changes section below)

# CHANGED: `fields.Html` now uses Sanitizer class
# Check any Html fields with custom sanitize config

# CHANGED: website routing — some route decorators changed
# Review all @http.route() with website=True

# REMOVED: `api.multi` decorator (was already no-op in 16, now removed entirely)
# OLD (broken): @api.multi
# NEW: just remove the decorator, methods work on recordsets by default
```

### Odoo 18 → 19

```python
# NEW in 19: _rec_names_search replaces name_search override
# OLD (still works but deprecated pattern):
def name_search(self, name='', args=None, operator='ilike', limit=100):
    ...
# NEW (preferred):
_rec_names_search = ['name', 'ref', 'partner_id.name']

# PREFERRED in 19+: use _sql_constraints for simple equality/range checks
# Faster (DB-level) than @api.constrains (Python). Use @api.constrains only
# when the check requires Python logic (ORM lookups, complex conditions).
_sql_constraints = [('check_ab', 'CHECK(field_a != field_b)', 'Error message')]

# NEW in 19: Command and Domain from odoo.fields
# OLD:
from odoo import fields
vals = [(4, partner_id)]   # Many2many link syntax
# NEW:
from odoo.fields import Command, Domain
vals = [Command.link(partner_id)]

# NEW in 19: SQL helper from odoo.tools
# OLD:
self.env.cr.execute("SELECT id FROM my_table WHERE name = %s", (name,))
# NEW:
from odoo.tools import SQL
self.env.cr.execute(SQL("SELECT id FROM my_table WHERE name = %s", name))

# NEW in 19: export_string_translation
# For fields that hold codes/refs (not user text), prevent unnecessary translations:
ref_code = fields.Char(export_string_translation=False)

# NEW in 19: kpi_providers in manifest (optional, only if you expose KPIs)
'kpi_providers': ['models.my_provider:get_kpi_summary']

# LINTING: ruff replaced flake8 entirely
# OLD: flake8 my_module/
# NEW: ruff check my_module/ --config [ODOO_ROOT]/ruff.toml
```

---

## JavaScript / OWL Changes

### `/** @odoo-module **/` Header — Required on All JS Files (Odoo 17+)

Every `.js` file in a custom module must have this as the very first line:

```javascript
/** @odoo-module **/
```

Without it the file **silently fails to load** — no browser error, no stack trace, no warning. Odoo's asset bundler ignores the file entirely. This catches developers every time because the absence of a file causes no visible error.

### Legacy Widget → OWL 2

Any file using the old widget system (`web.Widget`, `AbstractField`, jQuery) must be rewritten.

```javascript
// OLD (Odoo 14/15 pattern — broken in 17+)
odoo.define('my_module.my_widget', function(require) {
    const AbstractField = require('web.AbstractField');
    const fieldRegistry = require('web.field_registry');

    const MyWidget = AbstractField.extend({
        template: 'MyWidget',
        events: { 'click .btn': '_onClick' },
        _onClick() { ... },
    });

    fieldRegistry.add('my_widget', MyWidget);
    return MyWidget;
});

// NEW (Odoo 17+ OWL 2)
/** @odoo-module **/
import { Component } from "@odoo/owl";
import { registry } from "@web/core/registry";

export class MyWidget extends Component {
    static template = "my_module.MyWidget";
    ...
}
registry.category("fields").add("my_widget", { component: MyWidget });
```

### QWeb Template Migration

```xml
<!-- OLD (Odoo 14/15 — t-att-class, t-attf-) -->
<div t-attf-class="btn #{state == 'done' and 'btn-success' or 'btn-primary'}">

<!-- NEW (Odoo 17+ — use t-att with ternary or dynamic class) -->
<div t-att-class="{'btn-success': state === 'done', 'btn-primary': state !== 'done'}"
     class="btn">
```

---

## Migration Script Structure

Every module upgrade needs a migration script if any of the following changed:
- Field added, renamed, or removed
- Model renamed
- Selection field values changed
- Many2many table renamed

```
my_module/
  migrations/
    19.0.1.0.0/
      pre-migration.py    ← runs BEFORE the module upgrades (rename columns, etc.)
      post-migration.py   ← runs AFTER the module upgrades (recompute, fix data)
```

```python
# migrations/19.0.1.0.0/pre-migration.py
from odoo.upgrade import util

def migrate(cr, version):
    if util.column_exists(cr, 'my_module_model', 'old_field_name'):
        cr.execute("""
            ALTER TABLE my_module_model
            RENAME COLUMN old_field_name TO new_field_name
        """)
```

```python
# migrations/19.0.1.0.0/post-migration.py
from odoo import api, SUPERUSER_ID

def migrate(cr, version):
    env = api.Environment(cr, SUPERUSER_ID, {})
    records = env['my.module.model'].search([])
    records._compute_my_field()
    cr.execute("""
        UPDATE my_module_model
        SET new_required_field = 'default_value'
        WHERE new_required_field IS NULL
    """)
```

---

## Upgrade Testing Checklist

```
Before upgrading:
  [ ] All tests pass on current version
  [ ] Database backup taken
  [ ] Upgrade tested on a copy of production data first

Code review:
  [ ] Removed all @api.multi decorators                                     (17+)
  [ ] All custom models have _description set                               (17+)
  [ ] All custom JS files start with /** @odoo-module **/ (silently ignored without it) (17+)
  [ ] Legacy JS widgets rewritten in OWL 2                                  (17+)
  [ ] ruff passes with zero errors (not flake8)                             (17+)
  [ ] Replaced name_search() with _rec_names_search                         (19+)
  [ ] Replaced tuple syntax with Command.create/link/set                    (19+)
  [ ] Replaced raw SQL strings with SQL() helper                            (19+)

After upgrade:
  [ ] All tests pass on new version
  [ ] All custom views render correctly
  [ ] All PDF reports generate correctly
  [ ] All cron jobs still run
  [ ] All webhooks/integrations still work
  [ ] Client UAT sign-off before production
```

---

## Common Upgrade Errors

| Error | Cause | Fix |
|---|---|---|
| `AttributeError: 'Model' has no attribute 'api.multi'` | Old decorator left in code | Remove `@api.multi` entirely |
| `KeyError: 'my_field'` in view | Field renamed but view not updated | Update xpath in inherited view |
| `OperationalError: column does not exist` | Field removed but migration script missing | Write pre-migration.py to handle it |
| OWL component not rendering | Legacy widget not rewritten | Rewrite as OWL 2 component |
| `ruff` errors after upgrade | New ruff rules enabled in 19 | Fix with `ruff check --fix` first, then manually |
| Cron job not firing | Method signature changed | Check `ir.cron` model/function reference |
