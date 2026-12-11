# SCAN GROUP: MAIL / MIXINS / SECURITY GROUPS
# Load: during STEP G Phase 2 initial run, OR to re-scan mail layer / mixin classes / groups mid-session.
# Depends on Phase 1 variables: MAIL_MODELS, ALL_ADDON_DIRS, ENTERPRISE_PATH

──────────────────────── SCAN 7 — MAIL LAYER (uses MAIL_MODELS) ────────────────────────────────

7a. Mail thread context keys
    RUN: `grep -rn "context\.get(" $MAIL_MODELS 2>/dev/null`
    → Collect every string literal inside context.get() calls
    → Write to CLAUDE.md: "Mail context keys: [all string keys found] [$MAIL_MODELS]"
    → Empty: "Mail context keys: not available"

7b. Mail mixin classes
    RUN: `grep -rn "_name\s*=\s*" $MAIL_MODELS 2>/dev/null | grep "mixin\|thread"`
    → Collect every _name value and class name
    → Write to CLAUDE.md: "Mail mixins: [all _name values and class names] [$MAIL_MODELS]"

7c. Mail template fields
    FIND: `find $MAIL_MODELS -name "mail_template.py" 2>/dev/null | head -1`
    → Store result as MAIL_TEMPLATE_FILE
    If MAIL_TEMPLATE_FILE found:
      RUN: `grep -n "^\s\+[a-z_]\+ = fields\." "$MAIL_TEMPLATE_FILE" 2>/dev/null | head -40`
      → Collect every field name and its field type (Char, Many2one, Text, Html, Boolean…)
      → Write to CLAUDE.md: "Mail template fields: [field_name: FieldType, …] [$MAIL_TEMPLATE_FILE:L###]"
    → If not found: "Mail template fields: not available"

──────────────────────── SCAN 8 — ALL MIXIN CLASSES (uses ALL_ADDON_DIRS) ───────────────────────

Scan EVERY installed standard addon for AbstractModel mixin classes.
Do not list a fixed set of addon names — scan what ALL_ADDON_DIRS discovered.

8a. All AbstractModel classes across ALL installed addons
    RUN: `echo "$ALL_ADDON_DIRS" | xargs -I{} grep -rn "class.*AbstractModel\|_name.*\.mixin" {} 2>/dev/null`
    → Collect every class name, _name value, and source file
    → Write to CLAUDE.md: "Mixin classes: [all class names and _name values] [files:lines]"
    → If none: "Mixin classes: not available"

──────────────────────── SCAN 11 — SECURITY GROUPS (uses ALL_ADDON_DIRS) ────────────────────────

Extract all standard group external IDs from every installed addon's security files.
Discover security files dynamically — do not assume any path.

11a. All security XML files across ALL installed addons
     DISCOVER: `echo "$ALL_ADDON_DIRS" | xargs -I{} find {} -type d -name "security" 2>/dev/null | xargs -I{} find {} -name "*.xml" 2>/dev/null`
     → Collect every *.xml found in any security/ directory
     RUN: `[above file list] | xargs grep -n 'id="[^"]*group' 2>/dev/null`
     → Collect every XML id value containing "group"
     → Write to CLAUDE.md: "Standard groups: [all group XML IDs found] [files:lines]"
     → If none: "Standard groups: not available"

──────────────────────── SCAN 11b — L10N MODULE DETECTION (uses ALL_ADDON_DIRS) ─────────────────

Detect which localization addon is installed and write the matching country compliance block.
Do NOT guess or apply rules from memory — only write what the scan detects.

11b-1. Detect installed l10n modules
       RUN: `echo "$ALL_ADDON_DIRS" | xargs -I{} basename {} 2>/dev/null | grep "^l10n_" | sort`
       → Collect every l10n_* addon name found

