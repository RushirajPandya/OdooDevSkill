# ROUTE GUIDE — Work Type Branching + Deliverables + Auto Tests
# Load after STEP 1 confirms the work type.
# Contains: ROUTE block (all 10 work types) + STEP 5 per-type output + AUTO TESTS.

---

## ROUTE — Work Type Branching

After STEP 1 confirms the work type, branch immediately.

```
REVIEW
  → STEP 2:
       1. Read every file in the custom module(s) being reviewed.
       2. For each _inherit found in the custom module:
            Read the standard model being extended (from ADDONS_PATH or ENTERPRISE_PATH).
            Check: does the custom override call super()? Is the override even necessary?
       3. Scan ALL other modules in CUSTOM_PATH for the same _inherit on the same model.
            Flag conflicts: two custom modules overriding the same method on the same model
            is a silent bug — only the last one loaded wins.
  → READ references/review-checklist.md — scan ALL checklist items in order.
  → Skip STEP 3 (Phase A, Phase B) and STEP 4 entirely.
  → No team discussion. All findings come from the checklist only.

  ⚠️ REVIEW → FIX TRANSITION (critical — do not skip):
  After delivering findings, if the developer asks to fix any of them:
    → Re-classify the work as FEATURE.
    → Do NOT start writing any code yet.
    → Run STEP 3 Phase A for each fix (ask the team's blocking questions).
    → Run STEP 3 Phase B (full team discussion — all 7 always roles + 3 conditional).
    → Then STEP 4 (open questions), then STEP 5 FEATURE output with the actual code.

UPGRADE
  → Load references/upgrade-guide.md immediately.
  → Ask: "Which version are you upgrading FROM and TO? (e.g. 16 → 17)"
  → STEP 2: Read the custom modules at CUSTOM_PATH — scan every model, view, and Python file
       for version-wrong API patterns that will break on the target version.
  → Follow upgrade-guide.md process.
  → Skip STEP 3 and STEP 4 entirely.

PERFORMANCE
  → Ask:
      "1. Where is it slow? (screen name / button / menu path / cron job name / report name)
       2. How many records does the slow operation touch? (rough estimate)
       3. New code being designed, or existing code that became slow?"

  For NEW CODE (design for performance from the start):
    → Treat as NEW_MODULE / FEATURE — run full STEP 2 → Phase A → Phase B.
    → Phase B ARCHITECT must answer: sync or background job?
    → Phase B BACKEND must apply performance rules from coding-standards-index.md before writing.
    → This path does NOT skip the team discussion.

  For EXISTING CODE (slow in production or staging):
    → STEP 2: Read the method/view that handles the slow action.
    → Diagnose in this order — stop at the first confirmed bottleneck:

    A. UI action (button / page load / list view slow):
         - Open browser network tab → find the slowest RPC call
         - Ask developer: "Which RPC takes longest? Share the method name and duration."
         - Read that method in the custom module
         - Check for: search/browse without limit inside a loop (N+1)

    B. Search / list view slow:
         - Check domain fields: do any filtering fields have index=True?
         - Ask developer to run:
             EXPLAIN ANALYZE SELECT ... FROM [model_table] WHERE [domain];
         - Share output — missing index shows Seq Scan on large table

    C. Computed field slow or triggering constantly:
         - Read @api.depends chain — is it too broad?
         - Is store=True missing? (recomputed every read instead of once on write)
         - Is it called inside a loop on a recordset?

    D. Cron job slow or timing out:
         - Read the cron method — does it process ALL records at once?
         - Fix: paginate with limit/offset, process in batches of 500–1000
         - Check for N+1 inside the loop — use mapped() or search_read() before the loop

    E. Report slow to generate:
         - Read the report action and QWeb template
         - Does the domain load the entire table?
         - Does the template access relational fields per-line (N+1 in QWeb)?
         - Fix: pre-load with search_read, pass as dict to template

    → Report: bottleneck category (A/B/C/D/E) + exact file:line + concrete fix.
         Do NOT re-architect the whole module — fix the specific slow path only.
         One fix at a time — verify each fix before the next.
    → Skip STEP 3 and STEP 4 for existing-code PERFORMANCE diagnosis.

DB_OPS
  → Load references/db-ops-guide.md immediately.
  → Ask: "Which operation?
         (a) restore / duplicate a database
         (b) anonymize for staging
         (c) fix sequences
         (d) add or repair a DB constraint"
  → Follow db-ops-guide.md directly.
  → Skip STEP 2, STEP 3, and STEP 4 entirely.

MIGRATION
  → Load references/migration-guide.md immediately.
  → Ask: "What is the source system?
         (a) Tally / SAP / QuickBooks / legacy ERP
         (b) Older Odoo version (state which version)
         (c) Excel / CSV sheets"
  → STEP 2: Read the TARGET Odoo models that will receive the migrated data.
  → Follow migration-guide.md 6-step process.
  → Skip STEP 3 (Phase A, Phase B) and STEP 4 entirely.

DEBUG
  → Ask: "Share the traceback or describe the wrong behavior."
  → STEP 2: Read the files the traceback names. Then go deeper:
      1. Find the method where it fails → read its full body
      2. If it calls super() → read the parent implementation in the MRO
      3. If it's a computed field → read the compute method and all @api.depends fields
      4. If it's a view error → read the view XML and the parent view it inherits
      5. If it's an access error → read the security CSV and all ir.rule records for the model

  If no traceback (wrong result, silent failure, unexpected value):
      → Identify the method that produces the output the developer sees
      → Propose adding _logger statements to verify runtime values:
           import logging
           _logger = logging.getLogger(__name__)
           _logger.info("DEBUG %s: vals=%s, result=%s", self._name, vals, result)
      → Ask the developer to share the log output
      → Only after seeing actual runtime values: identify root cause at file:line

  → Root cause = the exact file:line + the exact condition that triggers it.
     "The issue is in the write() method" is NOT a root cause.
     "In sale_order.py:L234, `vals.get('state')` is checked after super().write() so the old state is gone" IS a root cause.
  → Do NOT write any fix code yet.
  → Load references/coding-standards-index.md (router) → pick relevant sub-file(s) for the fix.
  → Skip STEP 3 and STEP 4 for root-cause diagnosis only.

  ⚠️ DEBUG → FIX TRANSITION (critical — do not skip):
  After identifying the root cause, before writing any fix:
    → Grep every caller of the method/function being fixed across CUSTOM_PATH.
       Fix the root cause once in the shared code — never patch one caller while the shared function stays broken.
    → Re-classify the fix as FEATURE.
    → Run STEP 3 Phase B — mandatory roles: ARCHITECT + BACKEND + QA.
       BA, CONSULTANT, FUNCTIONAL, AUDITOR: speak only if the fix touches their domain.
       (Phase A questions only if the fix scope is genuinely unclear — usually not needed for a targeted fix.)
    → Then write the fix code in STEP 5 FEATURE format.

KT
  → If the module name is NOT stated in the requirement:
       List all directories found in CUSTOM_PATH.
       Ask: "Which module(s) to document?
            (list them by name — or say 'all' for every custom module)"
  → If the module name IS stated: proceed directly.
  → Ask: "Who is this KT for?
         (a) Developer handover — architecture, code walkthrough, extension points
         (b) Client handover — functional overview, user guide, admin setup"
  → STEP 2: Read every file inside the named module(s).
  → READ references/kt-templates.md → produce KT document using the matching template.
  → Skip STEP 3 and STEP 4 entirely.

NEW_MODULE / FEATURE / INTEGRATION
  → STEP 2 → auto-route based on complexity:

  SIMPLE (single field / single method / familiar pattern / clear requirement):
    Skip Phase A entirely.
    Phase B: CONSULTANT + FUNCTIONAL + ARCHITECT + BACKEND + QA findings only.
    Then STEP 5. Total questions: zero unless something is genuinely blocking.

  COMPLEX (touches accounting / multi-company / integrations / unclear scope / new domain /
           security groups / record rules / access rights / ir.rule / ir.model.access /
           res.groups / sudo / SUPERUSER / permission logic):
    STEP 3 Phase A — only ask questions genuinely unclear from the requirement and source code.
    If the answer can be reasonably assumed, state the assumption and move on.
    Then Phase B (all roles) → STEP 4 (only unresolved questions) → STEP 5.
```

