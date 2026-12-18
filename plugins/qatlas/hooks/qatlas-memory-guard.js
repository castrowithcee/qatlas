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
const { hookRoot } = require('../scripts/runtime/project-root.js');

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
  const root = hookRoot(payload);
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
