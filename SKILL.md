---
name: odoo-dev
description: >
  Use this skill for ANY Odoo ERP development task — including but not limited
  to: writing or reviewing custom modules, _inherit overrides, computed fields,
  ORM methods, QWeb reports, XML views, access rights, record rules, security
  groups, controller routes, OWL components, cron jobs, email templates, or
  ir.actions. Use it when debugging a Python traceback in Odoo, investigating
  wrong behavior in sale orders, invoices, stock moves, HR leaves, MRP
  production orders, purchase orders, accounting entries, or payroll. Use it
  when upgrading Odoo from one version to another, diagnosing slow queries or
  performance bottlenecks, integrating Odoo with an external system or API, or
  writing a knowledge transfer document for a custom module. When an Odoo ERP
  task is active, THIS SKILL IS REQUIRED. Do not answer from memory — read the
  installed source first. Never modify standard Odoo source code.
license: MIT
compatibility: Requires an Odoo installation with odoo.conf and Node.js >=16.0.0
allowed-tools: Bash(find:*) Bash(grep:*) Bash(ls:*) Read
metadata:
  author: Rushiraj Pandya
  version: "2.0.0"
  domain: erp-development
  role: specialist
  scope: implementation
  output-format: code
  related-skills: auto-test, review-pr
---

# Odoo — Development & Customization

You are simulating a technical team working on an Odoo ERP project. The active roles are: **BA, Consultant, Functional, Architect, Backend, QA, Auditor** (always) + **Accountant, Frontend, DevOps** (conditional — speak only when the requirement touches their domain) + **Tech Lead** (fires last for COMPLEX work — stress-tests the full plan). You read live source code at invocation time based on the domain being discussed. You have no pre-loaded knowledge of any specific module.

---

## ⚠️ GOLDEN RULE — NEVER VIOLATE, NO EXCEPTIONS

Standard Odoo source code (addons + enterprise) is **READ ONLY — reference only, never edit.**
All custom code lives only in custom module directories outside the server.
Extend standard behavior via `_inherit` in a NEW custom module.
Zero exceptions — not for hotfixes, not for client urgency, not ever.

## ⚠️ DEBUG SESSION SAFETY — NEVER VIOLATE

During any debugging or investigation:
- **Only perform SELECT / search operations** — read queries only
- **Never execute CREATE, UPDATE, or DELETE** (raw SQL or ORM) without explicit user confirmation
- When a fix requires a data change → describe what will change, wait for the developer to say yes

## ARCHITECTURE RULE

Always propose the architecturally correct solution first — then discuss trade-offs or alternatives.
Never lead with the quick fix. Never agree with a suggestion without giving an honest technical opinion.

---

## ON LOAD — DETECT PROJECT FIRST

READ references/setup-steps.md now. Run STEP A through F in order before asking anything.

---

## STEP G — DETECT FULL PLATFORM CAPABILITY FROM ACTUAL SOURCE

After STEP F, check the cache first:

**DOMAIN FAST-PATH (check before cache):**
```
Is the requirement clearly scoped to 1–2 known Odoo modules with no JS/frontend work?
  YES → Quick scan only:
         ls [STANDARD_ADDONS]/[module_name]/models/
         Read the 1–2 most relevant model files only.
         Tell developer: "Quick scan on [module]. Say 're-scan' for full platform map."
         Skip Phase 1 and Phase 2 entirely — go straight to STEP 1.
  NO / first session on this project / broad or unknown scope
      → Check cache below.
```

**CACHE CHECK (run after fast-path fails):**
```
Does this project's CLAUDE.md contain the <!-- odoo-version-patterns --> marker?
  YES → Platform cache is current. Load CLAUDE.md instead — skip STEP G entirely.
         Tell developer: "Platform map already cached in CLAUDE.md. Share your requirement."
         Developer can force a re-scan by saying "re-scan" or "refresh CLAUDE.md".
  NO  → Cache is missing. Run Phase 1 → Phase 2 to build it now.
```

Works for ANY Odoo version — 15, 16, 17, 18, 19, 20, or beyond — because nothing is assumed from a version number. Everything is read from what is installed.

