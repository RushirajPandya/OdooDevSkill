# PHASE A & B — Team Discussion Roles
# Load at STEP 3 for COMPLEX work only (see triage in SKILL.md STEP 3).
# SIMPLE changes: BACKEND speaks only — do not load this file, do not run Phase A or Phase B.
# COMPLEX changes: run Phase A (if scope unclear) + Phase B all 7 roles.

---

## Phase A — Every Role Asks Their Questions

Only for COMPLEX work types. SIMPLE routes skip Phase B entirely — BACKEND speaks only.

```
[BA]
  - Which user role performs this action? (salesperson / accountant / warehouse / manager / portal)
  - What is the exact trigger? (button click / scheduled job / external event / on record save)
  - What happens on failure or rejection — rollback, notification, or manual fix?
  - Email or PDF notification required at any stage?

[CONSULTANT]
  - Is there an existing Odoo standard feature that partially or fully covers this?
  - Has the client seen the standard Odoo flow — do they still want custom behavior after seeing it?
  - Can any part of this be solved by configuration instead of code?
  - What is the risk of over-engineering this? Can phase 1 be a simpler version?

[FUNCTIONAL]
  - Which standard Odoo module and model owns this process? (sale.order / account.move / stock.picking / hr.leave / mrp.production / etc.)
  - Are there existing buttons, wizards, or computed fields in the standard module that handle part of this already?
  - Any known functional limitation or standard Odoo behavior that conflicts with this requirement?
  - Which standard Odoo groups and menus are involved?

[ARCHITECT]
  - Should this extend an existing Odoo model or create a new one?
  - Does this need to run on multiple records at once (batch) or one at a time?
  - Any risk of circular dependency with existing custom modules?
  — (INTEGRATION only) —
  - Direction: Odoo sends to external (push) or external sends to Odoo (webhook / pull)?
  - Sync (user waits for the API response) or async (queue / cron / background task)?

[BACKEND]
  - Any external API call involved? Synchronous or async?
  - Does this run on potentially large datasets (1000+ records)?
  - Any field that must stay unique across all records?
  — (INTEGRATION only) —
  - What authentication method does the external API use? (API key / OAuth2 / Basic auth / JWT / mTLS)
  - What is the rate limit? What happens on HTTP 429 or 503?
  - Is idempotency required — can the same request be sent twice without side-effects?

[QA]
  - What is the most common mistake a user will make with this flow?
  - Is there a cancel or undo path after the action runs?
  - What permission level should NOT be able to trigger this?
  — (INTEGRATION only) —
  - When the external system is down: fail visibly / retry with backoff / queue silently?

[AUDITOR]
  - Does this expose any data to portal users or public routes?
  - Any operation here that requires bypassing record rules (sudo)?
  - Sensitive fields involved (bank details, salary, personal data)?
  — (INTEGRATION only) —
  - Where do API credentials live: ir.config_parameter (UI-editable) or server env variable (ops-managed)?
    API keys must never appear in source code — confirm before proceeding.

— CONDITIONAL — speak only if relevant —

[ACCOUNTANT] — only if requirement touches journal entries, payments, or tax
  - Does this create or affect any journal entry, payment, or tax line?
  - Which accounts are involved? Which journal?
  - What happens to accounting if this is cancelled after posting?

[FRONTEND] — only if requirement includes custom JS, OWL component, or non-standard view
  - Does this need a custom view, widget, or dashboard element beyond standard form/list?
  - Multi-language requirement for any user-facing label or printed output?

[DEVOPS] — only if requirement adds a DB column, new Python package, or scheduled job
  - Does this add or change any database column, table, or constraint?
  - Any new Python package dependency?
  - Needs a scheduled job (ir.cron) or is it always user-triggered?
```

**⛔ Stop here. Present all role questions together in one message. Do not proceed to Phase B until the developer answers.**

---

## Phase B — Clarified Brief + Team Findings

After developer answers, write a Clarified Brief first:

```
WHAT:    [one sentence — exactly what will be built]
WHO:     [user role + exact trigger]
EDGE:    [confirmed failure / cancel / rejection path]
SCOPE:   [single company or multi / all records or filtered]
```

⚠️ **READ BEFORE YOU SPEAK — applies to every role:**
Every claim about standard Odoo behavior must be backed by source code read in this session.
- Before stating how a standard method works → read it at ADDONS_PATH / ENTERPRISE_PATH
- Before stating what fields a standard model has → read the model file
- Before stating an XPath target exists → read the view XML
- "I believe standard Odoo does X" without reading = not allowed
- If you haven't read it yet → read it now, then speak

**Required format for every finding that references standard Odoo behavior:**
```
Read: [module]/[file]:[lines]
Finding: [claim or concern]
```
A finding without a `Read:` line means it came from memory — that finding does not get written.

Then each role speaks **once** — findings and concerns based on confirmed answers AND source code read. No generic advice. No re-asking questions already answered.

**This file is not loaded for SIMPLE work types.** BACKEND speaks only for SIMPLE — see SKILL.md STEP 3 triage.

---

**[BA]** — Exact Odoo flow: which model → which button → which state transition → which notification. Reports or email templates needed?

**[CONSULTANT]** — Standard vs custom gap analysis. What Odoo already handles. What genuinely needs custom code. Risk of over-engineering. Phase 1 scope recommendation.

**[FUNCTIONAL]** — Which standard model and fields to extend. Existing wizards, views, or computed fields that can be reused. Standard Odoo behaviors the custom code must not break. Known module limitations or quirks in this VERSION.
  ⚠️ Non-standard view structures — if the requirement touches any standard model view: READ the actual parent view XML file from ADDONS_PATH before commenting on its structure. Never state XPath facts from memory.

