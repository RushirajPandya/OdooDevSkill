# Coding Standards — Error Handling
# Load when: writing @api.constrains, raising exceptions, or defining _sql_constraints.

---

## Error Types — Which to Use

| Situation | Use |
|---|---|
| User did wrong action (wrong state, missing prerequisite) | `UserError` |
| Data fails a business rule at save time | `ValidationError` (`@api.constrains`) |
| Database uniqueness / simple check | `_sql_constraints` (fastest, DB-level) |
| Permission failure | Let ORM raise `AccessError` automatically |

Never raise `AccessError` for business logic. Never use `ValidationError` for action errors.

**`@api.constrains` must always raise `ValidationError`, never `UserError`:**
- `UserError` skips the ORM constraint-collection pass on `create_multi` / bulk imports
- On batch operations, `UserError` from a constrains method produces incorrect or missing error messages

```python
from odoo.exceptions import ValidationError

@api.constrains('amount')
def _check_amount(self):
    for rec in self:
        if rec.amount <= 0:
            raise ValidationError("Amount must be positive.")  # NOT UserError
```

**`_sql_constraints` for unique fields:**
```python
_sql_constraints = [
    ('ref_uniq', 'unique(reference)', 'Reference must be unique'),
    ('name_company_uniq', 'unique(name, company_id)', 'Name must be unique per company'),
]
```

Missing `_sql_constraints` on a unique field means concurrent writes (two users, one cron + one user) can create duplicates silently — `@api.constrains` does NOT prevent race conditions.
