# Odoo — Inheritance Guide

The most important architectural decision in any module. Wrong choice = wrong database structure, very hard to fix after go-live.

---

## The Three Types — At a Glance

| Type | Syntax | Database | When |
|---|---|---|---|
| **1 — Extension** | `_inherit = 'sale.order'` (no `_name`) | Same table, adds columns | 90% of service company work. Add fields/methods to existing model. |
| **2 — Copy** | `_name = 'my.model'` + `_inherit = 'sale.order'` | NEW table, copies all fields | Rare. Completely separate record type that happens to look like an existing one. |
| **3 — Delegation** | `_inherits = {'hr.employee': 'employee_id'}` | Separate table + FK join | Very rare. Strict 1:1 database-level link. Classic example: portal user ↔ res.partner. |

**Default to Type 1.** If you are not sure whether you need Type 2 — you don't.

---

## `super()` Rule

Always call `super()`. Skipping it silently kills all standard Odoo logic (mail sending, state changes, validations, everything). Only skip when intentionally blocking standard behavior — add a comment explaining why.

---

## View Inheritance — xpath Positions

Always extend views with `inherit_id` + `xpath`. Never copy standard view XML.

```xml
<field name="inherit_id" ref="sale.view_order_form"/>
```

| Position | Effect |
|---|---|
| `after` | Insert after the matched element |
| `before` | Insert before the matched element |
| `inside` | Insert as last child inside the matched element |
| `replace` | Replace the matched element entirely |
| `attributes` | Modify attributes only (e.g. `invisible`, `required`) |

Target by field name: `//field[@name='partner_id']`
Target by button name: `//button[@name='action_confirm']`
Target by named group: `//group[@name='sale_header']`

---

## AbstractModel — Reusable Mixins

Use `AbstractModel` when the same fields/methods are needed across 2+ unrelated models. Creates no database table.

- `_name` required, `_description` NOT required (no DB table, no model in UI)
- Apply to any model: `_inherit = ['sale.order', 'my.module.shared.mixin']`
- Use existing Odoo mixins first: `mail.thread`, `mail.activity.mixin`, `portal.mixin`

---

## Decision Tree

```
Adding fields or methods to an existing standard model?
  → Type 1: _inherit = 'standard.model'

Need an entirely separate record type with the same structure?
  → Type 2: _name = 'my.model' + _inherit = 'standard.model'
  → But ask first: should these records appear in the same list as the original?
    If YES → Type 1 is correct.

Need a strict 1:1 database-level link between two models?
  → Type 3: _inherits = {'parent.model': 'parent_id'}
  → If unsure whether you need this → you don't. Use Type 1.

Same behavior needed across 2+ unrelated models?
  → AbstractModel mixin
```
