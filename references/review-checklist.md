# REVIEW CHECKLIST — 33 Items
# Load when: work type = REVIEW, or when REVIEW → FIX transition sends a finding to verify.
# Context needed: VERSION, ADDONS_PATH, ENTERPRISE_PATH, CUSTOM_PATH, CLAUDE.md Active Coding Patterns.

## Before checking — use ON LOAD context, never ask again

- **VERSION** → drives all version-specific checks (items 4, 11–12 conditional)
- **ADDONS_PATH / ENTERPRISE_PATH** → read standard model source for every `_inherit` found in custom module
- **CUSTOM_PATH** → scope scan to custom modules only; standard/enterprise paths are read-only reference
- Catches: unnecessary overrides, wrong `super()` order, version-wrong API patterns

## Check before you report

Every finding needs a **concrete failure case**: *"if [input / state / action], then [wrong result / crash / data loss / install failure]."*
No concrete case = no finding. Before adding any finding:
- Re-read the lines — confirm the code path actually executes
- Grep the whole module before calling anything unused
- For version-wrong patterns: confirm VERSION from ON LOAD before flagging
- For XPath targets: read the actual parent view XML from ADDONS_PATH — do not assume

## After delivering findings

If any finding reveals a project-wide rule worth locking in:
- Write it to the project CLAUDE.md under `## Review Findings`
- Example: *"All `@api.constrains` in this project must raise `ValidationError` — `UserError` found and corrected in [module] on [date]"*
- Every future Claude session on this project then starts already knowing the rule

---

## Checklist — scan in this order

1. **Golden Rule** — any edits inside standard Odoo addons?

2. **Security** — `sudo()` without comment, missing record rules, public routes without auth

3. **Performance** — `search()` without limit inside a loop, missing `index=True` on filtered fields

4. **Platform capability mismatches** — read **Active Coding Patterns** in this project's CLAUDE.md first.
    CLAUDE.md has ONE definitive answer per capability (written by STEP G from actual installed source).
    Flag any custom code that does NOT match what CLAUDE.md says. Apply to ALL of these:
    - O2M/M2M write syntax — flag any usage that differs from what CLAUDE.md shows
    - Raw SQL syntax — flag any usage that differs from what CLAUDE.md shows
    - Name search method — flag any usage that differs from what CLAUDE.md shows
    - View conditional attributes — flag any XML using the wrong form for this installation
    - Field tracking attribute name — flag any usage that differs from what CLAUDE.md shows
    - Cache invalidation method — flag any usage that differs from what CLAUDE.md shows
    - Flush method — flag any usage that differs from what CLAUDE.md shows
    - View types (gantt/cohort/map/grid) — flag use of any type not listed in the CLAUDE.md map
    - If CLAUDE.md Active Coding Patterns section is missing → run STEP G before flagging anything
    - Never infer correct usage from the VERSION number — CLAUDE.md is the only reference

5. **`super()`** — any override missing `super()` call without explanation

6. **`@api.model_create_multi`** — any `create()` override missing this decorator

7. **Hardcoded values** — company name, URL, tax rate, account code, record ID integer

8. **Tests** — any new model with zero test coverage; any workflow with no human error scenario (double-action, cancel and re-confirm, mid-flow cancel)

9. **Translation** — user-facing strings not wrapped in `_()`, or email templates missing `lang` field

10. **Multi-company** — business model missing `company_id` field or missing `ir.rule` with `company_ids` domain

11. **`_description`** — any custom model missing `_description` attribute.
    Check CLAUDE.md Active Coding Patterns: if `_description` raises UserWarning on this installed version → MUST FIX severity. If not enforced → NICE TO HAVE. Never decide from version number.

12. **JS files** — missing module declaration.
    Check CLAUDE.md Active Coding Patterns `JS module required:` entry (detected by STEP G): if `yes` → every JS file must carry the declaration found in that entry → MUST FIX (file silently not loaded, no error, no stack trace). If `no` → not a finding.

13. **`selection_add`** — any `selection_add` without `ondelete` for every added value (silent data corruption on module uninstall)

14. **Standard reimplementation** — any custom code that duplicates functionality already in a standard Odoo module (flag: use `_inherit` and `super()` instead, or just configure it)

15. **Functional gaps** — any flow missing a standard Odoo behavior it should preserve (approval routing, chatter tracking, activity scheduling) that the custom code silently bypasses

