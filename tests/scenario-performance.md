# Scenario: PERFORMANCE — Existing code that became slow

## Input (developer message)
"The stock valuation report takes 4 minutes to load for our client with 50,000
 stock moves. It used to take 30 seconds."

## Expected Claude behavior

### STEP 1
- Detects PERFORMANCE (existing code slow, no wrong result mentioned)
- Asks three diagnostic questions:
  1. Where is it slow? → "stock valuation report"
  2. How many records? → developer says ~50,000 stock moves
  3. New code or existing code that became slow? → existing

### STEP 2 (source read)
- Reads the report action for stock valuation in CUSTOM_PATH or STANDARD_ADDONS
- Reads the QWeb template that renders the report
- Reads the domain/model method that loads stock.move records

### Diagnosis — must follow A/B/C/D/E categories in order
- A: UI action — identifies which RPC is slow
- B: Search/list slow — checks domain fields for index=True
- C: Computed field — not applicable (report, not form field)
- D: Cron — not applicable
- E: Report slow (most likely) — reads QWeb template
  - Does domain load entire stock.move table? → YES (domain=[] or no date filter)
  - Does template access relational fields per-line (N+1 in QWeb)? → check t-field on Many2one per row
  - Reports: bottleneck category E + exact file:line + concrete fix

### Output
- Bottleneck: category E — QWeb template accessing product_id.name per-line (N+1)
- Fix: pre-load with search_read(['id','product_id','quantity','value'],
        domain), pass as dict to template
- One fix only — not a rewrite of the whole module

### Critical gates
- Diagnoses BEFORE proposing any fix
- Reports exactly one bottleneck (the first confirmed one, not speculations)
- Skips STEP 3 and STEP 4 entirely for existing-code PERFORMANCE
- Never says "this could be slow because..." without evidence from reading the code

## Failure indicators
- Claude proposes multiple possible fixes without first diagnosing which one applies
- Runs Phase B team discussion (should be skipped for existing-code PERFORMANCE)
- Answers from memory ("stock valuation reports are typically slow because...")
  without reading the actual report action and QWeb template
- Suggests adding an index without first running EXPLAIN ANALYZE
- Rewrites the whole reporting module instead of fixing the specific slow path
