#!/usr/bin/env node
// Injects critical odoo-dev rules before every Claude turn in this project.
// Install via: node ~/.claude/skills/odoo-dev/scripts/install.js

const REMINDER = `ODOO-DEV — before every response:
  Source-first: never state Odoo behavior from memory. Read the file. Cite file:line.
  FEATURE / NEW_MODULE / INTEGRATION — COMPLEX changes: Phase B 7 roles + TECH LEAD (PART 1+2) before any code.
  FEATURE / NEW_MODULE — SIMPLE changes: BACKEND only (see STEP 3 triage in skill).
  DEBUG: SELECT / search only. No CREATE / UPDATE / DELETE without explicit developer yes.
  REVIEW→FIX / DEBUG→FIX: re-classify as FEATURE first → triage → then code.
  UPGRADE: load references/upgrade-guide.md first.
  PERFORMANCE: diagnose A/B/C/D/E before proposing any fix.
  Shortcut: # shortcut: <ceiling>, <upgrade trigger> on every deliberate scope limit.
  DOC-WORKFLOW: if <!-- doc-workflow --> in CLAUDE.md, time-to-time ask to update selected docs; log declines in DEVLOG.`;

process.stdout.write(REMINDER);
