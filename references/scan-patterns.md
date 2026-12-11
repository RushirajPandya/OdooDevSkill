# SCAN GROUP: CODE PATTERNS (Controllers / Wizards / Manifest / XML Records / OWL Components)
# Load: during STEP G Phase 2 initial run, OR to re-scan any of these patterns mid-session.
# Depends on Phase 1 variables: CONTROLLER_EXAMPLE, WIZARD_EXAMPLE, MANIFEST_EXAMPLE,
#   MENU_XML_EXAMPLE, ACTION_XML_EXAMPLE, CRON_XML_EXAMPLE, RULE_XML_EXAMPLE,
#   AUTOMATION_EXAMPLE, OWL_COMPONENTS_DIR

──────────────────────── SCAN 12 — CONTROLLER PATTERNS (uses CONTROLLER_EXAMPLE) ───────────────

Read actual installed http.Controller examples — do not write controller code from memory.

12a. HTTP route patterns in use
     RUN: for each file in CONTROLLER_EXAMPLE:
       `grep -n "@http\.route\|class.*Controller" [file] | head -20`
     → Collect the actual @http.route decorator arguments (route, auth, type, csrf)
     → Write to CLAUDE.md:
         "Controller base:   [class ... (http.Controller)] [file:line]"
         "Route pattern:     [actual @http.route(...) as found] [file:line]"
         "Auth options:      [all auth= values found: 'user','public','none'] [file:line]"
         "Route type:        [all type= values found: 'json','http'] [file:line]"
     → If CONTROLLER_EXAMPLE empty: "Controller pattern: not available"

──────────────────────── SCAN 13 — WIZARD PATTERNS (uses WIZARD_EXAMPLE) ───────────────────────

Read actual installed TransientModel examples — do not write wizard code from memory.

13a. TransientModel class structure
     RUN: for each file in WIZARD_EXAMPLE:
       `grep -n "TransientModel\|def action_\|return {" [file] | head -20`
     → Collect: class definition line, _name, _description, any action_xxx return pattern
     → Write to CLAUDE.md:
         "Wizard class:      [class MyWiz(models.TransientModel): _name='...'] [file:line]"
         "Wizard action:     [actual return dict pattern for opening wizard] [file:line]"
     → If WIZARD_EXAMPLE empty: "Wizard pattern: not available"

──────────────────────── SCAN 14 — MANIFEST STRUCTURE (uses MANIFEST_EXAMPLE) ──────────────────

Read actual installed __manifest__.py files — do not write manifest structure from memory.

14a. Manifest key structure
     RUN: for first file in MANIFEST_EXAMPLE:
       `cat [file]`
     → Read all top-level keys present in that manifest
     → Write to CLAUDE.md:
         "Manifest keys:         [all keys found: name, version, depends, data, assets, ...] [file:line]"
         "Manifest version fmt:  [actual version string found e.g. '17.0.1.0.0'] [file:line]"
         "Manifest license:      [actual license value found e.g. 'LGPL-3' / 'OPL-1'] [file:line]"
     → If MANIFEST_EXAMPLE empty: "Manifest keys: not available"

──────────────────────── SCAN 15 — XML RECORD PATTERNS (uses XML example vars) ─────────────────

Read actual installed XML records — do not write XML record structure from memory.
Every pattern written here IS the correct structure for this Odoo version.

15a. ir.ui.menu record structure
     RUN: `grep -A5 "model.*ir\.ui\.menu\|<menuitem" [MENU_XML_EXAMPLE files] 2>/dev/null | head -30`
     → Extract one complete menu record or menuitem element
     → Write to CLAUDE.md: "XML menu:       [actual record or menuitem element] [file:line]"
     → If empty: "XML menu: not available"

15b. ir.actions.act_window record structure
     RUN: `grep -A8 "model.*ir\.actions\.act_window" [ACTION_XML_EXAMPLE files] 2>/dev/null | head -40`
     → Extract one complete act_window record
     → Write to CLAUDE.md: "XML act_window: [actual record structure] [file:line]"
     → If empty: "XML act_window: not available"

15c. ir.cron record structure
     RUN: `grep -A10 "model.*ir\.cron" [CRON_XML_EXAMPLE files] 2>/dev/null | head -40`
     → Extract one complete cron record
     → Write to CLAUDE.md: "XML cron:       [actual record structure] [file:line]"
     → If empty: "XML cron: not available"

