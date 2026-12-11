# Project Documentation Guide
# Loaded by STEP DOC when developer opts into document workflow.
# Documents are the spine of the project — Tech Lead works from them, not from chat.

---

## Document Selection by Work Type

Suggest this minimum set. Developer picks which ones to maintain.

| Work Type     | Suggested documents                                               |
|---------------|-------------------------------------------------------------------|
| NEW_MODULE    | req.md · tech_spec.md · flow.md · test.md · security.md          |
| FEATURE       | req.md · tech_spec.md · test.md                                   |
| INTEGRATION   | req.md · tech_spec.md · api.md · test.md                          |
| DEBUG         | DEVLOG.md only (decisions, fixes, root cause)                     |
| PERFORMANCE   | tech_spec.md (diagnosis + fix rationale)                          |
| UPGRADE       | migration.md · test.md                                            |
| REVIEW        | DEVLOG.md only (findings, decisions)                              |
| KT            | kt.md (see references/kt-templates.md for format)                 |

Always suggest DEVLOG.md regardless of work type — it is the project memory.

---

## Storing Active Docs Config in CLAUDE.md

After developer confirms STEP DOC, write this block to the project CLAUDE.md:

```
<!-- doc-workflow -->
docs-path: docs/
docs-selected: req.md, tech_spec.md, test.md, DEVLOG.md
docs-context: fresh | existing | handover
<!-- /doc-workflow -->
```

Future sessions detect this block → load docs from docs-path at session start.

---

## Document Update Protocol (applies throughout every session)

When a significant decision, finding, client input, or requirement detail emerges:
→ Ask: "Worth adding to [doc-name]?"

```
YES → update the document immediately
NO  → add one line to DEVLOG.md:
      [date] — [Claude] UPDATE OFFERED: [doc-name] ([topic]) — declined by developer
```

This keeps DEVLOG as the full history — including what was consciously not documented.

---

## DEVLOG.md — Format

Simple dated log. Every entry has: date + who + action + what.

```markdown
## 2026-12-11

- [Claude] BUILT: sale_custom_discount — added discount field to sale.order line
- [Claude] TESTED: manual test passed, 3 edge cases verified
- [Rushiraj] CLIENT DECISION: discount max 30% — confirmed by client via WhatsApp
- [Rushiraj] WAITING: client to confirm whether discount applies before or after tax
- [Claude] UPDATE OFFERED: tech_spec.md (tax handling logic) — declined by developer
- [Rushiraj] RISK ACCEPTED: no company_id on model — client is single-company only
- [Claude] ISSUE RAISED by Tech Lead: scale fails above 5,000 records
  → [Rushiraj] DECISION: accept — max records for this client is 200
```

**Who identifiers:**
- `[Claude]` — action taken or offered by Claude in this session
- `[Developer name]` — decision or input by the developer
- `[Client via Developer]` — client decision relayed by developer
- `[Tech Lead]` — issue raised in Phase B Tech Lead review

---

## Document Templates

### req.md — Functional Requirements

```markdown
# Requirements — [Feature/Module Name]

**Date:** YYYY-MM-DD  
**Developer:** [name]  
**Work type:** FEATURE / NEW_MODULE / INTEGRATION  
**Client:** [client name]

## Business Goal
[What the client wants to achieve — not how to build it]

## User Stories
- As a [role], I want to [action] so that [outcome]

## Acceptance Criteria
- [ ] [Specific, testable condition]

## Out of Scope
- [What is explicitly not included in this iteration]

## Pending Client Decisions
- [ ] [Decision needed, date requested]
```

---

### tech_spec.md — Technical Specification

```markdown
# Technical Specification — [Feature/Module Name]

**Date:** YYYY-MM-DD  
**Developer:** [name]  
**Odoo Version:** [version]  
**Module:** [custom module name]

## Approach
[Architecture decision — _inherit vs new model, computed vs stored, etc.]

## Models / Fields
| Model | Field | Type | Description |
|-------|-------|------|-------------|

## Methods
| Method | Location | Purpose |
|--------|----------|---------|

## Architecture Decisions
- [Decision made + reason — not just what, but why]

## Known Risks / Shortcuts
- [# shortcut entries — ceiling and upgrade trigger]
```

---

### flow.md — Business Process Flow

```markdown
# Business Process Flow — [Feature Name]

**Date:** YYYY-MM-DD

## Trigger
[What starts this flow — user action, cron, external event, record save]

## Step-by-step
1. [User role] → [action] → [system response]
2. [System] → [state transition / record change]
3. [Notification / output]

## Failure / Rejection Path
[What happens when it fails — rollback, notification, manual fix]

## Cancel / Undo Path
[Can it be reversed? How?]
```

---

### test.md — Test Plan

```markdown
# Test Plan — [Feature Name]

**Date:** YYYY-MM-DD

## Happy Path
- [ ] [Test case 1]
- [ ] [Test case 2]

## Edge Cases
- [ ] [What happens at boundary conditions]

## Error Cases
- [ ] [What must NOT work — wrong access, invalid input]

## Regression
- [ ] [Existing features that must still work after this change]

## UAT Checklist (for client)
- [ ] [Client-verifiable behavior]
```

---

### api.md — Integration / API Specification

```markdown
# API Specification — [Integration Name]

**Date:** YYYY-MM-DD  
**Direction:** Odoo → External (push) / External → Odoo (webhook)  
**Sync type:** Synchronous / Asynchronous

## Endpoint
URL: [endpoint]
Method: GET / POST / PUT / PATCH
Auth: API key / OAuth2 / Basic / JWT

## Request Schema
[Fields sent]

## Response Schema
[Fields expected — including error responses]

## Rate Limits
[Limit + what happens on 429]

## Error Handling
- 4xx → [behavior — no retry]
- 5xx / timeout → [retry strategy]
- Partial failure → [rollback or resume strategy]

## Idempotency
[How we detect "already sent this" to prevent duplicates on retry]

## Credentials Storage
[ir.config_parameter key name — never in source code]
```

---

### security.md — Security & Access Rights

```markdown
# Security Specification — [Module Name]

**Date:** YYYY-MM-DD

## Access Groups
| Group | Inherits | Description |
|-------|----------|-------------|

## Record Rules
| Rule | Model | Domain | Group |
|------|-------|--------|-------|

## Field-level Access
[Any field restricted by group]

## Portal / Public Exposure
[What portal users or public routes can see]

## sudo() Usage
[Every sudo() call in this module + reason]
```

---

### migration.md — Migration / Upgrade Plan

```markdown
# Migration Plan — [Version or Data Source]

**Date:** YYYY-MM-DD  
**From:** [Odoo version or legacy system]  
**To:** [Odoo version or target]

## Data Mapping
| Source field | Target field / model | Transformation |
|---|---|---|

## Risk Assessment
[What can go wrong + impact]

## Rollback Plan
[How to undo if migration fails partway]

## Pre-migration Checklist
- [ ] Backup verified
- [ ] Staging test passed
- [ ] Client sign-off on data sample

## Post-migration Verification
- [ ] Record counts match
- [ ] Spot checks on [n] records
```

---

### decisions.md — Client Decisions Log

```markdown
# Client Decisions — [Project Name]

Track client decisions that affect development. Lock = final, cannot be changed without new entry.

## Pending
| Date Requested | Topic | Options Presented | Waiting On |
|---|---|---|---|

## Locked Decisions
| Date Locked | Topic | Decision | Confirmed By |
|---|---|---|---|
```
