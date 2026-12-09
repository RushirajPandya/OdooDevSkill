# odoo-dev — Claude Skill for Odoo Development

A Claude Code skill that simulates a 10-role technical team for any Odoo ERP project. 7 roles always active (BA, Consultant, Functional, Architect, Backend, QA, Auditor) + 3 conditional (Accountant, Frontend, DevOps — speak only when the requirement touches their domain).

Works with **any Odoo project** — detects version, edition (CE/EE), custom addons path, and industry verticals automatically from `odoo.conf`.

Covers all work types: `NEW_MODULE` / `FEATURE` / `INTEGRATION` / `DB_OPS` / `MIGRATION` / `REVIEW` / `DEBUG` / `KT`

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

The skill rules inject once when you run `/odoo-dev`. In a long conversation Claude can drift. The install command sets up **3 enforcement layers** so the rules are always in context — the same mechanism [ponytail](https://github.com/DietrichGebert/ponytail) uses.

| Layer | What it does | Priority |
|---|---|---|
| **CLAUDE.md** | Core gates written into the project file Claude Code reads at every session start | System prompt — highest |
| **Hook** | Reinjects the gates before **every** Claude turn via `UserPromptSubmit` | User authority |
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

This writes two things:
1. `UserPromptSubmit` hook → `.claude/settings.json`
2. Core gates section → `CLAUDE.md` (creates the file if it doesn't exist)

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

| Situation | File |
|---|---|
| Writing any code or fix | `references/coding-standards.md` |
| Inheritance decision | `references/inheritance-guide.md` |
| External system integration | `references/integration-guide.md` |
| DB restore / anonymize / sequences | `references/db-ops-guide.md` |
| Data migration between Odoo versions | `references/migration-guide.md` |
| Upgrading Odoo version | `references/upgrade-guide.md` |
| Pre-production checklist | `references/go-live-checklist.md` |
| Writing or reviewing tests | `references/testing-guide.md` |
| PDF report requirement | `references/report-guide.md` |
| Generating / updating project CLAUDE.md | `references/claude-md-template.md` |

---

## Golden Rule

Standard Odoo source code is **READ ONLY**. All custom development lives in separate modules via `_inherit`. No exceptions.

---

## Requirements

- Claude Code (any version)
- Odoo 16, 17, 18, or 19 (Community or Enterprise)
- Odoo project with `odoo.conf` (or `.odoorc` / `odoo-server.conf`)
- Linux, macOS, or Windows (WSL recommended)

---

## License

MIT
