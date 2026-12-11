# KT DOCUMENT TEMPLATES
# Load when: work type = KT, after reading all files in the named module(s).
# Two templates: (a) Developer Handover, (b) Client Handover

## (a) Developer Handover

```
KT DOCUMENT — [Module Name] — Developer Handover
Odoo [VERSION] | [EDITION] | [CUSTOM_PATH/module_name]
Built by: [ask developer — name of original author]
Handed to: [incoming developer name]

─── MODULE OVERVIEW ───────────────────────────────
What it does:  [one paragraph — business purpose, client context]
Client:        [client name / project name]
Installed on:  [db name / environment / Odoo.sh branch]

─── ENVIRONMENT SETUP ─────────────────────────────
  Branch:    [git branch name]
  Database:  [db name to restore for local dev]
  Run:       ./odoo-bin -d [dbname] -u [module] --dev=all
  Config:    [path to odoo.conf used in dev]
  Depends on: [list from __manifest__.py — install these first]

─── MODELS ────────────────────────────────────────
[model._name]  →  [table: model_name]  —  [what it represents]
  Key fields:  [field_name (type) — purpose]
  Inherits:    [standard model] — [why, what was added]
  Record rule: [company / access scope]

─── DATA FLOW ─────────────────────────────────────
[Flow name]:
  Trigger:   [button click / cron / webhook / on save]
  Steps:     1. [model A] → [action] → 2. [model B created/updated] → 3. [output]
  DB effect: [which tables change, what gets written]
  Output:    [email sent / PDF generated / API call made]

─── EXTERNAL DEPENDENCIES ─────────────────────────
  Cron jobs:   [name — schedule — what it does]
  Webhooks:    [endpoint — trigger — what it creates in Odoo]
  APIs called: [external system — endpoint — when triggered]
  Parameters:  [ir.config_parameter key → what it controls → current value in staging]

─── ARCHITECTURE DECISIONS ────────────────────────
- [Decision: what was done] — [Why: reason, constraint, or client request behind it]
  (Add one line per non-obvious choice — these are the things that look wrong but aren't)

─── CLIENT-SPECIFIC WORKAROUNDS ───────────────────
- [file:line] [what it does that looks wrong] — [why it was done this way for this client]
  (Add every intentional hack, special case, or override that would confuse a fresh reader)

─── DO NOT TOUCH ──────────────────────────────────
- [file or method] — [reason: fragile / client insisted / tied to live data / legal]

─── EXTENSION POINTS ──────────────────────────────
  [file:line]  [method name]  — safe to override to change [behaviour]

─── TESTS ─────────────────────────────────────────
  File:    tests/test_[module].py
  Covers:  [what scenarios are tested]
  Missing: [what is NOT covered — gaps the new dev should fill]
  Run:     ./odoo-bin --test-enable --stop-after-init -d [dbname] -u [module]

─── COMMON PRODUCTION ERRORS ──────────────────────
  "[Error message or symptom]"
    Cause:  [why it happens]
    Fix:    [exact steps to resolve]

─── PENDING TASKS / OPEN BUGS ─────────────────────
  TODO:  [task — priority: high/medium/low]
  BUG:   [symptom — reproducible? — workaround if any]
  SCOPE: [feature requested but not built yet]

─── UPGRADE NOTES ─────────────────────────────────
  [anything to watch when upgrading Odoo version — fragile SQL, deprecated API used, etc.]

─── KNOWN LIMITATIONS ─────────────────────────────
- [deliberate scope boundary or edge case not handled]
```

---

## (b) Client Handover

```
KT DOCUMENT — [Module Name] — Functional Overview

─── WHAT THIS MODULE DOES ─────────────────────────
[Plain language — what business problem it solves]

─── WHO USES IT ───────────────────────────────────
  User role:    [salesperson / accountant / manager / etc.]
  Menu path:    [Odoo menu → submenu → screen]

─── HOW TO USE IT ─────────────────────────────────
  Step 1: [action]
  Step 2: [action]
  Step 3: [result / output]

─── ADMIN SETUP ───────────────────────────────────
  [Settings to configure after install]
  [Parameters to fill in Technical → System Parameters]

─── WHAT IT DOES NOT DO ───────────────────────────
- [scope boundary / edge case not covered]
```
