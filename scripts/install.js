#!/usr/bin/env node
// Installs odoo-dev into a project: hook in .claude/settings.json + rules in CLAUDE.md
// Usage: node install.js [/path/to/odoo/project]
//        (omit the path to install in the current directory)

const fs = require('fs');
const path = require('path');

const INJECT_SCRIPT   = path.resolve(__dirname, '..', 'hooks', 'odoo-dev-inject.js');
const PRETOOLUSE_SCRIPT = path.resolve(__dirname, '..', 'hooks', 'odoo-pretooluse.js');
const PROJECT_DIR = process.argv[2]
  ? path.resolve(process.argv[2])
  : process.cwd();

const CLAUDE_DIR        = path.join(PROJECT_DIR, '.claude');
const SETTINGS_PATH     = path.join(CLAUDE_DIR, 'settings.json');
const CLAUDE_MD_PATH    = path.join(PROJECT_DIR, 'CLAUDE.md');
const PROTECTED_PATHS   = path.join(CLAUDE_DIR, 'odoo-protected-paths.json');

const MARKER_START = '<!-- odoo-dev-start -->';
const MARKER_END = '<!-- odoo-dev-end -->';

const CLAUDE_MD_SECTION = `${MARKER_START}
## odoo-dev rules (enforced every session)

**Read before you speak (every role, every claim):**
Never state how standard Odoo works from memory.
Before claiming a method / field / view / behavior exists → read the source file first.
Root cause in DEBUG = exact file:line, not a general area.
Cite file:line for every claim about standard Odoo behavior.

**Before any code (FEATURE / NEW_MODULE / INTEGRATION):**
- Phase A first: ask all blocking questions (business scope, not obvious from code)
- Phase B: ALL 7 always-roles must speak before writing any code
  BA · CONSULTANT · FUNCTIONAL · ARCHITECT · BACKEND · QA · AUDITOR
- Load \`references/coding-standards-index.md\` before writing any code

**Route gates — never skip:**
- REVIEW → FIX: re-classify as FEATURE → Phase A (if scope unclear) → Phase B → then code
- DEBUG → FIX: grep all callers first → re-classify as FEATURE → Phase B → then code
- UPGRADE: load references/upgrade-guide.md first — scan every custom module for version-wrong APIs
- PERFORMANCE: diagnose bottleneck (A/B/C/D/E categories) before proposing any fix
- REVIEW: scan ALL checklist items in order — do not stop early

**Shortcut rule:** every deliberate scope limit gets a code comment:
\`# shortcut: <ceiling — what breaks above this>, <upgrade trigger — when to fix>\`

**Golden rule:** standard Odoo source code is READ ONLY.
All custom code via \`_inherit\` in custom modules only. Zero exceptions.
${MARKER_END}`;

if (!fs.existsSync(PROJECT_DIR)) {
  console.error(`Error: project directory not found: ${PROJECT_DIR}`);
  process.exit(1);
}

// ── 1. Hook in .claude/settings.json ─────────────────────────────────────────

let settings = {};
if (fs.existsSync(SETTINGS_PATH)) {
  try {
    settings = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
  } catch (e) {
    console.error(`Error: ${SETTINGS_PATH} is not valid JSON — fix it first.`);
    process.exit(1);
  }
}

if (!settings.hooks) settings.hooks = {};

// ── UserPromptSubmit: injects rules before every message ─────────────────────
if (!settings.hooks.UserPromptSubmit) settings.hooks.UserPromptSubmit = [];
settings.hooks.UserPromptSubmit = settings.hooks.UserPromptSubmit.filter(
  e => !JSON.stringify(e).includes('odoo-dev-inject')
);
settings.hooks.UserPromptSubmit.push({
  matcher: '',
  hooks: [{ type: 'command', command: `node "${INJECT_SCRIPT}"` }],
});

// ── PreToolUse: blocks Write/Edit to Odoo standard source paths ───────────────
if (!settings.hooks.PreToolUse) settings.hooks.PreToolUse = [];
settings.hooks.PreToolUse = settings.hooks.PreToolUse.filter(
  e => !JSON.stringify(e).includes('odoo-pretooluse')
);
settings.hooks.PreToolUse.push({
  matcher: 'Write|Edit|Bash',
  hooks: [{ type: 'command', command: `node "${PRETOOLUSE_SCRIPT}"` }],
});