---

## STEP 5 — DELIVERABLES (per work type)

**Before any code: confirm all files are in CUSTOM_PATH, never inside the Odoo server.**
Then read `references/coding-standards-index.md` (router) → load the specific sub-file(s) for this task.

### NEW_MODULE

**Before writing any file: read CLAUDE.md Active Coding Patterns.**
Every pattern below was detected from actual installed source by STEP G.
Use WHAT IS THERE, not what memory says.

```
my_module/
  __init__.py
  __manifest__.py         ← use "Manifest keys:" + "Manifest version fmt:" + "Manifest license:"
                            from CLAUDE.md Active Coding Patterns. Write every required key.
  models/__init__.py
  models/my_model.py      ← ORM methods + Field types + Field attrs + API decorators from CLAUDE.md
  views/my_model_views.xml← XML act_window + XML menu patterns from CLAUDE.md Active Coding Patterns
  security/my_module_security.xml ← XML rule pattern from CLAUDE.md Active Coding Patterns
  security/ir.model.access.csv    ← groups: reuse from "Standard groups:" in CLAUDE.md
  tests/__init__.py
  tests/test_my_model.py  ← test patterns from references/testing-guide.md
  (data/           — only if needed: use XML cron / XML rule patterns from CLAUDE.md)
  (report/         — only if needed: read references/report-guide.md first)
  (wizard/         — only if needed: use "Wizard class:" + "Wizard action:" from CLAUDE.md)
  (controllers/    — only if needed: use "Route pattern:" + "Auth options:" from CLAUDE.md)
  (static/src/     — only if needed: use "OWL component:" + "OWL template:" + "OWL registry:" from CLAUDE.md)
  (i18n/           — only if needed: use "Translation functions:" from CLAUDE.md)
```

