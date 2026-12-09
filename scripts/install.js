#!/usr/bin/env node
// Installs the odoo-dev UserPromptSubmit hook into a project's .claude/settings.json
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

if (!fs.existsSync(PROJECT_DIR)) {
  console.error(`Error: project directory not found: ${PROJECT_DIR}`);
  process.exit(1);
}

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

// Add the hook
settings.hooks.UserPromptSubmit.push({
  matcher: '',
  hooks: [{ type: 'command', command: `node "${HOOK_SCRIPT}"` }],
});

fs.mkdirSync(CLAUDE_DIR, { recursive: true });
fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2) + '\n');

console.log(`odoo-dev hook installed → ${SETTINGS_PATH}`);
console.log('Start a new Claude Code session in this project to activate.');
