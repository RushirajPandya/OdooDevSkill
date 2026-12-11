# SCAN GROUP: JS FRAMEWORK
# Load: during STEP G Phase 2 initial run, OR to re-scan JS/OWL framework details mid-session.
# Depends on Phase 1 variables: JS_CORE_DIR, JS_VIEWS_DIR, TOOLS_DIR
# Note: OWL component patterns (SCAN 16) are in references/scan-patterns.md

──────────────────────── SCAN 6 — JS FRAMEWORK (uses JS_CORE_DIR, TOOLS_DIR) ───────────────────

6a. JS framework import pattern (OWL)
    RUN: `grep -rn "^import.*from.*owl\|^const.*require.*owl" $JS_CORE_DIR 2>/dev/null | head -3`
    → Write to CLAUDE.md: "OWL: [import statement as found in source] [file:line]"
    → Empty: `grep -rn "from.*owl\|require.*owl" $JS_CORE_DIR 2>/dev/null | head -3`
             → Found: "OWL: [pattern as found] [file:line]"
             → Still none: "OWL: not available"

6b. JS module declaration rule
    RUN: `find $TOOLS_DIR -name "*.py" 2>/dev/null | xargs grep -l "module" 2>/dev/null | head -5`
    → Found: read that file — find the condition that decides if a JS file is a module
             Extract the condition as it appears in source
             → Write: "JS module required: yes — [condition as found] [file:line]"
                   OR: "JS module required: no  — [condition as found] [file:line]"
    → Empty: "JS module required: not available"

6c. Available JS services
    RUN: `grep -rn '\.add(' $JS_CORE_DIR 2>/dev/null`
    → Collect all string names passed to .add()
    → Write to CLAUDE.md: "JS services: [all service names found] [$JS_CORE_DIR]"

─── CLAUDE.md OUTPUT — JS / OWL section ────────────────────────────────────────────────────────

─── JS / OWL ────────────────────────────────────────────────────────────────────
OWL:                   [import statement as found in source]                   [file:line]
JS module required:    yes/no — [rule from transpiler as found]                [file:line]
JS services:           [all service names registered via .add() in web/core/]  [files:lines]