16. **Archival / deactivation safety** — every model that drives side-effects (adds groups, creates assignments, links records):
    - Does `write()` override check for `active` changing True → False and trigger the reverse action?
    - Does `_apply_*` or equivalent method guard against `not rec.active` to skip archived records?
    - Deactivating a record that drives other records MUST undo those effects — verify explicitly

17. **`@api.constrains` exception type** — every `@api.constrains` method must raise `ValidationError`, never `UserError`:
    - `UserError` skips the ORM constraint-collection pass on `create_multi` / bulk imports
    - On batch operations, `UserError` from a constrains method produces incorrect or missing error messages
    - Fix: `from odoo.exceptions import ValidationError` and raise it, not `UserError`

18. **Unused / dead code** — scan every file for:
    - Fields defined on the model but never read, written, or referenced anywhere in the module
    - Imports (`import`, `from ... import`) that are never used in that file
    - Methods that are defined but never called (not overrides, not API-decorated, not referenced)
    - Grep the whole module + tests before flagging anything as unused — it may be referenced dynamically or in XML
    - Flag each with file:line — dead code adds maintenance burden and misleads future readers

19. **`shortcut:` markers** — scan for `# shortcut:` comments in the module:
    - Each marker should name a **ceiling** (what breaks above this limit) AND an **upgrade trigger** (when to fix it)
    - A `# shortcut:` without an upgrade trigger gets a `no-trigger` flag — it will silently rot
    - Any obvious scope limitation WITHOUT a marker is a finding — undocumented technical debt is worse than documented shortcuts
    - Report all markers as an inventory: `file:line — <what was simplified> — ceiling: <limit> — upgrade: <trigger>`

20. **[CONDITIONAL — only if `arch.xpath()` calls exist]** XPath string interpolation:
    - Any `arch.xpath(f"...")` or `arch.xpath("..." % ...")` or `.format()` with a dynamic value?
    - f-string interpolation with values containing `'`, `"`, or special chars raises `lxml.etree.XPathSyntaxError` — not `XMLSyntaxError` — so a broad `except` misses it and the form 500s silently
    - Standard fix: `arch.xpath(f"//tag[@{attr}=$val]", val=value)` — lxml handles escaping via keyword args

21. **[CONDITIONAL — only if `write()` overridden with field-change detection]** `write()` tracked-keys completeness:
    - List every field in `vals` whose change must trigger a side-effect in this override
    - Is every one of those fields explicitly checked / included in the trigger condition?
    - A missing field means that side-effect silently does not run when only that field changes

22. **[CONDITIONAL — only if `write()` overridden and reads `rec.field_name` after `super().write()`]** Pre/post `write()` state timing:
    - Values read from `rec.field_name` AFTER `super().write()` are already the NEW state
    - Any value that must reflect what was there BEFORE the write must be captured before calling `super()`

23. **View XPath target validation** — for every XML view file that uses `<xpath expr="...">`:
    - Read the actual parent view XML from ADDONS_PATH / ENTERPRISE_PATH
    - Verify that the XPath `expr` target element EXISTS in that parent view — do not assume
    - Standard model views frequently change between Odoo versions → READ the actual parent view XML
    - A wrong XPath target raises `ParseError` on module install/upgrade — silent until install time

24. **`mail.thread` tracking gaps** — for every model that inherits `mail.thread`:
    - Are key state/status fields missing `tracking=True`?
    - `tracking=True` missing on a state field means state changes never appear in the chatter
    - No error, no warning — the chatter simply stays empty on state transitions
    - Flag every `state`, `stage_id`, `active`, or business-critical field without `tracking=True`

25. **`_sql_constraints` for unique fields** — for every field or combination that must be unique:
    - Is there a `_sql_constraints` entry on the model?
    - `unique=True` on a Python field: check installed source to confirm whether it creates a DB constraint — behaviour varies by version
    - Missing `_sql_constraints` means concurrent writes can create duplicates silently
    - Pattern: `_sql_constraints = [('ref_uniq', 'unique(reference)', 'Reference must be unique')]`

26. **`@api.depends` completeness** — for every computed field:
    - Does `@api.depends(...)` declare the FULL chain including dotted paths?
    - Example: if compute reads `rec.partner_id.property_payment_term_id` → depends must include BOTH `'partner_id'` AND `'partner_id.property_payment_term_id'`
    - A missing path means the field silently goes stale — no error, no warning

