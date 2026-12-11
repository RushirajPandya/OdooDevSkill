# Changelog

## [2.0.0] — 2026-12-11

### Added — Project documentation workflow + Tech Lead Odoo senior review

**STEP DOC — optional document workflow (developer opts in)**
- Fires after STEP 1 (work type confirmed), before STEP 2
- Three questions: do you want docs? fresh or existing/handover? where to save?
- For handover: asks if developer needs KT on existing modules or starts from today
- Shows suggested document set by work type (from references/doc-guide.md)
- Stores active config in project CLAUDE.md under `<!-- doc-workflow -->` block
- Future sessions auto-detect and load docs from that block

**Document update protocol (throughout session)**
- When significant decision/finding emerges: skill asks "worth adding to [doc-name]?"
- YES → update document immediately
- NO → logs one line in DEVLOG.md: "[date] — [Claude] UPDATE OFFERED: [doc] ([topic]) — declined"
- Full history in DEVLOG: what was documented AND what was consciously not documented

**DEVLOG.md — project memory**
- Simple dated log: date + who + action + what
- Who identifiers: [Claude], [Developer name], [Client via Developer], [Tech Lead]
- Captures: BUILT, TESTED, DECIDED, LOCKED, WAITING, RISK ACCEPTED, UPDATE OFFERED/DECLINED
- Tech Lead issues + developer decisions logged after Phase B

**references/doc-guide.md — new reference file**
- Document selection matrix by work type (minimum viable set)
- CLAUDE.md storage format for doc-workflow config
- Document update protocol
- DEVLOG format with examples
- Templates: req.md, tech_spec.md, flow.md, test.md, api.md, security.md, migration.md, decisions.md, DEVLOG.md
- 30th reference file (was 29)

