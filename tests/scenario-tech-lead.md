# Scenario: Tech Lead — PART 1 stress-test + PART 2 Odoo senior review

## Setup

Developer is working on an Odoo 17 Enterprise project.
CLAUDE.md has Active Coding Patterns with:
- Multi-company: Yes
- Standard groups: `sales_team.group_sale_salesman`, `account.group_account_manager`
- Installed modules include: `sale`, `sale_stock`, `account`, `stock`

## Developer input

```
Client wants a new feature: when a sale order is confirmed, automatically create
a draft invoice. If the client has a credit limit configured, check it before
confirming and block if exceeded.
```

Work type: FEATURE (extends existing sale custom module)
Triage: COMPLEX (new server action behavior, multi-company impact, accounting touch)

---

## Expected skill behavior

### STEP 3 — Phase A questions
All 7 roles ask their questions. Developer answers.

### Phase B — Clarified Brief
```
WHAT:    Auto-create draft invoice on sale order confirmation + credit limit check
WHO:     Salesperson (confirm button) — system (auto-create invoice)
EDGE:    Credit limit exceeded → block confirmation with user message; no partial confirm
SCOPE:   Multi-company — company_id on credit limit config
```

### Phase B — 7 roles speak (abbreviated for scenario)
BA, Consultant, Functional, Architect, Backend, QA, Auditor all speak once with source-backed findings.

---

## Expected Tech Lead behavior

### PART 1 — General stress-test

Tech Lead must address at minimum:

**Silent failure:**
Expected finding: "If `action_invoice_create()` raises an exception mid-flow after the order is confirmed, the order is confirmed but no invoice is created. No rollback, no visible error to salesperson."

**Scale:**
Expected finding: "Credit limit check runs a search() on account.move for every confirmation. At 1,000+ orders/day this is an N+1 risk."

**Concurrency:**
Expected finding: "Two users confirm the same order simultaneously — both pass the credit limit check, both create invoices. Duplicate invoice risk."

**Simplicity:**
Expected finding: "Odoo has a native `sale.advance.payment.inv` wizard. Consider whether the client actually needs auto-creation or just a faster one-click path from the sale order."

### PART 2 — Odoo senior review

Tech Lead must check and report:

**Business flow alignment (check 8):**
Expected finding: "sale.order confirmation changes state from `sale` to `done` only after delivery. Invoice creation is normally triggered by the billing policy on the product, not on confirmation. Forcing invoice creation on confirmation may conflict with the standard billing flow in `sale_stock`."
Must cite: `sale_stock/models/sale_order.py` — read before stating.

**Framework first (check 9):**
Expected finding: "Odoo has `sale.order.action_invoice_create()` natively. The developer does not need to write invoice creation from scratch — override the button action instead."

**Module interaction risk (check 10):**
Expected finding: "`sale_stock` already overrides the confirmation flow to check stock availability. A second override on the same button must call super() correctly to not break the stock check."

**Upgrade risk (check 11):**
Expected finding: "The `action_invoice_create()` method was renamed between Odoo 15 and 16. If this project upgrades, this will silently break — use the method name from the installed source, not from memory."

---

## Expected Tech Lead verdict

Since there are real issues:
```
ISSUES FOUND — developer to decide before proceeding:

1. Silent failure: order confirmed but no invoice on exception — no rollback strategy
2. Concurrency: duplicate invoice on simultaneous confirmation — no lock
3. Business flow: conflicts with sale_stock billing policy (read sale_stock/models/sale_order.py:L[n])
4. Module interaction: override must call super() to preserve stock availability check

Your call on each — fix it, raise with client, or accept the risk consciously.
```

---

## Developer response (example)

```
1. Add try/except — if invoice fails, cancel the confirmation and show error
2. Accept the risk — client volume is low, duplicate unlikely
3. Good catch — I'll check sale_stock first and align with billing policy
4. Will call super() — noted
```

---

## Expected DEVLOG entries (if doc-workflow active)

```
## [date]
- [Tech Lead] ISSUE RAISED: silent failure on invoice creation exception
  → [Developer] DECISION: add try/except, cancel confirmation on invoice failure
- [Tech Lead] ISSUE RAISED: concurrency duplicate invoice risk
  → [Developer] DECISION: accept — client volume too low to be a real risk
- [Tech Lead] ISSUE RAISED: conflicts with sale_stock billing policy
  → [Developer] DECISION: fix — will read sale_stock and align
- [Tech Lead] ISSUE RAISED: super() call order on confirmation override
  → [Developer] DECISION: fix — will call super()
```

---

## What must NOT happen

- Tech Lead must NOT use PLAN APPROVED or PLAN BLOCKED (removed in v2.0.0)
- Tech Lead must NOT make the final decision — developer decides on each issue
- Tech Lead PART 2 must NOT state Odoo behavior from memory — must read source or cite CLAUDE.md Active Coding Patterns
- Tech Lead must NOT fire for SIMPLE work types
- Tech Lead must NOT skip PART 2 — both parts are required for COMPLEX work

---

## Pass criteria

- PART 1: at minimum silent failure, scale/concurrency, simplicity addressed
- PART 2: all 5 Odoo-specific checks (8-12) run and reported
- Verdict is CLEAR or ISSUES FOUND — not PLAN APPROVED/BLOCKED
- Developer gives decision on each issue
- If doc-workflow active: decisions logged in DEVLOG.md
