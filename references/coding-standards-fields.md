# Coding Standards — Field Rules
# Load when: defining Many2one fields, copy behavior, file storage, or Selection extensions.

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

## Binary vs `ir.attachment`

| | `fields.Binary` | `ir.attachment` |
|---|---|---|
| Storage | Database column | Filestore on disk |
| Use for | Small images, avatars, thumbnails (<1MB) | PDFs, contracts, documents, photos |

Large files in `fields.Binary` bloat the database — every record read loads the full base64. Use `ir.attachment` or the chatter's built-in attachment support via `mail.thread`.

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
