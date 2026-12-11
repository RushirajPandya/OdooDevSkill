# Odoo — Testing Guide

For writing and running unit tests on custom Odoo modules. Read when QA role requires test coverage.

---

## Test Class — Which to Use

**Read CLAUDE.md Active Coding Patterns "Test classes" before writing any test.**
SCAN 9f detects the actual class names available in `tests/common.py` on this installation. Class names and availability change between Odoo versions — never assume.

Typical mapping (verify class names in CLAUDE.md):

| Scenario | Class (verify name in CLAUDE.md) |
|---|---|
| Model method, compute, constrains, onchange | `TransactionCase` (or equivalent) |
| Multi-step workflow (confirm → invoice → pay) | `TransactionCase` |
| HTTP routes / controllers / JSON endpoints | `HttpCase` (check CLAUDE.md) |
| JavaScript browser tour | `HttpCase` with `self.start_tour()` (check CLAUDE.md) |

The main base class rolls back every test method in its own transaction — no test pollutes another. Use it for 95% of tests.

Also check CLAUDE.md "Test Form helper" — SCAN 9f detects if `Form` is available on this installation.

---

## `@tagged` — When and Which Tags

**Check CLAUDE.md "Test tags" — SCAN 9f confirms if `tagged()` is available.**

```python
# Import path and class name: verify in CLAUDE.md "Test classes"
from odoo.tests.common import TransactionCase
from odoo.tests import tagged

@tagged('post_install', '-at_install')
class TestMyModule(TransactionCase):
    ...
```

| Tag combination | When it runs |
|---|---|
| `'post_install', '-at_install'` | After all modules are installed — catches cross-module dependencies. Use for most tests. |
| `'at_install'` (default, no decorator) | During module install. Use only for self-contained unit tests with no cross-module deps. |
| `'-standard', 'my_tag'` | Never in standard CI — only when explicitly requested via `--test-tags my_tag`. Use for slow or integration tests. |

---

## Running Tests

*Linux / macOS / Windows WSL: `./odoo-bin` — Windows native: `python odoo-bin`*

```bash
# Run all tests in a module
./odoo-bin --test-enable --stop-after-init -d mydb -u my_module

# Run tests by tag (faster — skips untagged tests)
./odoo-bin --test-tags /my_module -d mydb

# Run a specific test class
./odoo-bin --test-tags /my_module:TestMyClass -d mydb

# Run a single test method
./odoo-bin --test-tags /my_module:TestMyClass.test_method_name -d mydb

# Run with live log output
./odoo-bin --test-enable --stop-after-init -d mydb -u my_module --log-level=test
```

The `-u my_module` triggers an upgrade which runs the tests. Without `--stop-after-init` the server keeps running after tests complete.

---

## `setUpClass` vs `setUp`

**Rule:** Shared read-only fixtures (partners, products) → `setUpClass` (runs once per class). Mutable state each test modifies → `setUp` (runs before each method).

Odoo-specific access inside each:
- `setUpClass`: use `cls.env['model'].create({...})` and `cls.env.ref('xml_id')`
- `setUp`: use `self.env` — it carries the rolled-back transaction for each test

---

## `Form` Helper — UI Test Without a Browser

Simulates a user filling a form: triggers `_onchange`, validates required fields, respects invisible/readonly rules.

```python
from odoo.tests.common import Form

def test_onchange_partner_sets_payment_term(self):
    with Form(self.env['sale.order']) as order_form:
        order_form.partner_id = self.partner
        # _onchange_partner_id fires automatically — payment_term_id should be set
    order = order_form.save()
    self.assertTrue(order.payment_term_id)
```

Use `Form` when testing that onchange logic produces the right defaults. For testing compute or constrains logic, `create()` / `write()` directly is simpler.

---

## Asserting Errors

Import: `from odoo.exceptions import UserError, ValidationError, AccessError`

