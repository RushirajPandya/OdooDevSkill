# Odoo — QWeb PDF Report Guide

For custom PDF reports: invoices, delivery notes, certificates, statements. Read when requirement includes a printed document.

---

## `ir.actions.report` — Required Fields

| Field | Rule |
|---|---|
| `report_name` | Must match the QWeb template `id` exactly: `my_module.report_my_model_document` |
| `binding_model_id` | `ref="model_my_model"` — adds Print button on the form view automatically |
| `binding_type` | Always `'report'` for PDF/HTML reports |
| `report_type` | `'qweb-pdf'` for PDF, `'qweb-html'` for HTML preview |

---

## QWeb Template Structure

Outer wrapper: `web.html_container` → `t-foreach="docs" t-as="o"` → `web.external_layout` → `<div class="page">`.

`docs` is the recordset Odoo passes to the report. `o` is the current record in the loop.

| Layout | Use for |
|---|---|
| `web.external_layout` | Client-facing documents (invoices, quotes, delivery notes) |
| `web.internal_layout` | Internal documents (stock moves, internal reports) |

---

## Monetary Fields — Most Common Bug

**Wrong** (raw float, no currency symbol):
```xml
<span t-esc="o.amount_total"/>
```

**Correct**:
```xml
<span t-field="o.amount_total" t-options='{"widget": "monetary", "display_currency": o.currency_id}'/>
```

Use `t-field` (not `t-esc`) for monetary, date, or Many2one fields that need formatting.

---

## Multi-Language Reports

By default, translatable fields render in the SERVER language. Fix with one line inside the `t-foreach` loop, before accessing any field:

```xml
<t t-set="o" t-value="o.with_context(lang=o.partner_id.lang)"/>
```

**Rule:** Any customer-facing report (invoice, quote, delivery note) must set `lang`. Internal reports do not.

---

## Many2one Fields in Templates

```xml
<span t-esc="o.partner_id"/>        <!-- WRONG — shows res.partner(5,) -->
<span t-field="o.partner_id"/>      <!-- CORRECT — uses _rec_name -->
<span t-esc="o.partner_id.name"/>   <!-- CORRECT — explicit field -->
```

---

## Date Formatting

```xml
<span t-field="o.date_order" t-options='{"widget": "date"}'/>
<span t-field="o.write_date" t-options='{"widget": "datetime"}'/>
```

Without `t-options`, dates print as raw ISO strings (`2025-01-15`).

---

## Paperformat

Default: A4 portrait (`base.paperformat_a4`). Set `paperformat_id` on the `ir.actions.report` record.

| Ref | Size |
|---|---|
| `base.paperformat_a4` | A4 portrait |
| `base.paperformat_euro` | A4 landscape |
| `base.paperformat_us_letter` | US Letter portrait |

---

## Testing a Report

```python
def test_report_renders(self):
    report = self.env['ir.actions.report']._get_report_from_name(
        'my_module.report_my_model_document'
    )
    pdf, content_type = report._render_qweb_pdf(self.record.ids)
    self.assertTrue(len(pdf) > 0)
```

Or manually: Settings → Technical → Reporting → Reports → Print.

---

## Common Bugs

| Wrong | Correct | Consequence |
|---|---|---|
| `t-esc` on monetary field | `t-field` with `t-options widget=monetary` | No currency symbol |
| No `lang=o.partner_id.lang` | Set before first field access | Report in server language |
| `t-esc="o.partner_id"` | `t-field` or `.name` | Shows `res.partner(5,)` |
| `report_name` ≠ template `id` | Match exactly with module prefix | Report blank or KeyError |
| No `web.html_container` wrapper | Always wrap | wkhtmltopdf fails |
| No `t-foreach="docs"` loop | Always loop `docs` | Only last record prints |
