# odoo-dev — Claude Skill for Odoo Development

[![test](https://github.com/RushirajPandya/OdooDevSkill/actions/workflows/test.yml/badge.svg)](https://github.com/RushirajPandya/OdooDevSkill/actions/workflows/test.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

A Claude Code skill that simulates a **10-role technical team** for any Odoo ERP project. 7 roles always active (BA, Consultant, Functional, Architect, Backend, QA, Auditor) + 3 conditional (Accountant, Frontend, DevOps — speak only when the requirement touches their domain) + 1 senior reviewer (Tech Lead — fires last for COMPLEX work, stress-tests the full plan).

Works with **any Odoo project** — detects version, edition (CE/EE), custom addons path, and industry verticals automatically from `odoo.conf`.

Covers all work types: `NEW_MODULE` / `FEATURE` / `INTEGRATION` / `DB_OPS` / `MIGRATION` / `UPGRADE` / `PERFORMANCE` / `REVIEW` / `DEBUG` / `KT`

---

## Install

```bash
cd ~/.claude/skills
git clone https://github.com/RushirajPandya/OdooDevSkill.git odoo-dev
```

Restart Claude Code. Then use it with:

```
/odoo-dev
```

---

## Update

```bash
cd ~/.claude/skills/odoo-dev
git pull origin main
```

---

## Per-project install (recommended)

The skill rules inject once when you run `/odoo-dev`. In a long conversation Claude can drift. The install command sets up **4 enforcement layers** so the rules are always in context.

| Layer | What it does | Priority |
|---|---|---|
| **CLAUDE.md** | Core gates written into the project file Claude Code reads at every session start | System prompt — highest |
| **UserPromptSubmit hook** | Reinjects the gates before **every** Claude turn | User authority |
| **PreToolUse hook** | Hard-blocks Write, Edit, and destructive Bash on standard Odoo paths at the tool level | Tool level — cannot be talked around |
| **/odoo-dev skill** | Full 10-role workflow loaded on demand | Instruction |

**Install in an Odoo project** (run once per project, requires Node.js):

```bash
node ~/.claude/skills/odoo-dev/scripts/install.js /path/to/your/odoo/project
```

Or from inside the project directory:

```bash
cd /your/odoo/project
node ~/.claude/skills/odoo-dev/scripts/install.js
```

This writes four things:
1. `UserPromptSubmit` hook → `.claude/settings.json`
2. `PreToolUse` hook (matcher: `Write|Edit|Bash`) → `.claude/settings.json`
3. Protected paths list → `.claude/odoo-protected-paths.json`
4. Core gates section → `CLAUDE.md` (creates the file if it doesn't exist)

Start a new Claude Code session to activate all layers.

**Remove:**

```bash
node ~/.claude/skills/odoo-dev/scripts/uninstall.js /path/to/your/odoo/project
```

Removes both hooks, the protected-paths file, and the CLAUDE.md section. The install is idempotent — running it twice never duplicates anything.

---

## What it does

1. **ON LOAD** — reads `odoo.conf` to detect: version, standard addons path, enterprise path (if present), all custom addons paths, and OS platform
2. **STEP 1** — auto-detects work type, edition, industry, multi-company setup, and country localization
3. **STEP DOC** *(optional)* — offers to maintain project documents (PRD, tech spec, test plan, DEVLOG) throughout the session
4. **STEP 2** — reads live Odoo source code from your actual installation (never from Claude's memory). Includes **MRO RESOLVE** when the same method exists in multiple modules
5. **STEP 3** — 10-role team discussion with **Tech Lead senior review** (auto-skipped for simple changes)
6. **STEP 4** — consolidated open questions before any code is written
7. **STEP 5** — delivers the right output for the work type

---

## Key features

### MRO RESOLVE — override chain detection

When the same method or model exists in 2+ modules, the skill resolves the full Python MRO chain:

```
MRO — sale.order.write
────────────────────────────────────────────────
1. my_sale_custom/models/sale_order.py:L45   super(): YES
2. sale_stock/models/sale_order.py:L112      super(): NO ⚠️
3. sale/models/sale_order.py:L89             super(): YES (base)

⚠️ BROKEN CHAIN — sale_stock overrides write() without calling super().
   This silently breaks all overrides below it.
   Confirm this is intentional before proceeding.
```

No guessing which override runs first. Reads `__manifest__.py` to build actual dependency order.

---

### Tech Lead — senior adversarial review

Fires last in Phase B for COMPLEX work. Reads all 7 role findings and stress-tests the plan in two parts:

**PART 1 — General stress-test:**
- Silent failure scenario (wrong result with no error)
- Scale at 10x volume
- Concurrency (two users simultaneously)
- Role finding contradictions
- Simpler alternative (90% of cases with 20% of the code)
- Handover risk
- Most likely production incident in 30 days

**PART 2 — Odoo senior review:**
- Business flow alignment (works with Odoo state machine or fights it?)
- Framework first (native mechanism available — server action, ir.rule, ir.cron?)
- Module interaction risk (other installed modules touching same model/method?)
- Upgrade risk (version-specific APIs that break on next version?)
- Pattern match (approach matches Active Coding Patterns in this installation?)

Tech Lead ends with **CLEAR** (no issues) or **ISSUES FOUND** (developer decides on each). Developer's decisions are logged in DEVLOG.md if doc workflow is active.

---

### STEP DOC — project documentation workflow

After work type is confirmed, the skill asks:

```
Q1: Do you want to maintain project documents for this work?

Q2: Fresh project or existing/handover?
    Handover → Need KT on what already exists, or start from today's requirement?

Q3: Where to save? (default: docs/ inside project root)
```

Developer picks which documents to maintain. The skill generates them from the Phase B discussion — no manual writing needed.

**Supported documents:**

| Document | Purpose |
|---|---|
| `req.md` | Functional requirements, user stories, acceptance criteria |
| `tech_spec.md` | Architecture decisions, models, fields, methods |
| `flow.md` | Business process flow step by step |
| `test.md` | Test cases, edge cases, regression checklist |
| `api.md` | Integration / API specification |
| `security.md` | Access groups, record rules, portal exposure |
| `migration.md` | Data mapping, rollback plan, verification checklist |
| `decisions.md` | Client decisions log — pending and locked |
| `DEVLOG.md` | Full project history (built / tested / decided / declined) |

**Document update protocol:**
Throughout the session, when a significant decision or finding emerges, the skill asks: *"Worth adding to [doc]?"*

- YES → updates the document immediately
- NO → logs one line in DEVLOG.md: `[date] — [Claude] UPDATE OFFERED: [doc] ([topic]) — declined`

Nothing is silently lost. DEVLOG captures what was documented AND what was consciously not documented.

**DEVLOG format:**
```
## 2026-12-11

- [Claude] BUILT: sale_custom_discount — added discount field to sale.order line
- [Rushiraj] CLIENT DECISION: discount max 30% — confirmed by client
- [Rushiraj] WAITING: client to confirm tax handling
- [Claude] UPDATE OFFERED: tech_spec.md (tax handling) — declined by developer
- [Tech Lead] ISSUE RAISED: no company_id on model — multi-company risk
  → [Rushiraj] DECISION: accept — client is single-company only
```

---

### SIMPLE / COMPLEX triage

Before loading the full team discussion, the skill triages:

**SIMPLE** (all must be true):
- Change touches 1–2 files inside an existing custom module
- No new model, menu, server action, or wizard
- No new security group, record rule, or access rights change

→ BACKEND speaks only. Phase A and Phase B skipped entirely. Saves ~6,000 tokens per simple feature.

**COMPLEX** (any one is true):
- New Odoo model or new custom module
- New menu, wizard, server action, or report
- Integration with an external system
- Multi-company or localization impact
- New security group, record rule, or access rights change

→ Full Phase A + Phase B + Tech Lead.

---

## How STEP G works (the key differentiator)

Most Odoo tools answer from memory — they know what the sale module looked like in some training snapshot. This skill reads **your actual installed Odoo source** at the start of every session.

**Domain fast-path:** If the requirement is scoped to 1–2 known modules with no JS/frontend work, the skill does a quick targeted scan and skips the full platform map. Saves 5–15 min on narrowly-scoped sessions.

**Full scan (Phase 1 + Phase 2):** Runs 25 `find` commands to discover all module paths, then 6 broad scans to detect ORM style, view attributes, mail mixins, security groups, JS/OWL patterns, and controller patterns. Results are written to `CLAUDE.md` as **Active Coding Patterns** (marked `<!-- odoo-version-patterns -->`).

On the next session, STEP G is **skipped entirely** — Claude reads CLAUDE.md instead. Developer can say "re-scan" to force a fresh scan.

---

## Example session output

```
▶ ON LOAD
  CONFIG       /opt/odoo17/odoo.conf
  VERSION      17.0
  STANDARD     /opt/odoo17/addons/
  ENTERPRISE   not detected
  CUSTOM       /opt/odoo17/custom/
  ENVIRONMENT  production

  Platform capability map already cached in CLAUDE.md. Share your requirement.

▶ STEP 1 — Work type detected: NEW_MODULE
  Confirm before proceeding? yes

▶ STEP DOC
  Do you want to maintain project documents? yes
  Fresh project or existing? existing — start from today's requirement
  Save to: docs/
  Selected: req.md · tech_spec.md · test.md · DEVLOG.md

▶ STEP 2 — Source reads
  sale.order          /opt/odoo17/addons/sale/models/sale_order.py:L89
  mail.thread         /opt/odoo17/addons/mail/models/mail_thread.py:L221

▶ STEP 3 — Team discussion (COMPLEX)
  [BA] ...
  [CONSULTANT] ...
  [ARCHITECT] ...
  [BACKEND] ...
  [QA] ...
  [AUDITOR] ...
  [TECH LEAD] PART 1 + PART 2 ...
  ISSUES FOUND — 2 items. Developer to decide.

▶ STEP 5 — Deliverables
  my_vip_sales/__manifest__.py
  my_vip_sales/models/sale_order.py
  my_vip_sales/views/sale_order_views.xml
  my_vip_sales/security/ir.model.access.csv
  my_vip_sales/tests/test_sale_order_vip.py
  docs/req.md · docs/tech_spec.md · docs/test.md · docs/DEVLOG.md
```

---

## References loaded on demand (30 files)

**Coding standards** (router → load only the sub-file(s) you need):

| You are writing | File |
|---|---|
| `create()` override / computed field / `_onchange` / version APIs | `references/coding-standards-orm.md` |
| Many2one `ondelete` / `copy=False` / Binary / `selection_add` | `references/coding-standards-fields.md` |
| Batch / cron / N+1 / date comparison / ir.cron decision | `references/coding-standards-performance.md` |
| `@api.constrains` / exception types / `_sql_constraints` | `references/coding-standards-errors.md` |
| Email template / `send_mail()` / `message_post()` / chatter | `references/coding-standards-email.md` |
| Multi-company / access groups / localization / anti-patterns | `references/coding-standards-structure.md` |

**Other references:**

| Situation | File |
|---|---|
| Which standard file to load (router) | `references/coding-standards-index.md` |
| Inheritance type decision | `references/inheritance-guide.md` |
| External system integration | `references/integration-guide.md` |
| DB restore / anonymize / sequences | `references/db-ops-guide.md` |
| Data migration between Odoo versions | `references/migration-guide.md` |
| Upgrading Odoo version (e.g. 16 → 17) | `references/upgrade-guide.md` |
| Pre-production checklist | `references/go-live-checklist.md` |
| Writing or reviewing tests | `references/testing-guide.md` |
| PDF report requirement | `references/report-guide.md` |
| Generating / updating project CLAUDE.md | `references/claude-md-template.md` |
| New project setup (STEP A–F) | `references/setup-steps.md` |
| STEP G Phase 1 — path discovery | `references/step-g-phase1.md` |
| STEP G Phase 2 — broad scans | `references/step-g-phase2.md` |
| Re-scan ORM / Fields / API | `references/scan-orm.md` |
| Re-scan view types / attributes | `references/scan-views.md` |
| Re-scan JS framework / OWL | `references/scan-js.md` |
| Re-scan mail / mixins / security groups | `references/scan-mail-groups.md` |
| Re-scan tools / assets / translations | `references/scan-tools.md` |
| Re-scan controller/wizard/XML/OWL patterns | `references/scan-patterns.md` |
| Work type routing + deliverables + AUTO TESTS | `references/route-guide.md` |
| Team discussion — Phase A + Phase B roles | `references/team-discussion.md` |
| Work type is REVIEW | `references/review-checklist.md` |
| Work type is KT | `references/kt-templates.md` |
| Developer opts into document workflow | `references/doc-guide.md` |

---

## Golden Rule

Standard Odoo source code is **READ ONLY**. All custom development lives in separate modules via `_inherit`. No exceptions — not for hotfixes, not for client urgency, not ever.

---

## Requirements

- Claude Code (any version)
- **Node.js >= 16.0.0** (for install/uninstall scripts)
- Odoo 15, 16, 17, 18, 19, 20, or beyond (Community or Enterprise)
- Odoo project with `odoo.conf` (or `.odoorc` / `odoo-server.conf`)
- Linux, macOS, or Windows (WSL recommended)

---

## Contributing

1. Fork the repo
2. Create a branch: `git checkout -b fix/your-change`
3. Run tests: `bash tests/run-tests.sh` (21 tests)
4. Run a scenario from `tests/` to verify expected behavior
5. Submit a PR — describe which scenario(s) you tested

---

## License

MIT
