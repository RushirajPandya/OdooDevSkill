# SCAN GROUP: ORM / FIELDS / API
# Load: during STEP G Phase 2 initial run, OR to re-scan just the ORM layer mid-session.
# Depends on Phase 1 variables: MODELS_FILE, FIELDS_FILE, API_FILE

──────────────────────── SCAN 1 — ORM LAYER (uses MODELS_FILE) ─────────────────────────────────

Extract ALL public methods and class-level attributes from BaseModel.
Do not check for specific method names — read what is actually there.

1a. All public instance methods
    RUN: `grep -n "^    def [a-z]" $MODELS_FILE`
    → Write to CLAUDE.md: "ORM methods: [all method names, comma-separated] [$MODELS_FILE]"
    → Empty: "ORM methods: not available"

1b. All class-level _xxx attributes on BaseModel
    RUN: `grep -n "^    _[a-z_]\+\s*=" $MODELS_FILE`
    → Write to CLAUDE.md: "ORM model attrs: [all _xxx names, comma-separated] [$MODELS_FILE]"

1c. Context keys checked inside ORM layer
    RUN: `grep -n "context\.get(" $MODELS_FILE`
    → Collect every string literal passed to context.get()
    → Write to CLAUDE.md: "ORM context keys: [all string keys found] [$MODELS_FILE]"

1d. _description enforcement check
    RUN: `grep -n "_description\|UserWarning" $MODELS_FILE | grep -i "warn\|description"`
    → Write to CLAUDE.md: "_description: [what was found] [$MODELS_FILE:L###]"
    → Empty: "_description: not enforced at runtime"

──────────────────────── SCAN 2 — FIELDS LAYER (uses FIELDS_FILE) ──────────────────────────────

2a. All field type classes
    RUN: `grep -n "^class " $FIELDS_FILE`
    → Collect every class name
    → Write to CLAUDE.md: "Field types: [all class names, comma-separated] [$FIELDS_FILE]"
    → Empty: try `find [ODOO_PKG] -type d -name "fields" | xargs grep -rn "^class " 2>/dev/null`

2b. Base Field class __init__ parameters (= all available field attributes)
    RUN: `grep -n "class Field\b\|class _Field\b\|class Field(" $FIELDS_FILE | head -1`
    → Found: read __init__ of that class → collect all parameter names
    → Write to CLAUDE.md: "Field attrs: [all parameter names from __init__] [$FIELDS_FILE:L###]"

──────────────────────── SCAN 3 — API DECORATORS (uses API_FILE) ───────────────────────────────

3a. All public definitions (become @api.xxx decorators)
    RUN: `grep -n "^def \|^class " $API_FILE`
    → Collect every function and class name
    → Write to CLAUDE.md: "API decorators: [all names, comma-separated] [$API_FILE]"

─── CLAUDE.md OUTPUT — ORM section ─────────────────────────────────────────────────────────────

Write these lines to the ORM / FIELDS / API sections of CLAUDE.md Active Coding Patterns:

─── ORM ─────────────────────────────────────────────────────────────────────────
ORM methods:       [all public method names from BaseModel] [models.py]
ORM model attrs:   [all _xxx class attrs from BaseModel]    [models.py]
ORM context keys:  [all string keys from context.get() calls in models.py]
_description:      [enforcement status] [models.py:L###]

─── FIELDS ──────────────────────────────────────────────────────────────────────
Field types:       [all class names from fields.py]              [fields.py]
Field attrs:       [all __init__ params of base Field class]     [fields.py:L###]

─── API ─────────────────────────────────────────────────────────────────────────
API decorators:    [all public functions/classes from api.py]    [api.py]