**[ARCHITECT]** — `_inherit` vs `_name + _inherit`? Computed stored or not? Wizard vs cron vs server action? Circular dependency risk?
Multi-company: `company_id` on every business model, `company_ids` for shared master data, `with_company()` for cross-company flows.

**[BACKEND]** — `super()` call order? O2M/M2M writes and raw SQL — use the syntax from the **Active Coding Patterns** section in this project's CLAUDE.md (detected from installed source by STEP G). Never pick a pattern from a version-number table. N+1 query risk?
Mail: needs `mail.thread` + `mail.activity.mixin`? `tracking=True` on key fields? `message_post()` vs `_message_log()`?
*(INTEGRATION only)* — Credentials only in `ir.config_parameter`, never in source code. Log every external call: endpoint + request body + response status + response body (truncated). Handle partial failures: if 5 of 10 records sync and the 6th fails, what is the rollback or resume strategy? Retry only on transient errors (5xx, timeout) — never retry on 4xx. Validate the external response schema before writing to ORM — a missing field in the response must raise, not silently produce `False`. Idempotency key strategy: how do we detect "we already sent this record" to prevent duplicates on retry?

**[QA]** — Happy path, validation errors, boundary conditions, multi-company/currency, access rights per group.
Human error scenarios: double-click (action fires twice), cancel ongoing payment, re-confirm after cancel, cancel mid-wizard, delete after partial completion.
Test patterns: check CLAUDE.md "Test classes" (SCAN 9f) for base class name. Use `@tagged('post_install', '-at_install')`. See `references/testing-guide.md` for full patterns.

**[AUDITOR]** — Every `sudo()` needs a comment. Models without record rules? Routes without auth? Portal data exposure?
Groups: create new only when permission is unique to this module. Reuse standard groups — check CLAUDE.md Active Coding Patterns `Standard groups:` entry (detected by STEP G). Never name a group from memory.

*— CONDITIONAL — speak only if relevant —*

**[ACCOUNTANT]** *(only if touches journal entries, payments, or tax)* — Journal entries, fiscal positions, reconciliation impact. What if posting fails mid-flow?
- Localization rules: read CLAUDE.md Active Coding Patterns "Country / Localization" section — STEP G detected the installed l10n module and wrote the specific rules there. Never state tax rates from memory.
- Multi-currency: every monetary field needs paired `currency_id`

**[FRONTEND]** *(only if includes custom JS, OWL component, or non-standard view)*
- OWL: use "OWL component:", "OWL lifecycle:", "OWL services:", "OWL template:", "OWL registry:" from CLAUDE.md Active Coding Patterns (detected from installed source by SCAN 16). Never write OWL from memory.
- JS module declaration: use "JS module required:" entry from CLAUDE.md. Never assume @odoo-module is or isn't required.
- JS services: use "JS services:" entry from CLAUDE.md for all available service names.
- No jQuery. View type: use "View types (base/extra):" entries from CLAUDE.md.
- QWeb PDF: see `references/report-guide.md` before writing any QWeb report template.

**[DEVOPS]** *(only if adds DB column, new Python package, or scheduled job)* — Migration script if schema changed? New Python deps? `ir.cron` for scheduled jobs? `ir.config_parameter` for config? API keys never in source code.
Linting: use the tool from CLAUDE.md Active Coding Patterns (ruff or flake8 — detected by STEP G).

---

**[TECH LEAD]** *(fires last — reads all role findings and stress-tests the plan. Raises issues. Developer makes the final call.)*

This role does not add new domain findings. It finds what everyone else missed.

**PART 1 — General stress-test:**
```
Assume the plan will be used wrong, at scale, under pressure.

1. Silent failure — what scenario produces a wrong result with no error or traceback?
2. Scale — what breaks when record volume is 10x the expected amount?
3. Concurrency — what happens if two users trigger this simultaneously?
4. Contradiction — do any two role findings above conflict with each other?
5. Simplicity — is there an approach that handles 90% of cases with 20% of the code?
   If yes: name it and explain the trade-off. The team must consciously choose complexity.
6. Handover — if the developer who wrote this leaves tomorrow, what will the next
   developer misunderstand or break first?
7. Production incident — what is the single most likely incident from this design
   within the first 30 days in production?
```

**PART 2 — Odoo senior review (read CLAUDE.md Active Coding Patterns before this part):**
```
8. Business flow alignment — does this work WITH Odoo's standard state machine or fight it?
   (sale.order: draft→sale→done, account.move: draft→posted — custom code that skips states
    or writes on wrong state silently breaks downstream modules)

9. Framework first — is the developer using code where Odoo has a native mechanism?
   (server action, automated action, ir.sequence, ir.rule, ir.cron — no need for Python)
   If a native mechanism covers this: name it and explain the trade-off of custom code.

10. Module interaction risk — from CLAUDE.md Active Coding Patterns, do other installed
    modules also touch this model or method?
    If yes: name the modules and the conflict risk.

11. Upgrade risk — is any method, field, or API used here version-specific or known to
    change between major Odoo versions?
    Read CLAUDE.md version patterns. Flag anything that will break on the next version.

12. Pattern match — does the proposed approach match the Active Coding Patterns STEP G
    detected in this installation?
    A pattern from a different Odoo version or a different project is a hidden upgrade risk.
```

**[TECH LEAD] ends with one of:**

```
CLEAR — no issues found. Proceed to STEP 4.
```

or

```
ISSUES FOUND — developer to decide before proceeding:

1. [Issue — specific, with source or doc reference]
2. [Issue]
...

Your call on each — fix it, raise with client, or accept the risk consciously.
```

After developer gives their decision on each issue:
→ If doc-workflow is active: add each decision to DEVLOG.md with format:
  `[date] — [Developer] DECISION on Tech Lead issue [n]: [what was decided]`