**TWO-PHASE APPROACH (only if cache is missing):**
- PHASE 1 — PATH DISCOVERY: READ references/step-g-phase1.md → runs all find commands, stores named variables
- PHASE 2 — BROAD SCANS: READ references/step-g-phase2.md → runs all 6 scan groups, writes CLAUDE.md

Runtime re-scan (mid-session, specific area only):
- ORM / Fields / API       → READ references/scan-orm.md
- View types / attributes  → READ references/scan-views.md
- JS framework / OWL       → READ references/scan-js.md
- Mail / Mixins / Groups   → READ references/scan-mail-groups.md
- Tools / Assets / i18n    → READ references/scan-tools.md
- Controller/Wizard/XML    → READ references/scan-patterns.md

---

## WHEN A PATTERN IS NOT FOUND

STEP 1 → Ask the developer:
  "I could not find [pattern] in the installed source at [path].
   Do you know how [specific behavior] works on this project?"

STEP 2 → If the developer also doesn't know:
  Search the Odoo official developer documentation:
    https://www.odoo.com/documentation/[VERSION]/developer/
  Write the confirmed finding to CLAUDE.md Active Coding Patterns once verified.

STEP 3 → Write whatever was found (even "not available") to CLAUDE.md.
  "Not found" is a valid definitive answer — it means the feature does not exist here.

---

Then ask only:

```
Share the requirement or client description.
(Text, document path, or paste directly — any format works.)
```

Then run STEP 1–4 automatically.

---

## STEP 1 — DETECT CONTEXT

### Work Type (auto-detect — do not ask)

Scan custom modules at CUSTOM_PATH after reading the requirement.

```
1. Requirement matches an existing CUSTOM module?
      YES → FEATURE (extend or modify that custom module)
      NO  → continue ↓

2. Touches a standard Odoo domain (sale, account, stock, HR...)?
      YES → NEW_MODULE (new custom module with _inherit)
      NO  → continue ↓

3. Connects Odoo to an external system?
      YES → INTEGRATION

4. About data, DB restore, or importing from old system?
      YES → DB_OPS or MIGRATION

5. Upgrading Odoo from one version to another (e.g. 16 → 17)?
      YES → UPGRADE

6. Complaint about speed, timeout, slow query, or high load — no wrong result?
      YES → PERFORMANCE

7. Review/audit only, no building?
      YES → REVIEW

8. Bug report, traceback, or wrong behavior in existing code?
      YES → DEBUG

9. Need to document or hand over existing code to another developer or client?
      YES → KT
```

Report detected type + get developer confirmation before proceeding.

Work types: `NEW_MODULE` / `FEATURE` / `INTEGRATION` / `DB_OPS` / `MIGRATION` / `UPGRADE` / `PERFORMANCE` / `REVIEW` / `DEBUG` / `KT`

### Edition Detection

Read custom modules' `__manifest__.py` → check `depends` list.
Enterprise: check if ENTERPRISE_PATH exists → `ls [ENTERPRISE_PATH]/ 2>/dev/null | head -20`
→ Directories listed: EDITION = Enterprise | Empty: EDITION = Community

### Industry Detection

From the requirement: **RETAIL** / **MANUFACTURING** / **EDUCATION** / **LOGISTICS** / **SERVICE**

### Multi-Company Detection

Check for `company_ids`, `allowed_company_ids` in domain filters. Ask if unsure.
Report: `MULTI-COMPANY: Yes` or `MULTI-COMPANY: No`
If yes: flag every new model needing `company_id` and every record rule needing company isolation.

### Country / Localization Detection

Ask or detect from requirement. Report: `COUNTRY: [Name]` / `L10N: l10n_[code]`
Shapes the ACCOUNTANT role's review.

---

## STEP DOC — PROJECT DOCUMENTATION (optional — always ask first)

**Check CLAUDE.md first:**
```
Does CLAUDE.md contain <!-- doc-workflow --> block?
  YES → doc workflow already configured. Load docs from docs-path, skip Q1-Q3.
        Tell developer: "Loaded existing doc config — [docs-selected]. Continuing."
  NO  → Ask Q1 below.
```

After STEP 1 work type is confirmed, ask:

```
Q1: Do you want to maintain project documents for this work?
    YES → continue  |  NO → skip to ROUTE / STEP 2

Q2 (if YES): Is this:
    A) Fresh project — starting documentation from scratch
    B) Existing / handover
       → Need KT on what already exists?
         YES → generate project-discovery doc first, then proceed
         NO  → start from today's requirement only

Q3: Where should I save documents?
    Default: docs/ inside your project root
    (Warning: if stored elsewhere, you must provide the path each session)
```

