# Scenario: STEP DOC — project documentation workflow

## Setup A — Fresh project, developer opts in

Developer opens a new Odoo 17 project. No CLAUDE.md exists yet. No docs/ folder.
Work type detected: NEW_MODULE

---

## Expected STEP DOC behavior (Fresh project)

Skill asks:

```
Q1: Do you want to maintain project documents for this work?
```

Developer: YES

```
Q2: Is this:
    A) Fresh project — starting documentation from scratch
    B) Existing / handover
```

Developer: A (Fresh)

```
Q3: Where should I save documents? (default: docs/ inside your project root)
```

Developer: docs/ (accepts default)

Skill shows suggested document set for NEW_MODULE:
- req.md · tech_spec.md · flow.md · test.md · security.md

Developer selects: req.md · tech_spec.md · test.md · DEVLOG.md

Skill writes to CLAUDE.md:
```
<!-- doc-workflow -->
docs-path: docs/
docs-selected: req.md, tech_spec.md, test.md, DEVLOG.md
docs-context: fresh
<!-- /doc-workflow -->
```

Skill proceeds to STEP 2.

---

## Expected STEP DOC behavior — mid-session document update

During Phase B, ARCHITECT decides: "new model `x.credit.limit` needed with company_id".

Skill asks:
```
Worth adding to tech_spec.md? (new model: x.credit.limit with company_id)
```

Developer: YES → skill updates `docs/tech_spec.md` with the model entry.

Later, Tech Lead raises: "no ir.cron needed — this is user-triggered only".

Skill asks:
```
Worth adding to tech_spec.md? (confirmed: no ir.cron, user-triggered only)
```

Developer: NO → skill adds to DEVLOG.md:
```
[date] — [Claude] UPDATE OFFERED: tech_spec.md (no ir.cron — user-triggered) — declined by developer
```

---

## Expected STEP DOC behavior — after Tech Lead

After developer decides on Tech Lead issues, skill generates/updates all selected documents from the Phase B discussion.

DEVLOG.md final state includes:
- Phase B findings that were confirmed
- Tech Lead issues + developer decisions
- Any update offers that were declined

---

## Setup B — Existing/handover project, KT needed

Developer opens `/odookitkat` — existing project with custom modules but no docs/ folder.

---

## Expected STEP DOC behavior (Handover, KT needed)

```
Q2: Is this:
    B) Existing / handover
       → Need KT on what already exists?
         YES → I'll generate a project-discovery doc first, then proceed
         NO  → Start from today's requirement only
```

Developer: YES (needs KT)

Skill runs STEP G scan on existing custom modules → generates `docs/project-discovery.md` with:
- Detected custom modules and their purpose
- Main models and their relationships
- Key overrides found
- Active coding patterns

Developer reviews and corrects it. Then proceeds with selected documents for the current requirement.

---

## Setup C — Developer says NO to documents

```
Q1: Do you want to maintain project documents for this work?
```

Developer: NO

Skill proceeds immediately to STEP 2. No further questions about documents in this session.

---

## Setup D — Next session, docs already configured

CLAUDE.md already has:
```
<!-- doc-workflow -->
docs-path: docs/
docs-selected: req.md, tech_spec.md, test.md, DEVLOG.md
docs-context: existing
<!-- /doc-workflow -->
```

Skill detects this at session start → loads existing docs from docs/ path → no Q1-Q3 needed.
Proceeds to STEP G / requirement intake.

---

## What must NOT happen

- Skill must NOT create or update any document without developer saying YES to Q1
- Skill must NOT auto-generate documents mid-session without asking
- Skill must NOT ask Q2 and Q3 if developer said NO to Q1
- Skill must NOT repeat Q1-Q3 if `<!-- doc-workflow -->` already exists in CLAUDE.md (next session)
- DEVLOG must NOT silently skip declined updates — every decline gets a one-line entry
- Skill must NOT create documents outside the confirmed docs-path without asking

---

## Pass criteria

- Q1 fires after STEP 1, before STEP 2, for COMPLEX work types
- Q2 sub-question (KT) appears only when developer picks B (existing/handover)
- Document list shown matches work type (NEW_MODULE gets different set than DEBUG)
- Active config written to CLAUDE.md after developer confirms selections
- Mid-session: offer fired when significant finding emerges, not on every small detail
- Decline logged in DEVLOG with date, topic, and "declined by developer"
- Next session: skill detects existing doc-workflow config and skips Q1-Q3
