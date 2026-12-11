# Coding Standards — Router
# This file is now a router. Load only the specific file(s) relevant to your task.
# Loading all 6 when you need only 1 wastes context. Load the right one.

## Which file to load

| You are working on | Load |
|---|---|
| `create()` override, `with_context()`, computed fields, `@api.depends`, `_onchange`, `active` field, version-sensitive APIs | `references/coding-standards-orm.md` |
| Many2one `ondelete`, `copy=False`, `fields.Binary` vs `ir.attachment`, `selection_add` | `references/coding-standards-fields.md` |
| Performance, N+1, `search_read`, `read_group`, `index=True`, date/timezone bug, `ir.cron` vs automation | `references/coding-standards-performance.md` |
| `@api.constrains`, `ValidationError` vs `UserError`, `_sql_constraints` | `references/coding-standards-errors.md` |
| Email templates, `send_mail()`, `message_post()`, chatter suppression | `references/coding-standards-email.md` |
| Multi-company `company_id`, access groups, localization, method design `_check_*/_prepare_*`, anti-pattern table | `references/coding-standards-structure.md` |

Load multiple files when a task spans multiple topics. Example: a new model that handles payments and sends email → load `coding-standards-orm.md` + `coding-standards-email.md` + `coding-standards-errors.md`.