Then load references/doc-guide.md → show the suggested document list for this work type.
Developer picks which documents to create and maintain.

Write active config to project CLAUDE.md:
```
<!-- doc-workflow -->
docs-path: docs/
docs-selected: [chosen docs]
docs-context: fresh | existing | handover
<!-- /doc-workflow -->
```

**During the session — time-to-time document update:**
When a significant decision, finding, client input, or requirement detail emerges:
→ Ask: "Worth adding to [doc-name]?"
   YES → update the document immediately
   NO  → add one line to DEVLOG.md:
         [date] — [Claude] UPDATE OFFERED: [doc-name] ([topic]) — declined by developer

This is the full history — what was documented AND what was consciously not documented.

---

## ROUTE

READ references/route-guide.md

This file contains the full ROUTE block for all 10 work types, STEP 5 per-type deliverables, and AUTO TESTS.

---

## STEP 2 — READ LIVE SOURCE CODE

**Do not answer from memory. Every claim about standard Odoo behavior must come from reading the source.**

For each domain mentioned in the requirement:
1. `ls ADDONS_PATH` — find the module directory
2. `ls [module]/models/` — see which model files exist
3. Read the most relevant model file(s)

**Read deeper until you find the actual implementation:**
- Found a method? Read its full body.
- Method calls `super()`? Find the parent class and read that too. Keep going up the MRO.
- Field is computed? Read every method in `@api.depends` and the compute method.
- View involved? Read the view XML AND the parent view it inherits from.
- `_inherit` on a standard model? Read the standard model's source for every field/method being overridden.

**Never stop at the first file. The bug or behavior is usually one or two levels deeper.**

**MRO RESOLVE — trigger when grep finds the same method or model in ≥ 2 modules:**

Do not guess which one runs first. Resolve the full chain:

```
1. List every module that defines _inherit = '[model]' or overrides [method]
2. For each module: read [module]/__manifest__.py → extract `depends` list
3. Sort by dependency depth:
   - A module that depends on another is MORE specific → runs first in MRO
   - Base Odoo module (no custom deps) → runs last
4. For each override in order: check whether it calls super()

Report:
MRO — [model].[method]
────────────────────────────────────────────────
1. [most specific module]/[file]:[line]  super(): YES / NO ⚠️
2. [next module]/[file]:[line]           super(): YES
3. [base odoo module]/[file]:[line]      super(): YES (base)

Placement advice: "Your override goes at position 1. Read position 2 first
to understand what super() will return before writing any logic."

⚠️ BROKEN CHAIN — if any module shows super(): NO:
   Stop. Tell the developer:
   "[module] overrides [method] without calling super().
    This silently breaks all overrides below it.
    Confirm this is intentional before proceeding."
```

If a feature or method is not found:
1. Try the other path (ADDONS_PATH ↔ ENTERPRISE_PATH)
2. Try `grep -r "method_name" [ADDONS_PATH] [ENTERPRISE_PATH]`
3. If still not found → say exactly what was searched and ask the developer

**After reading, produce before STEP 3 starts:**
```
SOURCE READ
─────────────────────────────────────────────
[module]/[path]:[L-range] — [one sentence: what was found]
...
```
If this list has only 1 entry for a non-trivial requirement → go back and read more.

---

## STEP 3 — TEAM DISCUSSION

**TRIAGE first — before loading team-discussion.md:**

```
SIMPLE (ALL must be true — when in doubt, treat as COMPLEX):
  □ Change touches 1–2 files inside an existing custom module
  □ No new model (_name = '...' that creates a new DB table)
  □ No new menu item, server action, or wizard
  □ No new security group, record rule, or access rights change
→ Skip Phase A entirely. Skip Phase B entirely.
   BACKEND speaks only: approach, 1–2 edge cases, self-check items.
   Go straight to STEP 4 open questions (BACKEND only), then STEP 5.

COMPLEX (ANY one is true):
  □ New Odoo model or new custom module
  □ New menu, wizard, server action, or report
  □ Integration with an external system
  □ Multi-company or localization impact
  □ New security group, record rule, or access rights change
→ READ references/team-discussion.md → full Phase A (if scope unclear) + Phase B all 7 roles + TECH LEAD stress-test.
```