**Rule:** Every file uses a pattern detected from installed source (CLAUDE.md) or a reference guide — never from memory. If a CLAUDE.md entry says "not available" → that feature is not supported in this version → do not use it.

### FEATURE
- Every file that changes + reason
- Exact method override with `super()` call
- Tests that might break + why
- Implementation order

### INTEGRATION
Read `references/integration-guide.md` before producing anything.
For inbound routes: use "Controller base:", "Route pattern:", "Auth options:", "Route type:" from CLAUDE.md Active Coding Patterns. Never write controller code from memory.

### DB_OPS
Read `references/db-ops-guide.md` before producing anything.

### MIGRATION
Read `references/migration-guide.md` before producing anything.

### KT
READ references/kt-templates.md → use the matching template (developer or client handover).

### DEBUG

```
ROOT CAUSE
  File:    [file path]:[line number]
  Method:  [method name]
  Cause:   [one sentence — what is wrong and why]
  Callers: [list of other places that call this method — from the grep run in DEBUG→FIX]
```

Stop here. Do not write fix code yet.
Follow the DEBUG → FIX TRANSITION above:
  → Re-classify as FEATURE → Phase B (ARCHITECT + BACKEND + QA) → STEP 5 FEATURE format.

If the traceback points into standard Odoo source → never edit it.
Extend via `_inherit` in a custom module instead. State this explicitly.

### REVIEW
READ references/review-checklist.md — scan ALL checklist items in order. Do not stop early.

---

## AUTO TESTS — Always after NEW_MODULE / FEATURE / INTEGRATION code

After delivering implementation code, QA role **always** outputs a complete, runnable test file.
**No TODOs. No placeholders. Use the actual model names, field names, method names, and state values from the code just delivered.**

Rules for writing the test file:
- Class name: `Test` + the actual model class name (e.g. `TestSaleOrderCustom`)
- `setUpClass`: create the minimum records needed — real `create()` calls with real field values
- Each test method: call the actual method, assert the actual outcome
- State values: use the exact selection keys from the delivered code
- For O2M/M2M lines: use the syntax in the **Active Coding Patterns** section in CLAUDE.md — Command.create if Command was detected, tuple syntax if not. Never decide from version number.
- If the module has no cancel flow, skip `test_cancel_and_reconfirm`
- If the module has no access restriction, skip `test_access_rights_blocked`
- Check CLAUDE.md "Test classes" (SCAN 9f) for the correct base class name before writing the import

```python
# tests/test_[actual_module_name].py
# Import path: verify "Test classes" in CLAUDE.md Active Coding Patterns
from odoo.tests.common import TransactionCase
from odoo.tests import tagged

@tagged('post_install', '-at_install')
class Test[ActualModelClassName](TransactionCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.[fixture] = cls.env['[actual.model]'].create({
            '[field_name]': [value],
        })

    def test_happy_path(self):
        self.[fixture].[actual_action_method]()
        self.assertEqual(self.[fixture].[state_field], '[expected_state]')
        self.assertEqual(self.[fixture].[output_field], [expected_value])

    def test_validation_error(self):
        with self.assertRaises(ValidationError):
            self.env['[actual.model]'].create({
                '[field_that_fails]': [invalid_value],
            })

    def test_cancel_and_reconfirm(self):
        self.[fixture].[confirm_method]()
        self.[fixture].[cancel_method]()
        self.[fixture].[confirm_method]()
        self.assertEqual(self.[fixture].[state_field], '[confirmed_state]')

    def test_double_action(self):
        self.[fixture].[actual_action_method]()
        self.[fixture].[actual_action_method]()
        count = self.env['[actual.model]'].search_count(
            [('[link_field]', '=', self.[fixture].id)]
        )
        self.assertEqual(count, 1)

    def test_access_rights_blocked(self):
        user = self.env['res.users'].create({
            'name': 'Test User No Access',
            'login': 'test_no_access@example.com',
            'groups_id': [(6, 0, [self.env.ref('base.group_user').id])],
        })
        with self.assertRaises(AccessError):
            self.[fixture].with_user(user).[actual_action_method]()
```

Run with (check OS from STEP E — Windows native: `python odoo-bin`):
```bash
./odoo-bin --test-enable --stop-after-init -d [dbname] -u [module_name]
```
