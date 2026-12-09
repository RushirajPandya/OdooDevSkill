#!/usr/bin/env node
// Removes the odoo-dev hook from a project's .claude/settings.json
// Usage: node uninstall.js [/path/to/odoo/project]
//        (omit the path to uninstall from the current directory)

const fs = require('fs');
const path = require('path');

const PROJECT_DIR = process.argv[2]
  ? path.resolve(process.argv[2])
  : process.cwd();

const SETTINGS_PATH = path.join(PROJECT_DIR, '.claude', 'settings.json');

if (!fs.existsSync(SETTINGS_PATH)) {
  console.log('No .claude/settings.json found — nothing to do.');
  process.exit(0);
}

let settings;
try {
  settings = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
} catch (e) {
  console.error(`Error: ${SETTINGS_PATH} is not valid JSON.`);
  process.exit(1);
}

if (!settings.hooks?.UserPromptSubmit) {
  console.log('No odoo-dev hook found — nothing to do.');
  process.exit(0);
}

settings.hooks.UserPromptSubmit = settings.hooks.UserPromptSubmit.filter(
  entry => !JSON.stringify(entry).includes('odoo-dev-inject')
);

if (settings.hooks.UserPromptSubmit.length === 0) {
  delete settings.hooks.UserPromptSubmit;
}
if (Object.keys(settings.hooks).length === 0) {
  delete settings.hooks;
}

fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2) + '\n');
console.log(`odoo-dev hook removed from ${SETTINGS_PATH}`);
