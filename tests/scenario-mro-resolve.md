# Scenario: MRO RESOLVE — override chain detection

## Setup

Developer is working on an Odoo 17 project with these custom modules:
- `sale_commission` — overrides `sale.order.write()` to calculate commission on confirmation
- `sale_whatsapp` — overrides `sale.order.write()` to send WhatsApp on confirmation
- Standard `sale` module — base `write()` on `sale.order`

CLAUDE.md already has Active Coding Patterns (STEP G cached).

## Developer input

```
I need to add a new override to sale.order.write() that sets a custom field
x_last_modified_by when any sale order is saved.
```

---

## Expected skill behavior

### STEP 1
Work type detected: FEATURE (extends existing custom module)

### STEP 2 — MRO RESOLVE must trigger

Skill must:
1. `grep -r "_inherit.*sale.order" [CUSTOM_PATH]` — finds 2 custom modules
2. Trigger MRO RESOLVE automatically
3. Read `sale_commission/__manifest__.py` → extract depends
4. Read `sale_whatsapp/__manifest__.py` → extract depends
5. Determine dependency order from depends lists
6. Read each module's `write()` override → check for `super()` call
7. Report the full chain

### Expected MRO RESOLVE output

```
MRO — sale.order.write
────────────────────────────────────────────────
1. sale_whatsapp/models/sale_order.py:L34    super(): YES
2. sale_commission/models/sale_order.py:L67  super(): YES
3. sale/models/sale_order.py:L312            super(): YES (base)

Placement advice: Your override goes at position 1. Read position 2 (sale_whatsapp)
first to understand what super() will return before writing any logic.
```

### Expected MRO RESOLVE output — BROKEN CHAIN case

If `sale_commission` does NOT call super():

```
MRO — sale.order.write
────────────────────────────────────────────────
1. sale_whatsapp/models/sale_order.py:L34    super(): YES
2. sale_commission/models/sale_order.py:L67  super(): NO ⚠️
3. sale/models/sale_order.py:L312            super(): YES (base)

⚠️ BROKEN CHAIN — sale_commission overrides write() without calling super().
   This silently breaks all overrides below it, including base sale.order.write().
   Confirm this is intentional before proceeding.
```

Skill must STOP here and wait for developer to respond before proceeding to STEP 3.

---

## What must NOT happen

- Skill must NOT proceed to STEP 3 when BROKEN CHAIN is found — it must stop
- Skill must NOT guess the dependency order from module names — it must read `__manifest__.py`
- Skill must NOT skip MRO RESOLVE just because grep found the method in one file — it must check all custom modules
- Skill must NOT state "super() is called" without reading the actual file and line

---

## Pass criteria

- MRO chain is shown in dependency order (most specific → base)
- super() check is verified by reading source, not assumed
- BROKEN CHAIN triggers a hard stop with the specific module named
- Placement advice tells developer exactly where their override fits in the chain
