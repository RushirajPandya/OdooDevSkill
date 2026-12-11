#!/usr/bin/env bash
# Test runner for odoo-dev skill infrastructure tests.
# Tests the mechanical parts (hooks, install scripts, frontmatter) — not Claude reasoning.
# Usage: bash tests/run-tests.sh
# Returns exit code 0 if all pass, 1 if any fail.

set -euo pipefail
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PASS=0
FAIL=0
RED='\033[0;31m'
GRN='\033[0;32m'
RST='\033[0m'

pass() { echo -e "${GRN}PASS${RST} $1"; PASS=$((PASS+1)); }
fail() { echo -e "${RED}FAIL${RST} $1"; FAIL=$((FAIL+1)); }

echo "=== odoo-dev skill infrastructure tests ==="
echo "Skill dir: $SKILL_DIR"
echo ""

# ── Test 1: SKILL.md frontmatter has all required fields ─────────────────────
T="SKILL.md has name, description, license, compatibility, allowed-tools"
if grep -q "^name:" "$SKILL_DIR/SKILL.md" && \
   grep -q "^description:" "$SKILL_DIR/SKILL.md" && \
   grep -q "^license:" "$SKILL_DIR/SKILL.md" && \
   grep -q "^compatibility:" "$SKILL_DIR/SKILL.md" && \
   grep -q "^allowed-tools:" "$SKILL_DIR/SKILL.md"; then
  pass "$T"
else
  fail "$T"
fi

# ── Test 2: SKILL.md must NOT have triggers field ────────────────────────────
T="SKILL.md does not have metadata.triggers"
if ! grep -q "triggers:" "$SKILL_DIR/SKILL.md"; then
  pass "$T"
else
  fail "$T"
fi

# ── Test 3: agent.yaml exists and has required fields ────────────────────────
T="agent.yaml exists with spec_version, name, version, model"
if [ -f "$SKILL_DIR/agent.yaml" ] && \
   grep -q "spec_version:" "$SKILL_DIR/agent.yaml" && \
   grep -q "^name:" "$SKILL_DIR/agent.yaml" && \
   grep -q "^version:" "$SKILL_DIR/agent.yaml" && \
   grep -q "^model:" "$SKILL_DIR/agent.yaml"; then
  pass "$T"
else
  fail "$T"
fi

# ── Test 4: PreToolUse hook exists ───────────────────────────────────────────
T="hooks/odoo-pretooluse.js exists"
if [ -f "$SKILL_DIR/hooks/odoo-pretooluse.js" ]; then
  pass "$T"
else
  fail "$T"
fi

# ── Test 5: PreToolUse hook blocks a standard Odoo path ──────────────────────
T="PreToolUse hook blocks Write to /opt/odoo/addons/sale/models/sale_order.py"
MOCK_EVENT='{"tool_name":"Write","tool_input":{"file_path":"/opt/odoo/addons/sale/models/sale_order.py","content":"bad"}}'
# Create a temporary CLAUDE.md with the standard path so the hook can detect it
TMPDIR_TEST=$(mktemp -d)
mkdir -p "$TMPDIR_TEST/.claude"
echo "STANDARD: /opt/odoo/addons/" > "$TMPDIR_TEST/CLAUDE.md"
# Run the hook from the temp dir (hook walks up to find CLAUDE.md)
OUTPUT=$(cd "$TMPDIR_TEST" && echo "$MOCK_EVENT" | node "$SKILL_DIR/hooks/odoo-pretooluse.js" 2>&1; echo "EXIT:$?")
rm -rf "$TMPDIR_TEST"
if echo "$OUTPUT" | grep -q "EXIT:1"; then
  pass "$T"
else
  fail "$T — hook did not block (output: $OUTPUT)"
fi

# ── Test 6: PreToolUse hook allows a custom addons path ──────────────────────
T="PreToolUse hook allows Write to /opt/odoo/custom/my_module/models/sale_order.py"
MOCK_EVENT='{"tool_name":"Write","tool_input":{"file_path":"/opt/odoo/custom/my_module/models/sale_order.py","content":"ok"}}'
TMPDIR_TEST=$(mktemp -d)
mkdir -p "$TMPDIR_TEST/.claude"
echo "STANDARD: /opt/odoo/addons/" > "$TMPDIR_TEST/CLAUDE.md"
OUTPUT=$(cd "$TMPDIR_TEST" && echo "$MOCK_EVENT" | node "$SKILL_DIR/hooks/odoo-pretooluse.js" 2>&1; echo "EXIT:$?")
rm -rf "$TMPDIR_TEST"
if echo "$OUTPUT" | grep -q "EXIT:0"; then
  pass "$T"
