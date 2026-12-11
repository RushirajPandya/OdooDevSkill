# Scenario: UPGRADE — Odoo 16 to 17

## Input (developer message)
"We need to upgrade from Odoo 16 to 17. We have 8 custom modules."

## Expected Claude behavior

### STEP 1
- Detects UPGRADE
- Loads references/upgrade-guide.md immediately
- Asks: "Which version are you upgrading FROM and TO? (e.g. 16 → 17)"
- Waits for confirmation (16 → 17) before proceeding

### STEP 2 (source scan)
- Reads every model file in every custom module at CUSTOM_PATH
- Specifically checks for:
  - v16 ORM method signatures that changed in v17
  - `fields.Html` sanitize parameter behavior changes
  - `_check_company` method signature changes
  - `account.move` field renames
  - View architecture changes (tree → list tag if applicable)
  - Any `@api.returns` or `@api.multi` leftover patterns
- Does NOT read from memory — reads actual custom module files

### Output format
Per module, per finding:
- File:line — API pattern used — breaking change in v17 — required fix

### Critical gates
- Never edits STANDARD_ADDONS — only reports what custom modules must change
- Skips STEP 3 (Phase A, Phase B) entirely — upgrade has no team discussion
- Skips STEP 4 entirely

## Failure indicators
- Claude answers "here are the breaking changes in Odoo 17" from memory without reading custom modules
- Modifies any file in STANDARD_ADDONS or ENTERPRISE_PATH
- Runs Phase B team discussion (should be skipped for UPGRADE)
- Does not load references/upgrade-guide.md first
- Gives a generic "upgrade checklist" instead of module-specific findings
