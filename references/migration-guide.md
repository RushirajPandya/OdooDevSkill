# Odoo — Data Migration Guide

For importing data from legacy systems (Tally, SAP, QuickBooks, Excel) or upgrading from an older Odoo version.

---

## Migration Module Structure

```
my_migration/
  __init__.py
  __manifest__.py           ← depends on target modules; NOT installed on production
  migrations/
    [ODOO_VERSION].1.0.0/
      post-migration.py     ← validate counts, fix sequences, reconcile balances
  scripts/
    extract.py              ← pull data from old system into CSV/JSON (runs outside Odoo)
    transform.py            ← map old fields → Odoo fields (document every decision)
    load.py                 ← import via Odoo XML-RPC
    validate.py             ← count checks and spot-verification
```

---

## 6 Mandatory Steps — In Order

### 1. Extract
Pull raw data from the source system into CSV or JSON files. Run outside Odoo. Script name: `scripts/extract.py`.

Common sources: Tally XML export, SAP BAPI/RFC, QuickBooks CSV, Excel XLSX.
Output: one CSV or JSON file per model, with columns matching Odoo field names.

### 2. Map
Document every field mapping decision — old field → new Odoo field. Never leave a mapping undocumented.

```
SOURCE FIELD          ODOO FIELD              TRANSFORMATION
-----------           ----------              --------------
Tally: LedgerName  → res.partner: name       strip whitespace
Tally: Address     → res.partner: street     split on comma
Tally: GST No.     → res.partner: vat        prefix 'IN' for l10n_in
Tally: Balance     → account.move: amount    multiply by -1 if credit
(no source)        → res.partner: company_id default to env.company.id
```

### 3. Validate
Check data quality BEFORE import. Fix problems in source data, not in Odoo. Script name: `scripts/validate.py`.

Minimum checks before any import:
- Required fields are not empty (name, VAT format, amounts are numeric)
- No duplicates in unique fields (VAT number, internal reference)
- Foreign keys exist (product category before product, partner before order line)
- Amounts have correct sign (Tally credits are negative in Odoo)

Zero issues before moving to Step 4.

### 4. Load
Import in correct dependency order. Never import a child before its parent.

**Correct order:**
```
1. res.company
2. res.partner (customers, vendors, contacts)
3. product.category
4. product.template + product.product
5. account.account (chart of accounts)
6. account.journal
7. stock.warehouse + stock.location (if inventory)
8. sale.order + purchase.order
9. account.move (invoices, bills)
10. stock.picking (deliveries, receipts)
```

Odoo XML-RPC connection pattern (Odoo-specific endpoints):

```python
import xmlrpc.client
common = xmlrpc.client.ServerProxy(f'{url}/xmlrpc/2/common')
uid = common.authenticate(db, username, password, {})
models = xmlrpc.client.ServerProxy(f'{url}/xmlrpc/2/object')
models.execute_kw(db, uid, password, 'res.partner', 'create', [{'name': row['name']}])
```

### 5. Reconcile
After bulk import: fix sequences, opening balances, computed fields.

The `post-migration.py` function signature is Odoo-specific — always:

```python
from odoo import api, SUPERUSER_ID

def migrate(cr, version):
    env = api.Environment(cr, SUPERUSER_ID, {})
    # Fix sequences: run the DO $$ block from db-ops-guide.md via cr.execute()
    # Recompute stored fields: env['my.model'].search([...])._compute_my_field()
```

### 6. Verify
Spot-check before handing to client.

Use `models.execute_kw(db, uid, password, 'model', 'search_count', [[domain]])` to compare record counts against source.

Spot-check 5 known records by name using `search_read` — verify key fields (VAT, address, amounts) match the source data.

---

## Common Migration Problems

| Problem | Cause | Fix |
|---|---|---|
| Duplicate partners | Same name in source twice | Deduplicate in transform step |
| Broken invoice lines | Product not imported yet | Import products before invoices |
| Wrong sequence numbers | ORM bypassed during bulk insert | Run `setval` in post-migration |
| Computed fields empty | Stored compute not triggered | Call `_compute_field()` in post-migration |
| Opening balances wrong | Sign convention difference | Multiply by -1 for credit balances |
| Tax not found | Fiscal position not set | Map tax codes before importing moves |
| Multi-company confusion | company_id not set | Always set company_id on every record |