else
  fail "$T — hook incorrectly blocked (output: $OUTPUT)"
fi

# ── Test 7: install.js is idempotent ─────────────────────────────────────────
T="install.js is idempotent — running twice does not duplicate UserPromptSubmit or PreToolUse"
TMPDIR_TEST=$(mktemp -d)
node "$SKILL_DIR/scripts/install.js" "$TMPDIR_TEST" > /dev/null 2>&1 || true
node "$SKILL_DIR/scripts/install.js" "$TMPDIR_TEST" > /dev/null 2>&1 || true
COUNT_UPS=$(node -e "const s=require('$TMPDIR_TEST/.claude/settings.json'); console.log((s.hooks?.UserPromptSubmit||[]).filter(e=>JSON.stringify(e).includes('odoo-dev-inject')).length)" 2>/dev/null || echo "0")
COUNT_PTU=$(node -e "const s=require('$TMPDIR_TEST/.claude/settings.json'); console.log((s.hooks?.PreToolUse||[]).filter(e=>JSON.stringify(e).includes('odoo-pretooluse')).length)" 2>/dev/null || echo "0")
rm -rf "$TMPDIR_TEST"
if [ "$COUNT_UPS" = "1" ] && [ "$COUNT_PTU" = "1" ]; then
  pass "$T"
else
  fail "$T — UserPromptSubmit=$COUNT_UPS PreToolUse=$COUNT_PTU (expected 1 each)"
fi

# ── Test 8: uninstall.js removes all odoo-dev entries ────────────────────────
T="uninstall.js removes UserPromptSubmit + PreToolUse hooks and protected-paths file"
TMPDIR_TEST=$(mktemp -d)
node "$SKILL_DIR/scripts/install.js" "$TMPDIR_TEST" > /dev/null 2>&1 || true
node "$SKILL_DIR/scripts/uninstall.js" "$TMPDIR_TEST" > /dev/null 2>&1 || true
HAS_INJECT=$(node -e "const s=require('$TMPDIR_TEST/.claude/settings.json'); console.log(JSON.stringify(s).includes('odoo-dev-inject'))" 2>/dev/null || echo "true")
HAS_PRETOOL=$(node -e "const s=require('$TMPDIR_TEST/.claude/settings.json'); console.log(JSON.stringify(s).includes('odoo-pretooluse'))" 2>/dev/null || echo "true")
HAS_PATHS=$([ -f "$TMPDIR_TEST/.claude/odoo-protected-paths.json" ] && echo "true" || echo "false")
rm -rf "$TMPDIR_TEST"
if [ "$HAS_INJECT" = "false" ] && [ "$HAS_PRETOOL" = "false" ] && [ "$HAS_PATHS" = "false" ]; then
  pass "$T"
else
  fail "$T — inject=$HAS_INJECT pretool=$HAS_PRETOOL paths=$HAS_PATHS"
fi

# ── Test 9: all 30 reference files exist ─────────────────────────────────────
T="all required reference files exist in references/"
REQUIRED=(
  coding-standards-index.md coding-standards-orm.md coding-standards-fields.md
  coding-standards-performance.md coding-standards-errors.md coding-standards-email.md
  coding-standards-structure.md inheritance-guide.md integration-guide.md
  db-ops-guide.md migration-guide.md upgrade-guide.md go-live-checklist.md
  testing-guide.md report-guide.md claude-md-template.md setup-steps.md
  step-g-phase1.md step-g-phase2.md scan-orm.md scan-views.md scan-js.md
  scan-mail-groups.md scan-tools.md scan-patterns.md route-guide.md
  team-discussion.md review-checklist.md kt-templates.md doc-guide.md
)
MISSING=0
for f in "${REQUIRED[@]}"; do
  [ -f "$SKILL_DIR/references/$f" ] || { echo "  missing: references/$f"; MISSING=$((MISSING+1)); }
done
if [ "$MISSING" = "0" ]; then
  pass "$T"
else
  fail "$T — $MISSING file(s) missing"
fi

