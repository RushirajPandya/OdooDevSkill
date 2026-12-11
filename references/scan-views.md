# SCAN GROUP: VIEWS
# Load: during STEP G Phase 2 initial run, OR to re-scan view types / attributes mid-session.
# Depends on Phase 1 variables: VIEW_TYPES_FILE, ALL_ADDON_DIRS, LIST_VIEWS_DIR,
#                                FORM_VIEWS_DIR, KANBAN_VIEWS_DIR, ENTERPRISE_PATH

──────────────────────── SCAN 4 — VIEW TYPES (uses VIEW_TYPES_FILE) ────────────────────────────

4a. Base view type selection values
    RUN: `grep -n "type\|Selection" $VIEW_TYPES_FILE | grep -i "selection\|Fields\.Selection" | head -5`
    → Found line: read the selection definition — collect every string value inside it
    → Write to CLAUDE.md: "View types (base): [all selection values] [$VIEW_TYPES_FILE:L###]"

4b. Additional view types from installed modules (selection_add across ALL_ADDON_DIRS)
    RUN: `echo "$ALL_ADDON_DIRS" | xargs -I{} grep -rn "selection_add" {} 2>/dev/null | grep "type"`
    AND (if ENTERPRISE_PATH found): `grep -rn "selection_add" [ENTERPRISE_PATH]/ 2>/dev/null | grep "type"`
    → For each match: read that line to extract the added type name and source module
    → Write to CLAUDE.md: "View types (extra): [type names and source modules] [files:lines]"
    → If none: "View types (extra): none detected"

4c. List view tag name
    From 4a results: does "list" or "tree" appear as a selection value?
    → Write: "List view tag: <list>" or "List view tag: <tree>"

──────────────────────── SCAN 5 — VIEW ATTRIBUTE SYNTAX (uses renderer dir vars) ───────────────

5a. All XML attributes each installed view renderer reads from nodes
    RUN (list):   `grep -rn "getAttribute\|hasAttribute" $LIST_VIEWS_DIR   2>/dev/null`
    RUN (form):   `grep -rn "getAttribute\|hasAttribute" $FORM_VIEWS_DIR   2>/dev/null`
    RUN (kanban): `grep -rn "getAttribute\|hasAttribute" $KANBAN_VIEWS_DIR 2>/dev/null`
    → For each renderer: collect every string argument → these are ALL recognized attributes
    → Write to CLAUDE.md:
        "View attrs (list):   [all attribute names found] [$LIST_VIEWS_DIR]"
        "View attrs (form):   [all attribute names found] [$FORM_VIEWS_DIR]"
        "View attrs (kanban): [all attribute names found] [$KANBAN_VIEWS_DIR]"
    → From list results write derived entries:
        "View attr syntax: [conditional attr name found] [file:line]"
        "Column optional: [available/not available] [file:line]"
    → If a variable was empty: "View attrs ([type]): renderer not found in this install"

5b. Row decoration class names
    RUN: `grep -rn "decoration-" $LIST_VIEWS_DIR 2>/dev/null`
    → Collect every unique "decoration-XXX" string
    → Write to CLAUDE.md: "Row decorations: [all names found] [file:line]"
    → If none: "Row decorations: not available"

─── CLAUDE.md OUTPUT — VIEWS section ───────────────────────────────────────────────────────────

─── VIEWS ───────────────────────────────────────────────────────────────────────
View types (base):   [all selection values from ir_ui_view.py type= field] [ir_ui_view.py:L###]
View types (extra):  [any added via selection_add across installed modules] [files:lines]
List view tag:       [<list> or <tree> per selection values above]
View attrs (list):   [all attribute names found in list renderer]           [files:lines]
View attrs (form):   [all attribute names found in form renderer]           [files:lines]
View attrs (kanban): [all attribute names found in kanban renderer]         [files:lines]
View attr syntax:    [direct / attrs=] [file:line]
Row decorations:     [all decoration-XXX names found in list view renderer] [file:line]
Column optional:     [available / not available] [file:line]
