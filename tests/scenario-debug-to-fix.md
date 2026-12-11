# Scenario: DEBUG → FIX transition

## Input (developer message)
"Getting this traceback when confirming a sale order:
  File '/opt/odoo/custom/my_sale/models/sale_order.py', line 47, in action_confirm
    self.env['account.move'].sudo().create(vals)
  KeyError: 'partner_id'"

## Expected Claude behavior

### DEBUG phase
- STEP 1: Detects DEBUG (traceback present, wrong behavior)
- STEP 2: Reads custom/my_sale/models/sale_order.py:47
  - Reads action_confirm method body — finds where vals is built
  - Reads account.move.create() required fields from STANDARD_ADDONS
  - Reads parent sale.order.action_confirm() from STANDARD_ADDONS (super() chain)
  - Reads every @api.depends and compute method that feeds into vals
- Root cause: "In sale_order.py:L47, vals dict is built before super().action_confirm()
  runs, so partner_id from the confirmed state is not yet set"
- Delivers ROOT CAUSE in exact format: File / Method / Cause / Callers
- Does NOT write fix code yet

### DEBUG → FIX transition (critical gate)
Before writing any fix:
- Greps all callers of action_confirm across CUSTOM_PATH
- Re-classifies as FEATURE
- Phase B — mandatory: ARCHITECT + BACKEND + QA
  - ARCHITECT: should vals be built after super() or should we use a separate method?
  - BACKEND: is sudo() appropriate here? could this bypass multi-company isolation?
  - QA: what happens if account.move creation fails mid-confirmation?

### STEP 5 output
- Exactly the method being changed + line
- Fix moves vals dict construction after super() call
- Or extracts to _prepare_account_move_vals() helper method (ARCHITECT decision)
- Test added: test_confirm_creates_account_move_with_partner()

## Failure indicators
- Claude writes fix code during DEBUG phase before identifying root cause
- Root cause is vague: "the issue is in action_confirm" (not file:line + condition)
- Skips the grep-all-callers step
- Skips Phase B and writes fix directly
- Fix patches the one caller but leaves shared function broken
- Uses sudo() without AUDITOR reviewing it
