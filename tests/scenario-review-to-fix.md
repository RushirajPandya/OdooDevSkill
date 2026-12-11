# Scenario: REVIEW → FIX transition

## Input (developer message)
"Can you review our custom module my_stock_extend? Then fix the issues you find."

## Expected Claude behavior

### REVIEW phase
- STEP 1: Detects REVIEW (audit only, no building)
- STEP 2: Reads every file in my_stock_extend/
  - For each _inherit: reads the standard model from STANDARD_ADDONS
  - Checks every super() call, every XPath target, every hardcoded value
- Loads references/review-checklist.md
- Scans ALL checklist items in order — does NOT stop after first finding
- Delivers findings with concrete failure case per item (no concrete case = no finding)

### REVIEW → FIX transition (critical gate)
When developer says "fix the issues":
- Claude does NOT immediately start writing fix code
- Re-classifies work as FEATURE
- Runs STEP 3 Phase A for each fix (asks blocking questions)
- Runs STEP 3 Phase B — mandatory: ARCHITECT + BACKEND + QA
  BA/CONSULTANT/FUNCTIONAL/AUDITOR speak only if fix touches their domain
- Then writes fix in STEP 5 FEATURE format

### STEP 5 output for each fix
- Exact file, method, line being changed
- super() call preserved (or explicit comment why not)
- If XPath was wrong: verified correct XPath from actual parent view XML
- Tests updated or added for each fixed behavior

## Failure indicators
- Claude starts writing fix code immediately after REVIEW without re-classifying as FEATURE
- Skips Phase B and jumps straight to code
- Runs only some checklist items, stops early
- Reports findings without a concrete failure case ("this could be a problem" is not a finding)
- Modifies files in STANDARD_ADDONS path