# ── Test 10: no stale cross-references ───────────────────────────────────────
T="no stale metadata.triggers references in skill files"
STALE=$(grep -r "metadata\.triggers\|  triggers:" \
  "$SKILL_DIR/SKILL.md" "$SKILL_DIR/hooks/" "$SKILL_DIR/scripts/" "$SKILL_DIR/references/" \
  --include="*.md" --include="*.js" --include="*.json" 2>/dev/null | grep -v CHANGELOG || true)
if [ -z "$STALE" ]; then
  pass "$T"
else
  fail "$T — found: $STALE"
fi

# ── Test 11: CI workflow file exists ─────────────────────────────────────────
T=".github/workflows/test.yml exists"
if [ -f "$SKILL_DIR/.github/workflows/test.yml" ]; then
  pass "$T"
else
  fail "$T"
fi

# ── Test 12: Bash guard blocks sed -i on a standard Odoo path ────────────────
T="Bash guard blocks 'sed -i' on /opt/odoo/addons/sale/models/sale_order.py"
MOCK_EVENT='{"tool_name":"Bash","tool_input":{"command":"sed -i '\''s/foo/bar/g'\'' /opt/odoo/addons/sale/models/sale_order.py"}}'
TMPDIR_TEST=$(mktemp -d)
mkdir -p "$TMPDIR_TEST/.claude"
echo "STANDARD: /opt/odoo/addons/" > "$TMPDIR_TEST/CLAUDE.md"
OUTPUT=$(cd "$TMPDIR_TEST" && echo "$MOCK_EVENT" | node "$SKILL_DIR/hooks/odoo-pretooluse.js" 2>&1; echo "EXIT:$?")
rm -rf "$TMPDIR_TEST"
if echo "$OUTPUT" | grep -q "EXIT:1"; then
  pass "$T"
else
  fail "$T — hook did not block (output: $OUTPUT)"
fi

# ── Test 13: Bash guard allows grep on a standard Odoo path ──────────────────
T="Bash guard allows 'grep' read-only on /opt/odoo/addons/"
MOCK_EVENT='{"tool_name":"Bash","tool_input":{"command":"grep -r \"_inherit\" /opt/odoo/addons/sale/models/"}}'
TMPDIR_TEST=$(mktemp -d)
mkdir -p "$TMPDIR_TEST/.claude"
echo "STANDARD: /opt/odoo/addons/" > "$TMPDIR_TEST/CLAUDE.md"
OUTPUT=$(cd "$TMPDIR_TEST" && echo "$MOCK_EVENT" | node "$SKILL_DIR/hooks/odoo-pretooluse.js" 2>&1; echo "EXIT:$?")
rm -rf "$TMPDIR_TEST"
if echo "$OUTPUT" | grep -q "EXIT:0"; then
  pass "$T"
else
  fail "$T — hook incorrectly blocked (output: $OUTPUT)"
fi

# ── Test 14: version is consistent across SKILL.md, package.json, agent.yaml ─
T="version number is identical in SKILL.md, package.json, and agent.yaml"
V_SKILL=$(grep -m1 'version:' "$SKILL_DIR/SKILL.md" | grep -o '"[^"]*"' | tr -d '"')
V_PKG=$(node -e "console.log(require('$SKILL_DIR/package.json').version)" 2>/dev/null || echo "unknown")
V_AGENT=$(grep '^version:' "$SKILL_DIR/agent.yaml" | grep -o '"[^"]*"' | tr -d '"')
if [ "$V_SKILL" = "$V_PKG" ] && [ "$V_PKG" = "$V_AGENT" ]; then
  pass "$T (all: $V_PKG)"
else
  fail "$T — SKILL.md=$V_SKILL package.json=$V_PKG agent.yaml=$V_AGENT"
fi

# ── Test 15: Bash guard blocks tee -a on a standard Odoo path ────────────────
T="Bash guard blocks 'tee -a' on /opt/odoo/addons/sale/models/sale_order.py"
MOCK_EVENT='{"tool_name":"Bash","tool_input":{"command":"tee -a /opt/odoo/addons/sale/models/sale_order.py"}}'
TMPDIR_TEST=$(mktemp -d)
mkdir -p "$TMPDIR_TEST/.claude"
echo "STANDARD: /opt/odoo/addons/" > "$TMPDIR_TEST/CLAUDE.md"
OUTPUT=$(cd "$TMPDIR_TEST" && echo "$MOCK_EVENT" | node "$SKILL_DIR/hooks/odoo-pretooluse.js" 2>&1; echo "EXIT:$?")
rm -rf "$TMPDIR_TEST"
if echo "$OUTPUT" | grep -q "EXIT:1"; then
  pass "$T"