27. **`ondelete` on Many2one fields** — for every Many2one field:
    - Is `ondelete` set explicitly? The ORM default is `'set null'` — almost always wrong for required fields
    - Required Many2one linking to a business record → `ondelete='restrict'`
    - Owned child records (line → header) → `ondelete='cascade'`
    - Wrong `ondelete` causes production integrity errors when users try to delete records

28. **`copy=False` on unique reference fields** — for every field that holds a sequence or unique identifier:
    - Is `copy=False` set on the field?
    - Without it, duplicating a record copies the sequence number → two records with the same reference
    - Any field named `name` with `default='/'`, any `code`, `reference`, `external_id` field → must have `copy=False`

29. **Date comparison** — `context_today()` vs `fields.Date.today()`:
    - Any date comparison in business logic (delivery_date < today, deadline check, overdue flag)?
    - `fields.Date.today()` returns server UTC date — wrong for clients in timezones ahead of UTC
    - `fields.Date.context_today(self)` returns the user's local date — correct for business rules
    - Flag every occurrence of `fields.Date.today()` inside a business rule or domain filter

30. **`_onchange` vs `compute`** — right tool for the scenario:
    - Any `_onchange` method on a field that is also written via import, API, or external integration?
    - `_onchange` fires ONLY in the UI — it never runs on create(), write(), imports, or API calls
    - If the field value must always be correct regardless of how the record is written → must use `compute` with `store=True, readonly=False`
    - Flag every `_onchange` that sets a field the client also imports or writes via API

31. **`fields.Binary` vs `ir.attachment` for file storage**:
    - Any `fields.Binary` field on the model?
    - If the field stores files larger than ~1MB (PDFs, documents, photos, contracts) → must use `ir.attachment` instead
    - `fields.Binary` stores base64 in the DB column, bloating every record read
    - `fields.Binary` is correct for small images, avatars, thumbnails (<1MB)

32. **Bulk write without chatter suppression**:
    - Any write() or create() call that runs on many records (batch processing, migration, cron)?
    - If the model inherits `mail.thread` and no context key suppresses tracking → every record write creates a chatter message → fills `mail_message` table → performance issue at scale
    - Check CLAUDE.md Active Coding Patterns for the correct suppression key (mail_notrack or tracking_disable)
    - Flag any bulk write on a mail.thread model without context suppression

33. **`ir.model.access.csv` completeness scan**:
    - For every model defined in the module (every `class X(models.Model)`) → is there a row in `ir.model.access.csv` covering that model?
    - Missing access row = every user gets AccessError when the model is accessed → install succeeds but the feature is completely broken for all users
    - Also check: does the CSV reference the correct `model_id:id` using `model_` prefix notation?
      (e.g. `model_my_module_my_model` for `my.module.my.model`)

---

## Output format

```
REVIEW — [module name]
Odoo [VERSION] | [EDITION] | [CUSTOM_PATH/module_name]
Scale:  [single-company / multi-company] | [expected record volume, e.g. "~500 records/month"]

What this module does: [2–3 sentences — business purpose, models owned, main flows]

─────────────────────────────────────────────────────
MUST FIX  (golden rule violations, security holes, data loss, install/upgrade failures,
           wrong exception types, broken archival logic)

N. Finding title  (file:line)
   What this is:  [one sentence — what the code is trying to do]
   Problem:       [one sentence — what is wrong and the concrete failure case]
   Fix:           [minimal exact code change — not vague guidance]
   If we skip it: [concrete consequence — data loss / install failure / silent wrong result]

─────────────────────────────────────────────────────
SHOULD FIX  (missing tests on risky logic, real N+1 or loop performance, dead code,
             version-wrong patterns, write() timing bugs, XPath unsafe interpolation)

─────────────────────────────────────────────────────
NICE TO HAVE  (translation gaps, _description missing on low-risk models, minor cleanup)

─────────────────────────────────────────────────────
Verdict:      Ship.  OR  Verdict: fix [N] and [M] first.
Lean:         -[N] lines possible.   (omit if no lean findings)
Not checked:  [one line — tests not run / external API not reachable / file not readable]
```

Rules for the output:
- Number all findings across all three groups so the developer can say "fix 2 and 5"
- Nothing found: `What this module does:` → `Looks good. Ship.` → one line on what was checked
- Every finding must have all four parts — What this is / Problem / Fix / If we skip it
- No finding without a concrete failure case
- Propose the smallest fix that works; prefer fixes that delete code over ones that add layers
- No style opinions, no "consider", no vague worries — findings only
