# Odoo — Go-Live Checklist

Run this before every production deployment of a NEW_MODULE or FEATURE.

---

## Code Quality

- [ ] Linting passes with zero errors (use the tool from CLAUDE.md Active Coding Patterns — ruff or flake8)
- [ ] No `TODO` / `FIXME` / `print()` / `_logger.debug` left in production code
- [ ] No hardcoded company name, URL, email, or IP address in code
- [ ] All custom models have `_description` set (check CLAUDE.md Active Coding Patterns — if _description enforcement is confirmed, missing it logs UserWarning on every load)
- [ ] All custom JS files start with `/** @odoo-module **/` if CLAUDE.md Active Coding Patterns confirms it is required (missing = file silently not loaded, no error)

## Module Structure

- [ ] `__manifest__.py` has correct version (`[ODOO_VERSION].x.y.z`)
- [ ] All files listed under `data` actually exist on disk
- [ ] Demo data is under `demo` key, NOT `data` (demo never loads in production)
- [ ] `'installable': True`, `'auto_install': False` (unless intentional)

## Database

- [ ] Migration script exists if any column was added, renamed, or removed
- [ ] No `ir.sequence` reset needed (or handled in migration script)
- [ ] No hardcoded record IDs — use XML IDs: `ref('module.xml_id')`

## Security

- [ ] `ir.model.access.csv` covers all new models with all required groups
- [ ] Record rules added for multi-company or data isolation where needed
- [ ] Every `sudo()` has a comment explaining why
- [ ] Public/portal routes require authentication unless intentionally public

## Configuration

- [ ] All environment-specific values stored in `ir.config_parameter`
- [ ] API keys and credentials NOT in source code
- [ ] Cron jobs have correct interval and `nextcall` date set

## Testing

- [ ] All existing module tests still pass after changes
- [ ] New tests cover happy path and at least one error/edge case
- [ ] PDF report renders without error (if applicable)
- [ ] Email template sends correctly (test in mail test mode first)

## Translation

- [ ] All user-facing strings wrapped in `_()` for translatability
- [ ] If multi-language client: translation exported (`pot` file) and loaded for required languages
- [ ] Email templates tested in each required language using `with_context(lang=...)`

## Performance

- [ ] Module tested with realistic data volume (not just 5 test records)
- [ ] No `search()` without `limit` on large models
- [ ] No ORM calls inside a `for` loop over records (N+1 queries)
- [ ] Fields used in domain filters on large tables have `index=True`

## Deployment

- [ ] Module tested on staging/UAT environment first
- [ ] Client UAT sign-off received before production
- [ ] Database backup taken immediately before production install
- [ ] Deployment planned during off-peak hours
- [ ] Rollback procedure documented and communicated
- [ ] Cron jobs verified running in production (check Settings → Technical → Scheduled Actions → last run date)
- [ ] If Odoo.sh: confirm worker count supports new cron jobs
