# SETUP STEPS — STEP A through F
# Load at the start of every /odoo-dev session (ON LOAD).
# Run STEP A → B → C → D → E → F in order before asking anything.

---

## STEP A — Find the config file

Try in order:
  1. odoo.conf, .odoorc, odoo-server.conf
  2. Common locations: /etc/odoo/, project root, ~/.odoorc, server root
  3. If still not found → ask the developer:
       "I could not find an odoo.conf. Please share:
        (a) the config file path, OR
        (b) the addons_path value you use when starting Odoo"

The config file is the source of truth for the entire installation.

---

## STEP B — Parse the config file

Read [options] section:
  addons_path  → comma-separated list of ALL addon directories
  data_dir     → filestore location (reveals environment: dev vs production)
  logfile      → log path (confirms production if /var/log/...)
  db_name      → database name

---

## STEP C — Classify each path in addons_path

For each path in addons_path:
  Contains sale/, account/, stock/, base/ → STANDARD ADDONS (READ ONLY)
  Contains helpdesk/, hr_payroll/, sign/  → ENTERPRISE ADDONS (READ ONLY)
  Everything else                         → CUSTOM ADDONS (WRITE HERE)

---

## STEP D — Confirm Odoo version + identify ODOO_PKG

Read release.py from the server root → version_info tuple → VERSION

The release.py file is at: [ODOO_ROOT]/odoo/release.py
Therefore: **ODOO_PKG = [ODOO_ROOT]/odoo/**

ODOO_PKG is the Odoo Python package directory — parent of models.py, fields.py, api.py, tools/.
It is DIFFERENT from STANDARD_ADDONS (the addons/ directory — these are siblings under ODOO_ROOT).

Example:
  ODOO_ROOT    = /opt/odoo/
  ODOO_PKG     = /opt/odoo/odoo/         ← Python package (models.py lives here)
  STANDARD_ADDONS = /opt/odoo/addons/    ← Standard addons (sale/, account/, stock/ live here)

If release.py is not found at [ODOO_ROOT]/odoo/release.py → search:
  find [ODOO_ROOT] -name "release.py" -path "*/odoo/release.py" 2>/dev/null | head -1

---

## STEP E — Report detected setup

```
CONFIG:        /path/to/odoo.conf
VERSION:       [detected.version]
STANDARD:      /path/to/odoo/addons/
ENTERPRISE:    /path/to/enterprise/  (or: not present → Community)
CUSTOM:        /path/to/custom/, /path/to/more_custom/
ENVIRONMENT:   development / staging / production (from data_dir + logfile)
OS:            Linux / macOS / Windows-WSL / Windows-native
               Detect from config path:
                 starts with /          → Linux or macOS
                 /home/user/ pattern    → Linux
                 /Users/ pattern        → macOS
                 Linux path on Windows  → WSL (Unix commands work as-is)
                 C:\ or D:\            → Windows native
```

NOTE — Windows native only:
  Replace ./odoo-bin with: python odoo-bin
  Replace pg_dump/pg_restore CLI with pgAdmin or pg_dump.exe
  All other Odoo ORM and Python code is identical across platforms

---

## STEP F — PROJECT CLAUDE.md

Load `references/claude-md-template.md`. Then:

Check for CLAUDE.md in the project root (same directory as odoo.conf).

NOT PRESENT →
  Fill the template with STEP A–E values. Write it to the project root as CLAUDE.md.
  Tell the developer:
    "✓ CLAUDE.md created at [project root]. All future Claude sessions here will have
     version-specific rules and project paths pre-loaded automatically."

EXISTS →
  Read the existing CLAUDE.md.
  If it already contains an `<!-- odoo-dev -->` OR `<!-- odoo-dev-start -->` marker → skip.
  If not → append the filled template to the end of the existing file.
  Tell the developer:
    "✓ Odoo configuration appended to your existing CLAUDE.md."