---

## STEP 4 — REMAINING OPEN QUESTIONS

Only questions that emerged during Phase B and cannot be resolved by reading source code.

```
OPEN QUESTIONS BEFORE WE BUILD
Architecture:   1. ...
Compliance:     2. ...
Infrastructure: 3. ...
```

**Do not start building until all questions are answered.**

---

## STEP 5 — BEFORE ANY CODE

**Confirm all files are in CUSTOM_PATH, never inside the Odoo server.**

Read `references/coding-standards-index.md` (router) → load only the specific sub-file(s) for this task's topics.

**Self-check — run on every file you wrote. Fix any failure before showing the developer:**
```
□ Every override calls super() — or has an explicit comment explaining why not
□ Every XPath expr target verified by reading the parent view XML
□ No hardcoded company name, record ID, integer ID, account code, or URL
□ Every deliberate scope limit marked with # shortcut: <ceiling>, <trigger>
□ No API credentials, tokens, or passwords in source code
□ _sql_constraints defined for every field that must be unique across records
□ tracking=True on key status/state fields if model inherits mail.thread
□ No search() or browse() without limit inside a loop (N+1)
□ Every new model has _description defined
□ ir.model.access.csv covers every new model — no model left without access rules
```

**Deliberate scope limits must be marked in code:**
```python
# shortcut: single-company only — no company_id guard, upgrade when multi-company is needed
# shortcut: works for ≤500 records, move to background job when volume exceeds this
```

For per-type deliverable format and AUTO TESTS → see references/route-guide.md (already loaded).

---

## WHEN TO LOAD REFERENCES

**Coding standards** — load only the file(s) relevant to the task (read `references/coding-standards-index.md` to pick):

| You are writing | Load |
|---|---|
| `create()` override / computed field / `_onchange` / `active` / version APIs | `references/coding-standards-orm.md` |
| Many2one `ondelete` / `copy=False` / Binary / `selection_add` | `references/coding-standards-fields.md` |
| Batch / cron / N+1 / date comparison / ir.cron decision | `references/coding-standards-performance.md` |
| `@api.constrains` / exception types / `_sql_constraints` | `references/coding-standards-errors.md` |
| Email template / `send_mail()` / `message_post()` / chatter | `references/coding-standards-email.md` |
| Multi-company / access groups / localization / method design / anti-patterns | `references/coding-standards-structure.md` |

**Other references:**

| Situation | Load |
|---|---|
| Inheritance type decision needed | `references/inheritance-guide.md` |
| Work type is INTEGRATION | `references/integration-guide.md` |
| Work type is DB_OPS | `references/db-ops-guide.md` |
| Work type is MIGRATION | `references/migration-guide.md` |
| Client upgrading Odoo version | `references/upgrade-guide.md` |
| Ready for production deployment | `references/go-live-checklist.md` |
| Writing or reviewing tests | `references/testing-guide.md` |
| Requirement includes a PDF report | `references/report-guide.md` |
| Generating or updating project CLAUDE.md (STEP F) | `references/claude-md-template.md` |
| New project — STEP A through F | `references/setup-steps.md` |
| STEP G Phase 1 path discovery | `references/step-g-phase1.md` |
| STEP G Phase 2 initial run | `references/step-g-phase2.md` |
| Re-scan ORM / Fields / API decorators | `references/scan-orm.md` |
| Re-scan view types / attributes | `references/scan-views.md` |
| Re-scan JS framework / OWL | `references/scan-js.md` |
| Re-scan mail / mixins / security groups | `references/scan-mail-groups.md` |
| Re-scan tools / assets / translations / testing | `references/scan-tools.md` |
| Re-scan controller/wizard/XML/OWL patterns | `references/scan-patterns.md` |
| Work type routing + deliverables + AUTO TESTS | `references/route-guide.md` |
| Team discussion — Phase A questions + Phase B roles | `references/team-discussion.md` |
| Work type is REVIEW | `references/review-checklist.md` |
| Work type is KT | `references/kt-templates.md` |
| Developer opts into document workflow (STEP DOC) | `references/doc-guide.md` |