11b-2. Map detected module to country block and write to CLAUDE.md:

  IF l10n_in found:
    Country / Localization: India
    - GST: CGST+SGST intra-state, IGST inter-state — use fiscal positions, never hardcode rates
    - TDS: withholding on vendor payments — use fiscal position
    - HSN codes required on every invoice line (l10n_in)
    - e-Invoice: extend `l10n_in_edi` (Enterprise) only — never build custom IRN logic
    - e-Way Bill: `l10n_in_ewaybill` (Enterprise) — triggered before delivery dispatch

  IF l10n_ae found:
    Country / Localization: UAE
    - VAT 5% standard; reverse charge applies on B2B services from abroad
    - Use tax groups: output VAT / input VAT
    - Most clients upload VAT return manually — API filing is rare

  IF l10n_sa found:
    Country / Localization: Saudi Arabia
    - VAT 15% standard; ZATCA Phase 2 e-invoicing required for large businesses
    - Use `l10n_sa_edi` for ZATCA integration (Enterprise) — never build custom ZATCA logic
    - Arabic name required on products for official documents

  IF any EU l10n found (l10n_de, l10n_fr, l10n_be, l10n_nl, l10n_it, l10n_es, l10n_pl, etc.):
    Country / Localization: EU ([detected module])
    - VAT registration validation required — use VIES check via fiscal position
    - Intrastat reporting for cross-border goods movement (l10n_[country]_intrastat if available)
    - Check CLAUDE.md for installed EU l10n module name — rules vary by member state

  IF no l10n_* found:
    → Omit "Country / Localization" section from CLAUDE.md entirely
    → Write: "Country / Localization: not detected"

11b-3. For every detected l10n module — scan its data files for actual names
       L10N_DIRS=$(echo "$ALL_ADDON_DIRS" | xargs -I{} sh -c 'basename "$1" | grep -q "^l10n_" && echo "$1"' _ {} 2>/dev/null)

       Tax group names:
       RUN: `echo "$L10N_DIRS" | xargs -I{} find {} -path "*/data/*" -name "*.xml" 2>/dev/null | xargs grep -h -A5 'model="account.tax.group"' 2>/dev/null | grep 'name='`
       → Collect every name= value → Write to CLAUDE.md under Country/Localization:
         "Tax groups: [all names found, e.g. GST 18%, CGST 9%, Input VAT]"
       → None found: "Tax groups: not in data files — check manually"

       Fiscal positions:
       RUN: `echo "$L10N_DIRS" | xargs -I{} find {} -path "*/data/*" -name "*.xml" 2>/dev/null | xargs grep -h -A5 'model="account.fiscal.position.template"' 2>/dev/null | grep 'name='`
       → Collect every name= value → Write: "Fiscal positions: [all names found]"
       → None: "Fiscal positions: not in data files"

       EDI / compliance module:
       RUN: `echo "$L10N_DIRS" | xargs -I{} find {} -name "__manifest__.py" 2>/dev/null | xargs grep -h "l10n.*edi\|_edi\b\|zatca\|irn\|e_invoice\|ewaybill" 2>/dev/null | grep -o "'[^']*'" | sort -u`
       → Found: "EDI module: [module name(s) found in manifest depends]"
       → None: "EDI module: not available"

─── CLAUDE.md OUTPUT — MAIL / MIXINS / SECURITY / LOCALIZATION sections ────────────────────────

─── MAIL ────────────────────────────────────────────────────────────────────────
Mail context keys:    [all string keys from context.get() in mail/models/]    [files:lines]
Mail mixins:          [all AbstractModel classes with _name from mail/models/] [files:lines]
Mail template fields: [field_name: FieldType list from mail_template.py]       [file:L###]

─── MIXINS ──────────────────────────────────────────────────────────────────────
Mixin classes:     [all AbstractModel classes found across installed addons]   [files:lines]

─── SECURITY GROUPS ─────────────────────────────────────────────────────────────
Standard groups:   [all group XML IDs found across installed addon security files] [files:lines]

─── COUNTRY / LOCALIZATION ──────────────────────────────────────────────────────
Country / Localization: [matched block from SCAN 11b, or "not detected"]
Tax groups:             [names from l10n data files, or "not in data files"]
Fiscal positions:       [names from l10n data files, or "not in data files"]
EDI module:             [module name(s), or "not available"]
