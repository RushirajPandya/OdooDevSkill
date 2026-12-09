#!/usr/bin/env node
// Removes odoo-dev from a project: hook from .claude/settings.json + section from CLAUDE.md
// Usage: node uninstall.js [/path/to/odoo/project]
//        (omit the path to uninstall from the current directory)

const fs = require('fs');
const path = require('path');

const PROJECT_DIR = process.argv[2]
  ? path.resolve(process.argv[2])
  : process.cwd();

const SETTINGS_PATH = path.join(PROJECT_DIR, '.claude', 'settings.json');
const CLAUDE_MD_PATH = path.join(PROJECT_DIR, 'CLAUDE.md');

const MARKER_START = '<!-- odoo-dev-start -->';
const MARKER_END = '<!-- odoo-dev-end -->';

let changed = false;

// ── 1. Remove hook from .claude/settings.json ─────────────────────────────────

if (!fs.existsSync(SETTINGS_PATH)) {
  console.log('No .claude/settings.json found — skipping hook removal.');
} else {
  let settings;
  try {
    settings = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
  } catch (e) {
    console.error(`Error: ${SETTINGS_PATH} is not valid JSON.`);
    process.exit(1);
  }

  if (settings.hooks?.UserPromptSubmit) {
    const before = settings.hooks.UserPromptSubmit.length;
    settings.hooks.UserPromptSubmit = settings.hooks.UserPromptSubmit.filter(
      entry => !JSON.stringify(entry).includes('odoo-dev-inject')
    );
    if (settings.hooks.UserPromptSubmit.length !== before) {
      if (settings.hooks.UserPromptSubmit.length === 0) delete settings.hooks.UserPromptSubmit;
      if (Object.keys(settings.hooks).length === 0) delete settings.hooks;
      fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2) + '\n');
      console.log(`[1/2] Hook removed    → ${SETTINGS_PATH}`);
      changed = true;
    } else {
      console.log('[1/2] No odoo-dev hook found in settings.json — skipping.');
    }
  } else {
    console.log('[1/2] No odoo-dev hook found in settings.json — skipping.');
  }
}

// ── 2. Remove section from CLAUDE.md ─────────────────────────────────────────

if (!fs.existsSync(CLAUDE_MD_PATH)) {
  console.log('[2/2] No CLAUDE.md found — skipping.');
} else {
  let claudeMd = fs.readFileSync(CLAUDE_MD_PATH, 'utf8');
  const startIdx = claudeMd.indexOf(MARKER_START);
  const endIdx = claudeMd.indexOf(MARKER_END);

  if (startIdx !== -1 && endIdx !== -1) {
    const before = claudeMd.slice(0, startIdx).trimEnd();
    const after = claudeMd.slice(endIdx + MARKER_END.length).trimStart();
    claudeMd = before + (before && after ? '\n\n' : '') + after;

    if (claudeMd.trim() === '') {
      fs.unlinkSync(CLAUDE_MD_PATH);
      console.log(`[2/2] CLAUDE.md removed (was empty after removal)`);
    } else {
      fs.writeFileSync(CLAUDE_MD_PATH, claudeMd + '\n');
      console.log(`[2/2] Rules removed   → ${CLAUDE_MD_PATH}`);
    }
    changed = true;
  } else {
    console.log('[2/2] No odoo-dev section found in CLAUDE.md — skipping.');
  }
}

if (!changed) {
  console.log('\nNothing to remove — odoo-dev was not installed in this project.');
} else {
  console.log('\nodoo-dev uninstalled. Changes take effect in the next Claude Code session.');
}
