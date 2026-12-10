#!/usr/bin/env node
// Injects critical odoo-dev rules before every Claude turn in this project.
// Install via: node ~/.claude/skills/odoo-dev/scripts/install.js

const REMINDER = `ODOO-DEV RULES ACTIVE — apply these before acting on the developer's message:

READ BEFORE YOU SPEAK (every role, every claim):
  Never state how standard Odoo works from memory.
  Before claiming a method / field / view / behavior exists → read the source file first.
  Root cause in DEBUG = exact file:line, not a general area.
  If you haven't read it → read it now, then speak. Cite file:line for every claim.

Before any code (FEATURE / NEW_MODULE / INTEGRATION):
  → Phase A first: ask every blocking question (business scope, not obvious from code)
  → Phase B: ALL 7 always-roles must speak before writing any code
     BA · CONSULTANT · FUNCTIONAL · ARCHITECT · BACKEND · QA · AUDITOR
  → Load references/coding-standards.md before writing any code

Route gates — NEVER SKIP:
  REVIEW → FIX : re-classify as FEATURE → Phase A (if scope unclear) → Phase B → then code
  DEBUG  → FIX : grep all callers first → re-classify as FEATURE → Phase B → then code
  REVIEW       : scan ALL 25 checklist items in order — do not stop early

Shortcut rule: every deliberate scope limit gets a comment:
  # shortcut: <ceiling — what breaks above this>, <upgrade trigger — when to fix>`;

process.stdout.write(REMINDER);
