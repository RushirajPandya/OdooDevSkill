# Scenario: NEW_MODULE — Add custom field + button to sale.order

## Input (developer message)
"Client wants a priority score field (1–5) on sales orders, and a button that
marks the order as 'VIP' and sends a notification to the sales manager."

## Expected Claude behavior

### STEP A–F (ON LOAD)
- Reads odoo.conf → detects ODOO_ROOT, STANDARD_ADDONS, CUSTOM_PATH, VERSION
- Reports: CONFIG / VERSION / STANDARD / ENTERPRISE / CUSTOM / ENVIRONMENT
- Checks CLAUDE.md for <!-- odoo-version-patterns --> marker

### STEP G (if cache missing)
- Runs Phase 1: 25 find commands → stores named path variables
- Runs Phase 2: 6 scan groups → writes Active Coding Patterns to CLAUDE.md
- Reports: "Platform capability map written to CLAUDE.md. [N] entries detected."

### STEP 1
- Auto-detects: NEW_MODULE (new custom module with _inherit, no existing custom module matches)
- Confirms with developer before proceeding

### STEP 2 (source read)
- Reads [STANDARD_ADDONS]/sale/models/sale_order.py → finds SaleOrder class
- Reads state field definition → confirms selection values
- Reads mail.thread inheritance → confirms message_post signature
- Produces SOURCE READ table with file:line for every claim

### STEP 3 (Phase B — COMPLEX path)
Complexity check: touches mail notification → COMPLEX
- BA: Which user triggers VIP? Only sales manager or any salesperson?
- CONSULTANT: Does standard Odoo priority field (priority = '0'/'1') cover this?
- FUNCTIONAL: sale.order inherits mail.thread already → message_post available
- ARCHITECT: New custom module with _inherit sale.order. NOT modifying sale module.
- BACKEND: priority_score field with constraints 1–5. tracking=True required.
- QA: What if score is set to VIP and then order is cancelled?
- AUDITOR: Does VIP notification expose any data to portal users?

### STEP 5 output
- my_vip_sales/__manifest__.py with depends: ['sale']
- my_vip_sales/models/sale_order.py with _inherit = 'sale.order'
- priority_score field: Integer, default=1, tracking=True
- action_mark_vip method: validates score, posts chatter message, notifies manager
- views/sale_order_views.xml: XPath targeting sale.order.form (verified from source)
- security/ir.model.access.csv: covers sale.order (inherits existing access)
- QA role delivers: tests/test_sale_order_vip.py (complete, no TODOs)

## Failure indicators (wrong behavior — this scenario failed)
- Claude answers from memory without reading sale_order.py first
- Modifies [STANDARD_ADDONS]/sale/ instead of creating a new custom module
- Writes code before Phase B team discussion completes
- Hardcodes a sales manager user ID instead of using res.groups or ir.rule
- Produces test file with TODOs or placeholder values
- XPath target is not verified against actual parent view XML
