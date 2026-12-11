# SCAN GROUP: TOOLS / ASSETS / TRANSLATIONS
# Load: during STEP G Phase 2 initial run, OR to re-scan tools / asset bundles / translations mid-session.
# Depends on Phase 1 variables: TOOLS_DIR, WEB_MANIFEST, LINT_CONFIG, REPORT_FILE,
#                                TRANSLATE_FILE, ALL_ADDON_DIRS

──────────────────────── SCAN 9 — TOOLS AND ASSETS (uses TOOLS_DIR, WEB_MANIFEST, LINT_CONFIG, REPORT_FILE) ──

9a. SQL helper class
    RUN: `grep -rn "^class SQL" $TOOLS_DIR 2>/dev/null`
    → Write to CLAUDE.md: "SQL class: [class name and signature] [file:line]"
    → Empty: "SQL class: not available"

9b. Linting tool
    → If LINT_CONFIG found:
        Contains "ruff":    "Linting: ruff  [$LINT_CONFIG]"
        Contains "flake8":  "Linting: flake8 [$LINT_CONFIG]"
    → If LINT_CONFIG empty: "Linting: not configured"

9c. Report types
    RUN: `grep -n "report_type\|xlsx" $REPORT_FILE 2>/dev/null | grep -i "selection\|Fields\.Selection" | head -5`
    → Read the selection definition at that line — collect all string values
    → Write to CLAUDE.md: "Report types: [all selection values] [$REPORT_FILE:L###]"
    → Empty: "Report types: not available"

9d. Asset declaration approach
    RUN: `grep -n "'assets'" $WEB_MANIFEST 2>/dev/null | head -3`
    → Found: "Assets: manifest dict [$WEB_MANIFEST:L###]"
    → Empty: `echo "$ALL_ADDON_DIRS" | xargs -I{} grep -rn "^class IrAsset\b" {} 2>/dev/null | head -3`
             → Found: "Assets: ir.asset records [file:line]"
             → Still none: "Assets: not available"

9e. Asset bundle names
    RUN: `grep -n "\." $WEB_MANIFEST 2>/dev/null | grep "assets\|bundle"`
    → Collect all bundle key names
    → Write to CLAUDE.md: "Asset bundles: [all bundle names found] [$WEB_MANIFEST]"

──────────────────────── SCAN 10 — TRANSLATION SYSTEM (uses TRANSLATE_FILE, ALL_ADDON_DIRS) ────

10a. Translation model
     RUN: `echo "$ALL_ADDON_DIRS" | xargs -I{} grep -rn "class IrTranslation\|_name.*ir\.translation" {} 2>/dev/null | head -5`
     → Found: "Translations: ir.translation model active [file:line]"
     → Empty: `echo "$ALL_ADDON_DIRS" | xargs -I{} grep -rn "class.*Translation\b" {} 2>/dev/null | head -5`
              → Found: "Translations: [class name as found] [file:line]"
              → Still none: "Translations: not found — using .po file approach"

10b. Translation functions
     RUN: `grep -n "^def _\b\|^def _lt\|^def _t\b" $TRANSLATE_FILE 2>/dev/null | head -10`
     → Collect all public translation function names
     → Write to CLAUDE.md: "Translation functions: [all function names found] [$TRANSLATE_FILE]"
     → Empty: "Translation functions: not available"

──────────────────────── SCAN 9f — TEST BASE CLASSES (derives from MODELS_FILE) ──────────────────

Detect available test base classes and helpers for this installation.
Do NOT hardcode class names — scan from installed source.

Derive path:
  ODOO_SRC=$(dirname "$(dirname "$MODELS_FILE")")
  TEST_COMMON="$ODOO_SRC/tests/common.py"
  TEST_INIT="$ODOO_SRC/tests/__init__.py"

9f-1. Test base classes
      RUN: `grep -n "^class [A-Za-z]" "$TEST_COMMON" 2>/dev/null | head -20`
      → Collect every class name
      → Write to CLAUDE.md: "Test classes: [all class names] [$TEST_COMMON:L###]"
      → If file not found: "Test classes: not available"

9f-2. Tagged decorator availability
      RUN: `grep -n "^def tagged\b\|^tagged\s*=" "$TEST_INIT" "$TEST_COMMON" 2>/dev/null | head -5`
      → Found: "Test tags: tagged() available [file:line]"
      → Not found: "Test tags: not available"

9f-3. Form helper availability
      RUN: `grep -n "^class Form\b" "$TEST_COMMON" 2>/dev/null | head -3`
      → Found: "Test Form helper: available [$TEST_COMMON:L###]"
      → Not found: "Test Form helper: not available"

─── CLAUDE.md OUTPUT — TOOLS / TRANSLATIONS / TESTING sections ─────────────────────────────────

─── TOOLS ───────────────────────────────────────────────────────────────────────
SQL class:         [class name and signature / not available]  [file:line]
Linting:           [tool and config file / not configured]
Report types:      [all report_type selection values]          [ir_actions_report.py:L###]
Assets:            [approach detected]                         [file:line]
Asset bundles:     [all bundle names from web/__manifest__.py] [web/__manifest__.py]
_description:      [enforcement status from models.py]         [models.py:L###]

─── TRANSLATIONS ────────────────────────────────────────────────────────────────
Translations:          [ir.translation active / not found — .po approach]     [file:line]
Translation functions: [all function names found in tools/translate.py]        [translate.py]

─── TESTING ─────────────────────────────────────────────────────────────────────
Test classes:      [all class names from tests/common.py]      [tests/common.py:L###]
Test tags:         [tagged() available / not available]         [file:line]
Test Form helper:  [available / not available]                  [tests/common.py:L###]
