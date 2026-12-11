# STEP G — PHASE 1: PATH DISCOVERY
# Load when STEP G needs to run (new project, or developer requests a re-scan).
# Run ALL finds in one pass. Store each result as a named variable.
# Then: READ references/step-g-phase2.md for Phase 2 broad scans.

---

## Instructions

No hardcoded sub-paths. No assumed module names or directory structures.
Every path is confirmed to exist before scanning it.
If a variable is empty → write "[capability]: not available", skip that scan, move on.

Run ALL of the following finds now. Store each result as a named variable.
Print the full discovery table to the developer, then proceed to Phase 2 immediately.

---

## ORM SOURCE FILES

```
MODELS_FILE    = find [ODOO_PKG] -maxdepth 1 -name "models.py" 2>/dev/null | head -1
FIELDS_FILE    = find [ODOO_PKG] -maxdepth 1 -name "fields.py" 2>/dev/null | head -1
API_FILE       = find [ODOO_PKG] -maxdepth 1 -name "api.py"    2>/dev/null | head -1
TOOLS_DIR      = find [ODOO_PKG] -maxdepth 1 -type d -name "tools" 2>/dev/null | head -1
TRANSLATE_FILE = find [ODOO_PKG] -name "translate.py" -path "*/tools/*" 2>/dev/null | head -1
```

## VIEW SYSTEM FILES

```
VIEW_TYPES_FILE = find [STANDARD_ADDONS] -name "ir_ui_view.py"       -path "*/models/*" 2>/dev/null | head -1
REPORT_FILE     = find [STANDARD_ADDONS] -name "ir_actions_report.py" -path "*/models/*" 2>/dev/null | head -1
```

## VIEW RENDERER DIRECTORIES

```
LIST_VIEWS_DIR   = find [STANDARD_ADDONS] -type d -name "list"   -path "*/views/*" 2>/dev/null | head -1
FORM_VIEWS_DIR   = find [STANDARD_ADDONS] -type d -name "form"   -path "*/views/*" 2>/dev/null | head -1
KANBAN_VIEWS_DIR = find [STANDARD_ADDONS] -type d -name "kanban" -path "*/views/*" 2>/dev/null | head -1
```

## JS / OWL DIRECTORIES

```
JS_CORE_DIR  = find [STANDARD_ADDONS] -type d -name "core"  -path "*/static/src/*" 2>/dev/null | head -1
JS_VIEWS_DIR = find [STANDARD_ADDONS] -type d -name "views" -path "*/static/src/*" 2>/dev/null | head -1
```

## MAIL ADDON

```
MAIL_MODELS = find [STANDARD_ADDONS] -type f -name "mail_thread.py" 2>/dev/null | head -1 | xargs dirname 2>/dev/null
  → If empty: find [STANDARD_ADDONS] -type d -name "models" | xargs -I{} sh -c 'ls {}/mail_*.py 2>/dev/null | head -1 && echo {}' 2>/dev/null | grep -v "\.py$" | head -1
```

## ALL INSTALLED STANDARD ADDON DIRS

```
ALL_ADDON_DIRS = find [STANDARD_ADDONS] -maxdepth 1 -mindepth 1 -type d 2>/dev/null
```
→ Discovers EVERY installed standard addon — used by SCAN 8, 11, 11b, and others.

## L10N DIRECTORIES

```
L10N_DIRS = find [STANDARD_ADDONS] -maxdepth 1 -mindepth 1 -type d -name "l10n_*" 2>/dev/null
```
→ Subset of ALL_ADDON_DIRS filtered to localization modules only.
   Used by scan-mail-groups.md SCAN 11b and SCAN 11b-3.
   If empty → write "Country / Localization: not detected", skip SCAN 11b and 11b-3.

## WEB MANIFEST AND LINTING

```
WEB_MANIFEST = find [STANDARD_ADDONS] -name "__manifest__.py" 2>/dev/null | xargs grep -l "'assets'" 2>/dev/null | head -1
LINT_CONFIG  = find [ODOO_ROOT] -maxdepth 1 \( -name "ruff.toml" -o -name "setup.cfg" -o -name ".flake8" \) 2>/dev/null | head -1
```

## PATTERN EXAMPLES (for SCAN 12-16)

Scoped to specific known-installed directories — never broad-scan all addons.
Every command below uses paths already discovered above. If a path is empty → write "not available", skip that SCAN.

```
CONTROLLER_EXAMPLE = grep -rl --include="*.py" "http\.Controller" [STANDARD_ADDONS]/web/controllers/ 2>/dev/null | head -3
WIZARD_EXAMPLE     = grep -rl --include="*.py" "TransientModel" [STANDARD_ADDONS]/base/wizard/ 2>/dev/null | head -3
  → fallback if empty: grep -rl --include="*.py" "TransientModel" [MAIL_MODELS]/ 2>/dev/null | grep -v "test_" | head -1
MANIFEST_EXAMPLE   = find [STANDARD_ADDONS]/base/ [STANDARD_ADDONS]/sale/ -name "__manifest__.py" 2>/dev/null | head -3
MENU_XML_EXAMPLE   = grep -rl --include="*.xml" "ir\.ui\.menu" [STANDARD_ADDONS]/base/ 2>/dev/null | head -3
ACTION_XML_EXAMPLE = grep -rl --include="*.xml" "ir\.actions\.act_window" [STANDARD_ADDONS]/base/ 2>/dev/null | head -3
CRON_XML_EXAMPLE   = grep -rl --include="*.xml" "ir\.cron" [STANDARD_ADDONS]/base/ 2>/dev/null | head -3
RULE_XML_EXAMPLE   = grep -rl --include="*.xml" "ir\.rule" [STANDARD_ADDONS]/base/ 2>/dev/null | head -3
AUTOMATION_EXAMPLE = find [STANDARD_ADDONS]/base_automation/ -name "*.xml" 2>/dev/null | head -3
OWL_COMPONENTS_DIR = find [JS_CORE_DIR] [JS_VIEWS_DIR] -maxdepth 2 -type d -name "components" 2>/dev/null | head -1
```

Rule: `base/` and `web/` are always installed — they are the minimum valid scope.
If `sale/` or `mail/` is not in ALL_ADDON_DIRS → skip that fallback, write "not available".

## PRINT DISCOVERY TABLE

```
"── PATH DISCOVERY COMPLETE ──────────────────────────────────────────"
For each variable: "  [VAR_NAME]: [path found]"  or  "  [VAR_NAME]: not found — scan skipped"
"── Proceeding with Phase 2 ──────────────────────────────────────────"
```

Then READ references/step-g-phase2.md immediately.
