#!/usr/bin/env node
'use strict';
// PreToolUse guard — blocks Write, Edit, and destructive Bash on Odoo standard/enterprise source.
// Fires before every Write, Edit, or Bash tool call in projects where odoo-dev is installed.
// Protected paths are stored by install.js in .claude/odoo-protected-paths.json.
// Fallback: reads STANDARD: and ENTERPRISE: lines from project CLAUDE.md.

const fs   = require('fs');
const path = require('path');

let raw = '';
process.stdin.on('data', chunk => { raw += chunk; });
process.stdin.on('end', () => {
  try {
    const event     = JSON.parse(raw);
    const toolName  = event.tool_name  || '';
    const toolInput = event.tool_input || {};

    if (toolName === 'Write' || toolName === 'Edit') {
      checkFilePath(toolInput.file_path || '', toolName);
    } else if (toolName === 'Bash') {
      checkBashCommand(toolInput.command || '');
    } else {
      process.exit(0);
    }
  } catch (_) {
    process.exit(0);
  }
});

function checkFilePath(filePath, toolName) {
  if (!filePath || !path.isAbsolute(filePath)) process.exit(0);
  const normalised = filePath.replace(/\/+/g, '/');
  const guarded    = loadProtectedPaths();
  for (const guardPath of guarded) {
    if (normalised.startsWith(guardPath)) {
      block(filePath, guardPath, toolName + ' Blocked');
    }
  }
  process.exit(0);
}

function checkBashCommand(command) {
  if (!command) process.exit(0);
  const guarded = loadProtectedPaths();
  if (!guarded.length) process.exit(0);

  if (!guarded.some(g => command.includes(g))) process.exit(0);

  if (isWriteOnGuarded(command, guarded)) {
    const snippet = command.slice(0, 52).replace(/\n/g, ' ').padEnd(52);
    block(snippet, '(write to guarded Odoo path detected)', 'Bash Blocked');
  }
  process.exit(0);
}

function isWriteOnGuarded(command, guarded) {
  // sed -i / sed --in-place edits files in-place (covers -i, -ni, -Ei, -ri, etc.)
  if (/\bsed\b[^|&;]*(-[a-zA-Z]*i\b|--in-place)/.test(command)) return true;
  // patch applies diffs to files
  if (/\bpatch\b/.test(command)) return true;
  // chmod / chown / truncate modify file metadata or content
  if (/\b(chmod|chown|truncate)\b/.test(command)) return true;
  // tee only dangerous when it writes to a guarded path (handles tee -a, tee --append, etc.)
  if (/\btee\b/.test(command)) {
    const afterTee = command.slice(command.search(/\btee\b/));
    const pathMatches = afterTee.match(/(?:^|\s)(\/[^\s"';)]+)/g) || [];
    if (pathMatches.map(p => p.trim()).some(p => guarded.some(g => p.startsWith(g)))) return true;
  }
  // rm targeting a guarded path
  if (/\brm\b/.test(command)) {
    const tokens = command.split(/\s+/).filter(t => path.isAbsolute(t));
    if (tokens.some(t => guarded.some(g => t.startsWith(g)))) return true;
  }
  // redirect destination is a guarded path — checks ALL redirects, not just the first
  for (const redirM of command.matchAll(/>{1,2}\s*["']?(\S+)/g)) {
    const dest = redirM[1].replace(/["';)]/g, '');
    if (path.isAbsolute(dest) && guarded.some(g => dest.startsWith(g))) return true;
  }
  return false;
}

function block(target, guard, action) {
  const t = String(target).slice(0, 52).padEnd(52);
  const g = String(guard).slice(0, 52).padEnd(52);
  const a = ('ODOO-DEV GUARD — ' + action).slice(0, 58).padEnd(58);
  const msg = [
    '',
    '╔' + '═'.repeat(60) + '╗',
    `║  ${a}  ║`,
    '╠' + '═'.repeat(60) + '╣',
    `║  Target: ${t} ║`,
    `║  Guard : ${g} ║`,
    '╠' + '═'.repeat(60) + '╣',
    '║  Standard Odoo source is READ ONLY.                        ║',
    '║  All customization must use _inherit in a custom module.    ║',
    '╚' + '═'.repeat(60) + '╝',
    '',
  ].join('\n');
  process.stderr.write(msg);
  process.exit(1);
}

function loadProtectedPaths() {
  const root = findProjectRoot();
  if (!root) return [];

  const stored = path.join(root, '.claude', 'odoo-protected-paths.json');
  if (fs.existsSync(stored)) {
    try {
      const data = JSON.parse(fs.readFileSync(stored, 'utf8'));
      if (Array.isArray(data)) return data.filter(Boolean).map(normalise);
    } catch (_) {}
  }

  const cm = path.join(root, 'CLAUDE.md');
  if (!fs.existsSync(cm)) return [];
  try {
    const text  = fs.readFileSync(cm, 'utf8');
    const paths = [];
    const std   = text.match(/^STANDARD:\s+(.+)$/m);
    if (std) paths.push(std[1].trim());
    const ent   = text.match(/^ENTERPRISE:\s+(.+)$/m);
    if (ent && !/not (present|detected)|Community/i.test(ent[1])) paths.push(ent[1].trim());
    return paths.filter(p => path.isAbsolute(p)).map(normalise);
  } catch (_) {
    return [];
  }
}

function normalise(p) {
  return p.replace(/\/+/g, '/').replace(/\/?$/, '/');
}

function findProjectRoot() {
  let dir = process.cwd();
  for (let i = 0; i < 10; i++) {
    if (fs.existsSync(path.join(dir, 'CLAUDE.md')) ||
        fs.existsSync(path.join(dir, '.claude', 'settings.json'))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}