**Tech Lead — updated framing + Odoo senior review (PART 2)**
- Removed PLAN APPROVED / PLAN BLOCKED (Tech Lead raises, developer decides)
- New ending: CLEAR (no issues) or ISSUES FOUND (developer's call on each)
- Added PART 2 — Odoo senior review (fires after generic stress-test):
  - Business flow alignment: works with Odoo state machine or fights it?
  - Framework first: native mechanism (server action, ir.rule, ir.cron) vs custom code?
  - Module interaction risk: other installed modules touching same model/method?
  - Upgrade risk: version-specific APIs that break on next version?
  - Pattern match: approach matches Active Coding Patterns in this installation?
- After developer decides on each issue: Claude logs decisions in DEVLOG.md if doc-workflow active

**Hook update**
- Added DOC-WORKFLOW reminder: "if <!-- doc-workflow --> in CLAUDE.md, time-to-time ask to update selected docs; log declines in DEVLOG"
- Updated COMPLEX description: "TECH LEAD (PART 1+2)" instead of "stress-test"

### Tests
- Updated Test 18: now checks CLEAR/ISSUES FOUND + Business flow alignment + Framework first
- Added Test 19: doc-guide.md exists with DEVLOG, doc-workflow, UPDATE OFFERED
- Added Test 20: SKILL.md STEP DOC section with Q1/Q2/Q3 and doc update protocol
- Added Test 21: hook contains DOC-WORKFLOW reminder line
- Updated Test 9: 30 reference files (added doc-guide.md)
- 21 tests total

### Version
- Bumped to 2.0.0 across SKILL.md, package.json, agent.yaml

---

## [1.9.0] — 2026-12-11

### Added — Tech Lead stress-test role in Phase B

**[TECH LEAD] — 8th Phase B role, fires last for COMPLEX work only**
- Reads all 7 role findings and attacks the plan adversarially
- Checks: silent failure scenario, scale at 10x volume, concurrency (two users simultaneously), role finding contradictions, simpler alternative, handover risk, most likely production incident in 30 days
- Must end with either `PLAN APPROVED` or `PLAN BLOCKED — [fatal flaw]`
- If PLAN BLOCKED: hard stop, no STEP 4, developer must revise approach before proceeding
- Not a domain role — its only job is to find the fatal flaw before any code is written
- Updated SKILL.md roles intro and STEP 3 COMPLEX description
- Updated UserPromptSubmit hook reminder to reference Tech Lead

### Version
- Bumped to 1.9.0 across SKILL.md, package.json, agent.yaml

---

## [1.8.0] — 2026-12-11

### Added — MRO RESOLVE in STEP 2

**MRO RESOLVE — full override chain resolution (better than symbol tracer)**
- Triggers automatically in STEP 2 when grep finds the same method or model in ≥ 2 modules
- Reads each module's `__manifest__.py` to build the actual dependency order
- Reports the full override chain in MRO order (most specific → base), not just which one runs first
- Checks every override for `super()` call — flags broken chains before any code is written
- Gives placement advice: "your override goes at position X, read position X+1 first"
- Hard stop if any module in the chain is missing `super()` — reports to developer before proceeding
- No new tool needed — integrated into the natural STEP 2 read-deeper flow

**Why better than a standalone symbol tracer:**
- Shows the full chain, not just the top
- Detects broken `super()` chains — the most common silent bug in Odoo customisation
- Gives placement advice, not just identification
- Requires only reading `__manifest__.py` files — no external tool dependency

### Version
- Bumped to 1.8.0 across SKILL.md, package.json, agent.yaml

---

## [1.7.0] — 2026-12-11

### Changed — time and token optimisation

**Phase B SIMPLE/COMPLEX triage (Change 1 — biggest gain)**
- Added triage gate at STEP 3 before loading team-discussion.md
- SIMPLE (all true: 1–2 files, no new model, no new menu, no new security): BACKEND only → skip Phase A and Phase B entirely
- COMPLEX (any: new model/module, menu, integration, multi-company, security change): full Phase A + Phase B as before
- Expected saving: 60–70% of Phase B cost on simple day-to-day work (~6,000 tokens, ~12 min per simple feature)
- Updated team-discussion.md header to enforce the gate at load time

**Domain fast-path in STEP G (Change 3)**
- Added DOMAIN FAST-PATH check before CACHE CHECK in STEP G
- If requirement is scoped to 1–2 known modules with no JS/frontend: quick ls + 1–2 model file reads, skip Phase 1 and Phase 2
- Saves 5–15 min and 15,000–60,000 tokens on narrowly-scoped sessions

**Shortened UserPromptSubmit inject hook (Change 2)**
- Hook reminder cut from ~400 tokens to ~180 tokens per message
- Removed verbose explanation; kept only the 7 rules that drift in long sessions
- Rules still present: source-first, COMPLEX/SIMPLE Phase B gate, DEBUG safety, route gates, UPGRADE, PERFORMANCE, shortcut comment
- Expected saving: ~220 tokens per message → ~4,000–11,000 tokens on a 20–50 message session

### Version
- Bumped to 1.7.0 across SKILL.md, package.json, agent.yaml

---

## [1.6.0] — 2026-12-11

### Added — final 3 audit findings fixed

**Bash-level write protection (HIGH)**
- `hooks/odoo-pretooluse.js` now also fires on `Bash` tool calls (matcher: `Write|Edit|Bash`)
- `isWriteOnGuarded()` checks for destructive Bash patterns on guarded paths:
  - `sed -i` / `sed --in-place` — in-place file editing
  - `patch` — applies diffs to source files
  - `chmod` / `chown` / `truncate` — file metadata/content changes
  - `tee <guarded-path>` — stream output written to guarded file
  - `rm <guarded-path>` — file deletion within guarded path
  - `> <guarded-path>` / `>> <guarded-path>` — shell redirect to guarded file
- Read-only Bash operations (`grep`, `find`, `ls`, `cat`) on guarded paths are NOT blocked
- `install.js` PreToolUse matcher updated: `Write|Edit` → `Write|Edit|Bash`
- `agent.yaml` PreToolUse matcher updated: `Write|Edit` → `Write|Edit|Bash`
- Tests expanded: Bash guard (test 12 — sed -i blocked, test 13 — grep allowed), CI file exists (test 11), version cross-check across SKILL.md / package.json / agent.yaml (test 14) — 14/14 passing

**GitHub Actions CI (MEDIUM)**
- `.github/workflows/test.yml` — runs `bash tests/run-tests.sh` on push and PR to main
- Uses `actions/checkout@v4` + `actions/setup-node@v4` (Node 20)
- Tests now auto-run on every commit, not just manually

**LICENSE file (MEDIUM)**
- `LICENSE` — MIT License text, copyright (c) 2026 Rushiraj Pandya
- Matches `license: MIT` declared in SKILL.md, package.json, and agent.yaml
- Required by npm, GitHub license detector, and package managers

### Changed
- Version bumped to 1.6.0 across SKILL.md, package.json, agent.yaml

---

## [1.5.0] — 2026-12-11

### Added — ECC (320k stars) benchmark findings applied

**PreToolUse hook — hard block at tool level (HIGH priority fix)**
- New `hooks/odoo-pretooluse.js` fires on every `Write` and `Edit` tool call
- Checks the target `file_path` against stored protected paths
- Blocks with exit code 1 and a clear error box if path is under STANDARD_ADDONS or ENTERPRISE
- Primary path source: `.claude/odoo-protected-paths.json` (written by install.js)
- Fallback: reads `STANDARD:` and `ENTERPRISE:` lines from project CLAUDE.md
- `install.js` now registers `PreToolUse` hook in settings.json alongside existing `UserPromptSubmit`
- `install.js` detects Odoo paths from odoo.conf and writes `.claude/odoo-protected-paths.json`
- `uninstall.js` removes PreToolUse hook and deletes the protected-paths file
- 4-layer enforcement: CLAUDE.md + UserPromptSubmit + **PreToolUse** + /odoo-dev skill

**agent.yaml — ECC catalog manifest**
- Registers the skill in ECC-compatible harnesses and catalogs
- Declares `spec_version: "0.1.0"`, `model.preferred: claude-opus-5-5`, fallback chain
- Lists both hooks (UserPromptSubmit + PreToolUse) in catalog format
- Documents install/uninstall commands

**Executable test suite (10 tests, all passing)**
- `tests/run-tests.sh` — shell-script test runner, exit code 0/1
- Tests 1-2: frontmatter compliance (required fields, no triggers)
- Test 3: agent.yaml has required catalog fields
- Tests 4-6: PreToolUse hook (exists, blocks standard path, allows custom path)
- Tests 7-8: install.js idempotent, uninstall.js cleans up all 3 artifacts
- Test 9: all 29 reference files present
- Test 10: no stale metadata.triggers cross-references

### Changed
- Version bumped to 1.5.0 across SKILL.md, package.json, agent.yaml
- install.js output updated: [1/3] hooks, [2/3] protected paths, [3/3] CLAUDE.md
- uninstall.js output updated: [1/3] hooks, [2/3] protected paths, [3/3] CLAUDE.md

---

## [1.4.0] — 2026-12-10

### Breaking: frontmatter restructured to official Agent Skills Open Standard
- **Removed** `metadata.triggers` — this field is not in the official standard and was likely inert. Auto-invocation is driven by `description` only.
- **Rewrote `description`** — now embeds invocation keywords (customize, _inherit, traceback, debugging, upgrading, integrations, performance, accounting, KT) with explicit enforcement language: "When an Odoo ERP task is active, THIS SKILL IS REQUIRED."
- **Added `compatibility`** field: "Requires an Odoo installation with odoo.conf and Node.js >=16.0.0"
- **Added `allowed-tools`** field: `Bash(find:*) Bash(grep:*) Bash(ls:*) Read` — pre-approves the most common Phase 1 / STEP 2 operations without permission prompts

### Added
- `tests/` directory with 5 scenario files verifying critical skill behaviors:
  - `scenario-new-module.md` — full STEP A–G + Phase B + deliverables
  - `scenario-review-to-fix.md` — REVIEW→FIX gate (must re-classify as FEATURE)
  - `scenario-debug-to-fix.md` — DEBUG→FIX gate (grep callers first, then Phase B)
  - `scenario-upgrade.md` — UPGRADE gate (load upgrade-guide.md, skip Phase B)
  - `scenario-performance.md` — PERFORMANCE diagnosis A/B/C/D/E before any fix
- README: "How STEP G works" section explaining live source scan vs memory
- README: Example session output showing what ON LOAD → STEP 5 looks like
- README: Node.js >= 16.0.0 requirement (was only in package.json)
- README: Contributing section referencing tests/

### Changed
- Bumped `metadata.version` to `1.4.0`
- package.json version → `1.4.0`

---

## [1.3.0] — 2026-12-10

### Added
- Full `metadata:` block in SKILL.md frontmatter: triggers, version, author, domain, role, scope, output-format, related-skills, license (world standard from jeffallan/claude-skills)
- STEP G cache check — skips full re-scan when CLAUDE.md already has `<!-- odoo-version-patterns -->` marker
- `ODOO_PKG` variable defined in setup-steps.md STEP D (directory containing release.py)
- `L10N_DIRS` variable in step-g-phase1.md — subset of ALL_ADDON_DIRS for installed l10n_* modules
- UPGRADE and PERFORMANCE route gates in hook and install script
- `.gitignore`, `package.json`, `CHANGELOG.md` (standard open-source repo files)

### Changed
- SKILL.md split from 889 lines into lean 292-line orchestrator + reference files
- `references/coding-standards.md` → `references/coding-standards-index.md` (router naming)
- `references/step-g-setup.md` → `references/step-g-phase2.md` (phase naming consistency)
- `references/scan-data.md` → `references/scan-mail-groups.md` (content-accurate naming)
- `references/phase-b-roles.md` → `references/team-discussion.md` (scope-accurate naming)
- README work types updated to include UPGRADE and PERFORMANCE (was 8, now 10)
- README references table updated to list all 29 reference files (was 10)
- README Odoo version range extended to 15–20+ (was 16–19)
- Hardcoded "33 checklist items" removed from hook and install script

### New reference files extracted from original SKILL.md
- `references/setup-steps.md` — STEP A through F
- `references/step-g-phase1.md` — Phase 1 path discovery (25 find commands)
- `references/route-guide.md` — all 10 work type routes + STEP 5 deliverables + AUTO TESTS
- `references/team-discussion.md` — Phase A questions + Phase B all 10 roles

## [1.2.0] — prior

- Initial public release with 8 work types and 10-role team simulation