15d. ir.rule record structure
     RUN: `grep -A8 "model.*ir\.rule" [RULE_XML_EXAMPLE files] 2>/dev/null | head -40`
     → Extract one complete rule record showing domain_force pattern
     → Write to CLAUDE.md: "XML rule:       [actual record structure] [file:line]"
     → If empty: "XML rule: not available"

15e. base.automation record structure
     RUN: `grep -A10 "model.*base\.automation\|base_automation" [AUTOMATION_EXAMPLE files] 2>/dev/null | head -40`
     → Extract one complete automation record
     → Write to CLAUDE.md: "XML automation: [actual record structure] [file:line]"
     → If empty: "XML automation: not available"

──────────────────────── SCAN 16 — OWL COMPONENT PATTERNS (uses OWL_COMPONENTS_DIR) ───────────

Read actual installed OWL component examples — do not write OWL code from memory.

16a. OWL component class structure
     RUN: `find $OWL_COMPONENTS_DIR -name "*.js" 2>/dev/null | head -5 | xargs grep -l "class.*Component" 2>/dev/null | head -3`
     → For first match: `grep -n "class.*Component\|onWillStart\|onMounted\|useState\|useRef\|useService\|setup()" [file] | head -20`
     → Collect: class definition, setup() structure, lifecycle hooks, service usage
     → Write to CLAUDE.md:
         "OWL component:  [class MyComp extends Component { setup() {...} }] [file:line]"
         "OWL lifecycle:  [all lifecycle hooks found: onWillStart, onMounted, etc.] [file:line]"
         "OWL services:   [useService('orm'), useService('action'), etc. — all found] [file:line]"
     → If OWL_COMPONENTS_DIR empty: "OWL component: not available"

16b. OWL component template pattern
     RUN: `find $OWL_COMPONENTS_DIR/../ -name "*.xml" 2>/dev/null | xargs grep -l "t-name.*Component\|owl" 2>/dev/null | head -3`
     → Extract one complete OWL template XML
     → Write to CLAUDE.md: "OWL template:   [actual t-name= template structure] [file:line]"
     → If none: "OWL template: not available"

16c. Widget/field registration pattern
     RUN: `grep -rn "registry\.category.*add\|fieldRegistry\|viewRegistry" $OWL_COMPONENTS_DIR/../ 2>/dev/null | head -10`
     → Collect registration pattern
     → Write to CLAUDE.md: "OWL registry:   [actual registry.category(...).add(...) pattern] [file:line]"
     → If none: "OWL registry: not available"

─── CLAUDE.md OUTPUT — PATTERNS sections ────────────────────────────────────────────────────────

─── CONTROLLER PATTERNS (from installed source) ─────────────────────────────────
Controller base:   [class ... (http.Controller)] [file:line]
Route pattern:     [actual @http.route(...) as found in source] [file:line]
Auth options:      [all auth= values found in source: 'user','public','none'] [file:line]
Route type:        [all type= values found: 'json','http'] [file:line]

─── WIZARD PATTERNS (from installed source) ─────────────────────────────────────
Wizard class:      [class MyWiz(models.TransientModel): _name='...'] [file:line]
Wizard action:     [actual return dict pattern for opening wizard] [file:line]

─── MANIFEST STRUCTURE (from installed source) ──────────────────────────────────
Manifest keys:         [all keys found: name, version, depends, data, assets, ...] [file:line]
Manifest version fmt:  [actual version string found e.g. '17.0.1.0.0'] [file:line]
Manifest license:      [actual license value found] [file:line]

─── XML RECORD PATTERNS (from installed source) ─────────────────────────────────
XML menu:          [actual ir.ui.menu record or menuitem element] [file:line]
XML act_window:    [actual ir.actions.act_window record structure] [file:line]
XML cron:          [actual ir.cron record structure] [file:line]
XML rule:          [actual ir.rule record with domain_force] [file:line]
XML automation:    [actual base.automation record / not available] [file:line]

─── OWL / FRONTEND PATTERNS (from installed source) ─────────────────────────────
OWL component:     [actual Component class structure found in source] [file:line]
OWL lifecycle:     [all lifecycle hooks found: onWillStart, onMounted, etc.] [file:line]
OWL services:      [useService('orm'), useService('action'), etc. — all found] [file:line]
OWL template:      [actual t-name= template structure] [file:line]
OWL registry:      [actual registry.category(...).add(...) pattern] [file:line]
