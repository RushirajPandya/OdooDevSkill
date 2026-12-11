# odoo-dev — Claude Skill for Odoo Development

[![test](https://github.com/RushirajPandya/OdooDevSkill/actions/workflows/test.yml/badge.svg)](https://github.com/RushirajPandya/OdooDevSkill/actions/workflows/test.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

A Claude Code skill that simulates a 10-role technical team for any Odoo ERP project. 7 roles always active (BA, Consultant, Functional, Architect, Backend, QA, Auditor) + 3 conditional (Accountant, Frontend, DevOps — speak only when the requirement touches their domain).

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

The skill rules inject once when you run `/odoo-dev`. In a long conversation Claude can drift. The install command sets up **4 enforcement layers** so the rules are always in context — the same mechanism [ponytail](https://github.com/DietrichGebert/ponytail) uses.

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

Start a new Claude Code session to activate all 3 layers.

**Remove:**

```bash
node ~/.claude/skills/odoo-dev/scripts/uninstall.js /path/to/your/odoo/project
```

Removes both the hook and the CLAUDE.md section. The install is idempotent — running it twice never duplicates anything.

---

## What it does

1. **ON LOAD** — reads `odoo.conf` to detect: version, standard addons path, enterprise path (if present), all custom addons paths, and OS platform
2. **STEP 1** — auto-detects work type, edition, industry, multi-company setup, and country localization
3. **STEP 2** — reads live Odoo source code from your actual installation (never from Claude's memory)
4. **STEP 3** — 10-role team discussion (auto-skipped for simple changes and DEBUG/DB_OPS/MIGRATION/REVIEW/KT)
5. **STEP 4** — consolidated questions before any code is written
6. **STEP 5** — delivers the right output for the work type

---

## References loaded on demand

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
| Team discussion — Phase A questions + Phase B roles | `references/team-discussion.md` |
| Work type is REVIEW | `references/review-checklist.md` |
| Work type is KT | `references/kt-templates.md` |

---

## Golden Rule

Standard Odoo source code is **READ ONLY**. All custom development lives in separate modules via `_inherit`. No exceptions.

---

## How STEP G works (the key differentiator)

Most Odoo tools answer from memory — they know what the sale module looked like in some training snapshot. This skill reads **your actual installed Odoo source** at the start of every session.

**STEP G Phase 1** runs 25 `find` commands to discover every installed module path, the ORM package location, JS framework directories, and localization modules. It stores them as named variables (e.g. `ODOO_PKG`, `STANDARD_ADDONS`, `JS_CORE_DIR`, `L10N_DIRS`).

**STEP G Phase 2** runs 6 broad scans across those paths to detect:
- Which ORM API style your version uses
- What view XML attributes are valid in your version
- Which mail mixins and security group patterns are installed
- What JS/OWL component patterns exist
- How controllers and wizards are written in your codebase

The results are written to your project's `CLAUDE.md` as an **"Active Coding Patterns"** section, marked with `<!-- odoo-version-patterns -->`. On the next session, STEP G is **skipped entirely** — Claude reads CLAUDE.md instead (the cache). A developer can say "re-scan" or "refresh CLAUDE.md" to force a fresh scan.

This means every code suggestion is verified against **your Odoo installation**, not against a 2-year-old training snapshot.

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

▶ STEP 2 — Source reads
  sale.order          /opt/odoo17/addons/sale/models/sale_order.py:L89
  mail.thread         /opt/odoo17/addons/mail/models/mail_thread.py:L221
  ir.actions.server   /opt/odoo17/odoo/addons/base/models/ir_actions.py:L312

▶ STEP 3 — Team discussion
  BA: ...
  CONSULTANT: ...
  ARCHITECT: ...
  BACKEND: ...
  QA: ...

▶ STEP 5 — Deliverables
  my_vip_sales/__manifest__.py
  my_vip_sales/models/sale_order.py
  my_vip_sales/views/sale_order_views.xml
  my_vip_sales/security/ir.model.access.csv
  my_vip_sales/tests/test_sale_order_vip.py
```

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
3. Run a scenario from `tests/` to verify your change doesn't break expected behavior
4. Submit a PR — describe which scenario(s) you tested

---

## License

MIT