fs.mkdirSync(CLAUDE_DIR, { recursive: true });
fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2) + '\n');
console.log(`[1/3] Hooks installed → ${SETTINGS_PATH}`);

// ── 2. Detect + store protected Odoo source paths ────────────────────────────
// The PreToolUse hook reads this file to block writes to standard Odoo source.
const detectedPaths = detectOdooPaths(PROJECT_DIR);
fs.writeFileSync(PROTECTED_PATHS, JSON.stringify(detectedPaths, null, 2) + '\n');
if (detectedPaths.length > 0) {
  console.log(`[2/3] Protected paths → ${PROTECTED_PATHS}`);
  detectedPaths.forEach(p => console.log(`       guarded: ${p}`));
} else {
  console.log(`[2/3] Protected paths → no Odoo paths detected yet (run after odoo.conf is present)`);
}

// ── 3. Rules in CLAUDE.md (system prompt level) ───────────────────────────────

let claudeMd = '';
if (fs.existsSync(CLAUDE_MD_PATH)) {
  claudeMd = fs.readFileSync(CLAUDE_MD_PATH, 'utf8');
}

const startIdx = claudeMd.indexOf(MARKER_START);
const endIdx = claudeMd.indexOf(MARKER_END);

if (startIdx !== -1 && endIdx !== -1) {
  // Replace existing section (idempotent update)
  claudeMd =
    claudeMd.slice(0, startIdx) +
    CLAUDE_MD_SECTION +
    claudeMd.slice(endIdx + MARKER_END.length);
} else {
  // Append new section
  if (claudeMd && !claudeMd.endsWith('\n')) claudeMd += '\n';
  claudeMd += '\n' + CLAUDE_MD_SECTION + '\n';
}

fs.writeFileSync(CLAUDE_MD_PATH, claudeMd);
console.log(`[3/3] Rules written   → ${CLAUDE_MD_PATH}`);
console.log('\nStart a new Claude Code session in this project to activate.');
console.log('4 layers active:');
console.log('  CLAUDE.md        — system prompt (every session)');
console.log('  UserPromptSubmit — rule reminder (every message)');
console.log('  PreToolUse       — hard block on Write/Edit to standard Odoo paths');
console.log('  /odoo-dev skill  — full 10-role workflow on demand');

function detectOdooPaths(projectDir) {
  const paths = [];
  // Find odoo.conf in common locations
  const confCandidates = [
    path.join(projectDir, 'odoo.conf'),
    path.join(projectDir, '.odoorc'),
    path.join(projectDir, 'odoo-server.conf'),
    '/etc/odoo/odoo.conf',
    '/etc/odoo.conf',
  ];
  let confContent = '';
  for (const c of confCandidates) {
    if (fs.existsSync(c)) {
      try { confContent = fs.readFileSync(c, 'utf8'); break; } catch (_) {}
    }
  }
  if (!confContent) return paths;

  // Parse addons_path
  const addonsMatch = confContent.match(/^addons_path\s*=\s*(.+)$/m);
  if (!addonsMatch) return paths;

  const allPaths = addonsMatch[1].split(',').map(p => p.trim()).filter(Boolean);
  for (const ap of allPaths) {
    if (!fs.existsSync(ap)) continue;
    // Standard: contains base/, sale/, account/, stock/ at top level
    const entries = fs.readdirSync(ap);
    const isStd = ['base', 'sale', 'account', 'stock', 'mail', 'web'].some(m => entries.includes(m));
    // Enterprise: contains helpdesk/, hr_payroll/, sign/ etc
    const isEnt = ['helpdesk', 'hr_payroll', 'sign', 'documents', 'timesheet_grid'].some(m => entries.includes(m));
    if (isStd || isEnt) {
      const normalised = ap.replace(/\/+/g, '/').replace(/\/?$/, '/');
      paths.push(normalised);
    }
  }
  return paths;
}
