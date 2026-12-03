#!/usr/bin/env node
'use strict';

// PreToolUse before a file write: in a project with repo memory, denies a write into the host-local memory of
// Claude Code and names the repo memory instead. Every other call passes.
//
// Only file tools carry a path. A write through the shell and the Codex memory pipeline, which runs outside
// of tool calls, are not seen here.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { BRAIN } = require('../scripts/runtime/brain-migration.js');

const hasBrain = dir => { try { return fs.statSync(path.join(dir, BRAIN)).isDirectory(); } catch { return false; } };

// Nearest ancestor with .qatlas-brain/, up to the enclosing git root; null without one.
function projectRoot(start) {
  for (let dir = path.resolve(start), parent = null; dir !== parent; parent = dir, dir = path.dirname(dir)) {
    if (hasBrain(dir)) return dir;
    if (fs.existsSync(path.join(dir, '.git'))) return null;
  }
  return null;
}

// <config dir>/projects/<project>/memory/..., the documented place of Claude Code auto memory.
function isHostMemory(file) {
  const base = path.resolve(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects');
  const relative = path.relative(base, path.resolve(file));
  // On Windows a file on another drive comes back absolute.
  if (path.isAbsolute(relative)) return false;
  const parts = relative.split(path.sep);
  return parts.length >= 3 && parts[0] !== '..' && parts[1] === 'memory';
}

function main() {
  let payload;
  try { payload = JSON.parse(fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, '')); } catch { return; }
  const file = payload && payload.tool_input && payload.tool_input.file_path;
  if (typeof file !== 'string' || !file || !isHostMemory(file)) return;
  // A session that moved into a nested repo without a knowledge space still belongs to its project.
  const starts = [payload.cwd, process.env.CLAUDE_PROJECT_DIR, process.cwd()];
  const root = starts.filter(dir => typeof dir === 'string' && dir).map(projectRoot).find(Boolean);
  if (!root) return;
  // A broken config means on, as at the session start.
  try { if (!require('../scripts/runtime/config-loader.js').readConfig(root).config.memory.enable) return; }
  catch { /* on */ }
  const target = path.join(root, BRAIN, 'memory').split(path.sep).join('/');
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: 'QATLAS MEMORY: This project keeps memory in the repo, so nothing is written to '
        + 'the host-local memory. Write the same content as ' + target + '/memory-<slug>.md with Qatlas '
        + 'frontmatter (description, edit: shared) and add its line to ' + target + '/MEMORY.md.',
    },
  }));
}

try { main(); } catch { /* a failed guard never blocks a write */ }
