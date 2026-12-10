#!/usr/bin/env node
// Installs odoo-dev into a project: hook in .claude/settings.json + rules in CLAUDE.md
// Usage: node install.js [/path/to/odoo/project]
//        (omit the path to install in the current directory)

const fs = require('fs');
const path = require('path');

const HOOK_SCRIPT = path.resolve(__dirname, '..', 'hooks', 'odoo-dev-inject.js');
const PROJECT_DIR = process.argv[2]
  ? path.resolve(process.argv[2])
  : process.cwd();

const CLAUDE_DIR = path.join(PROJECT_DIR, '.claude');
const SETTINGS_PATH = path.join(CLAUDE_DIR, 'settings.json');
const CLAUDE_MD_PATH = path.join(PROJECT_DIR, 'CLAUDE.md');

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
- Load \`references/coding-standards.md\` before writing any code

**Route gates — never skip:**
- REVIEW → FIX: re-classify as FEATURE → Phase A (if scope unclear) → Phase B → then code
- DEBUG → FIX: grep all callers first → re-classify as FEATURE → Phase B → then code
- REVIEW: scan ALL 23 checklist items in order — do not stop early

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
if (!settings.hooks.UserPromptSubmit) settings.hooks.UserPromptSubmit = [];

// Remove any existing odoo-dev hook (makes install idempotent)
settings.hooks.UserPromptSubmit = settings.hooks.UserPromptSubmit.filter(
  entry => !JSON.stringify(entry).includes('odoo-dev-inject')
);

settings.hooks.UserPromptSubmit.push({
  matcher: '',
  hooks: [{ type: 'command', command: `node "${HOOK_SCRIPT}"` }],
});

fs.mkdirSync(CLAUDE_DIR, { recursive: true });
fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2) + '\n');
console.log(`[1/2] Hook installed  → ${SETTINGS_PATH}`);

// ── 2. Rules in CLAUDE.md (system prompt level) ───────────────────────────────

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
console.log(`[2/2] Rules written   → ${CLAUDE_MD_PATH}`);
console.log('\nStart a new Claude Code session in this project to activate.');
console.log('3 layers active: CLAUDE.md (system prompt) + hook (every turn) + /odoo-dev skill (full detail)');