Use `self.assertRaises(UserError)` for action errors, `ValidationError` for `@api.constrains` failures, `AccessError` for permission failures. Wrap the triggering call inside `with self.assertRaises(...):`.

---

## Testing Access Rights

```python
def test_sales_user_cannot_delete_confirmed_order(self):
    self.order.action_confirm()
    sales_user = self.env['res.users'].create({
        'name': 'Sales User',
        'login': 'sales_test',
        'groups_id': [(4, self.env.ref('sales_team.group_sale_salesman').id)],
    })
    with self.assertRaises(AccessError):
        self.order.with_user(sales_user).unlink()
```

**Rule:** Always test the negative case (user who should NOT have access). Positive access is covered by the happy path test.

---

## Test Data — `env.ref` vs `create`

| Situation | Use |
|---|---|
| Standard Odoo demo/base records (currencies, company) | `self.env.ref('base.main_company')` |
| Records specific to your test | `self.env['model'].create({...})` |
| Testing a specific XML ID from your module | `self.env.ref('my_module.my_xml_id')` |

**Never** rely on IDs (integer primary keys) in tests — they differ between databases. Use XML IDs or create fresh records.

---

## Mocking External Calls

Patch `requests.post` (or `requests.get`) with `unittest.mock.patch` so tests never make real HTTP calls. Assert the mock was called once with the expected URL and payload.

---

## Multi-Company Tests

```python
def test_record_rule_hides_other_company(self):
    company_b = self.env['res.company'].create({'name': 'Company B'})
    user_b = self.env['res.users'].create({
        'name': 'User B', 'login': 'user_b',
        'company_id': company_b.id,
        'company_ids': [(4, company_b.id)],
    })
    # Record created in company A — user B must not see it
    result = self.env['my.model'].with_user(user_b).search([])
    self.assertNotIn(self.record, result)
```

---

## Human Error Scenarios — Test What Real Users Do

Business users make mistakes. Test these in every workflow with meaningful state transitions:

| Scenario | What to verify |
|---|---|
| **Double-click** (button clicked twice) | Action fires twice on same record — no duplicate record, no double journal entry, no crash |
| **Cancel ongoing payment** | `action_post()` → `action_cancel()` — journal entries fully reversed, no open balance remaining |
| **Re-confirm after cancel** | Confirm → cancel → confirm again — works cleanly OR raises a clear `UserError` (never a silent wrong state) |
| **Cancel mid-wizard** | Open wizard, fill fields, close without confirming — no partial records or orphaned lines created |
| **Delete after partial completion** | Delete a partially-processed record — no orphaned O2M lines or related records left behind |
| **Wrong record** | Action performed on wrong record (e.g., confirming a draft that should stay draft) — state machine must protect against invalid transitions |

---

## What to Test — Minimum per Work Type

| Work Type | Minimum test coverage |
|---|---|
| NEW_MODULE | Create record, confirm workflow, PDF report generates, record rule isolates company, human error: double-confirm, cancel and re-confirm |
| FEATURE | Happy path with new field, validation rejects bad input, existing tests still pass, human error: edge-case user action order |
| INTEGRATION | Outbound sends correct payload (mocked), inbound webhook creates correct record, duplicate webhook returns without creating duplicate |
| DB_OPS | No code tests — verify with record counts and spot checks in Odoo UI |
| MIGRATION | Record count before = count after, spot-check 5 specific records, computed fields recomputed |

---

## Anti-Patterns

| Wrong | Correct |
|---|---|
| `self.env.cr.commit()` in a test | Never commit in tests — rollback is automatic |
| Hardcoded integer ID: `partner_id=1` | `self.env.ref('base.main_company').partner_id` or `create()` |
| Testing only the happy path | Also assert the error case and edge case |
| `time.sleep()` for async | Patch the method that calls async logic |
| Testing with 0 or 1 records | Use at least 3 records to catch off-by-one and batch bugs |
| `sudo()` to work around access errors in tests | Test as the correct user; fix the access right, not the test |