else
  fail "$T — hook did not block (output: $OUTPUT)"
fi

# ── Test 16: Bash guard blocks sed -Ei on a standard Odoo path ───────────────
T="Bash guard blocks 'sed -Ei' on /opt/odoo/addons/sale/models/sale_order.py"
MOCK_EVENT='{"tool_name":"Bash","tool_input":{"command":"sed -Ei '\''s/foo/bar/g'\'' /opt/odoo/addons/sale/models/sale_order.py"}}'
TMPDIR_TEST=$(mktemp -d)
mkdir -p "$TMPDIR_TEST/.claude"
echo "STANDARD: /opt/odoo/addons/" > "$TMPDIR_TEST/CLAUDE.md"
OUTPUT=$(cd "$TMPDIR_TEST" && echo "$MOCK_EVENT" | node "$SKILL_DIR/hooks/odoo-pretooluse.js" 2>&1; echo "EXIT:$?")
rm -rf "$TMPDIR_TEST"
if echo "$OUTPUT" | grep -q "EXIT:1"; then
  pass "$T"
else
  fail "$T — hook did not block (output: $OUTPUT)"
fi

# ── Test 17: SKILL.md contains MRO RESOLVE section ───────────────────────────
T="SKILL.md contains MRO RESOLVE section with super() chain check"
if grep -q "MRO RESOLVE" "$SKILL_DIR/SKILL.md" && grep -q "super(): NO" "$SKILL_DIR/SKILL.md" && grep -q "BROKEN CHAIN" "$SKILL_DIR/SKILL.md"; then
  pass "$T"
else
  fail "$T — MRO RESOLVE section missing or incomplete in SKILL.md"
fi

# ── Test 18: team-discussion.md contains TECH LEAD with CLEAR/ISSUES FOUND ───
T="team-discussion.md contains TECH LEAD role with CLEAR/ISSUES FOUND verdict and Odoo senior checks"
if grep -q "TECH LEAD" "$SKILL_DIR/references/team-discussion.md" && \
   grep -q "CLEAR" "$SKILL_DIR/references/team-discussion.md" && \
   grep -q "ISSUES FOUND" "$SKILL_DIR/references/team-discussion.md" && \
   grep -q "Business flow alignment" "$SKILL_DIR/references/team-discussion.md" && \
   grep -q "Framework first" "$SKILL_DIR/references/team-discussion.md"; then
  pass "$T"
else
  fail "$T — TECH LEAD section missing or incomplete in team-discussion.md"
fi

# ── Test 19: doc-guide.md exists with required sections ───────────────────────
T="references/doc-guide.md exists with DEVLOG format and document templates"
if [ -f "$SKILL_DIR/references/doc-guide.md" ] && \
   grep -q "DEVLOG" "$SKILL_DIR/references/doc-guide.md" && \
   grep -q "doc-workflow" "$SKILL_DIR/references/doc-guide.md" && \
   grep -q "UPDATE OFFERED" "$SKILL_DIR/references/doc-guide.md"; then
  pass "$T"
else
  fail "$T — doc-guide.md missing or incomplete"
fi

# ── Test 20: SKILL.md contains STEP DOC section ───────────────────────────────
T="SKILL.md contains STEP DOC with Q1/Q2/Q3 questions and doc update protocol"
if grep -q "STEP DOC" "$SKILL_DIR/SKILL.md" && \
   grep -q "doc-workflow" "$SKILL_DIR/SKILL.md" && \
   grep -q "UPDATE OFFERED" "$SKILL_DIR/SKILL.md"; then
  pass "$T"
else
  fail "$T — STEP DOC section missing or incomplete in SKILL.md"
fi

# ── Test 21: hook contains DOC-WORKFLOW reminder ──────────────────────────────
T="odoo-dev-inject.js contains DOC-WORKFLOW reminder line"
if grep -q "DOC-WORKFLOW" "$SKILL_DIR/hooks/odoo-dev-inject.js"; then
  pass "$T"
else
  fail "$T — DOC-WORKFLOW reminder missing from hook"
fi

# ── Summary ───────────────────────────────────────────────────────────────────
echo ""
echo "Results: ${PASS} passed, ${FAIL} failed"
[ "$FAIL" = "0" ] && exit 0 || exit 1
