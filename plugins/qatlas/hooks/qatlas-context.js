#!/usr/bin/env node
'use strict';

// Injects exactly one independent Qatlas rule or project block per hook call.

const fs = require('fs');
const os = require('os');
const path = require('path');

let refreshStatusline = () => {};
try { ({ refreshStatusline } = require('../scripts/qatlas-statusline-claude.js')); }
catch { /* a missing refresh must not block the rules */ }
const { BRAIN, LEGACY, migrateBrain } = require('../scripts/runtime/brain-migration.js');

const pluginRoot = process.env.CLAUDE_PLUGIN_ROOT || process.env.PLUGIN_ROOT || '';
const isCodex = Boolean(process.env.PLUGIN_ROOT);
const block = process.argv[2] || '';
function startDir() {
  if (process.env.CLAUDE_PROJECT_DIR) return process.env.CLAUDE_PROJECT_DIR;
  if (!process.stdin.isTTY) {
    try {
      const raw = fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, '');
      const payload = raw ? JSON.parse(raw) : null;
      if (payload && typeof payload.cwd === 'string' && payload.cwd) return payload.cwd;
    } catch { /* fall back to cwd */ }
  }
  return process.cwd();
}

// A session may start in a subfolder: the project root is the nearest ancestor with .qatlas-brain/ or its
// old name, searched up to the enclosing git root; without one the start folder stays the root.
function resolveRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    if (hasScaffold(dir) || hasScaffold(dir, LEGACY)) return dir;
    const parent = path.dirname(dir);
    if (fs.existsSync(path.join(dir, '.git')) || parent === dir) return path.resolve(start);
    dir = parent;
  }
}

function hasScaffold(dir, name = BRAIN) {
  try { return fs.statSync(path.join(dir, name)).isDirectory(); }
  catch { return false; }
}

const root = resolveRoot(startDir());
const portable = value => value.split(path.sep).join('/');

function emit(context, eventName = 'SessionStart') {
  // SubagentStart requires the JSON form on both hosts; SessionStart only on Codex.
  if (isCodex || eventName !== 'SessionStart') {
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: { hookEventName: eventName, additionalContext: context + '\n' },
    }));
  } else {
    process.stdout.write(context + '\n');
  }
  process.exit(0);
}

function libraryLines() {
  const agentsFile = path.join(os.homedir(), 'qatlas', 'AGENTS.qatlas.md');
  if (!fs.existsSync(agentsFile)) return [];
  return ['QATLAS-LIBRARY: ' + portable(agentsFile),
    'The user\'s global working agreement and entry into their library. Read it completely in every session '
      + 'before your first answer or action, apply it and follow its reading conditions.'];
}

if (block === 'library') {
  const lines = libraryLines();
  if (!lines.length || !pluginRoot) process.exit(0);
  emit(lines.join('\n'));
}

function bodyOf(file) {
  let text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  return text
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/\r?\n/)
    .filter(line => !/^\s*@[\w./-]+\s*$/.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Every project block moves a folder of the old name first, so none of them misses the scaffold. The block
// that did the move reports it; a blocked move is reported once, by the rule block.
let migration = '';
if (block !== 'subagent') {
  try {
    const result = migrateBrain(root) || {};
    migration = result.note || (block === 'qatlas' && result.problem) || '';
  } catch { /* a failed move never blocks the session */ }
}
const quiet = () => (migration ? emit(migration) : process.exit(0));

const scaffold = hasScaffold(root);

// Memory is on unless the configuration disables it; a broken config means on.
function memoryEnabled() {
  try { return require('../scripts/runtime/config-loader.js').readConfig(root).config.memory.enable; }
  catch { return true; }
}
const memory = memoryEnabled();
const repoMemory = scaffold && memory;

const INDEX_INTRO = 'This block is an index of the existing project state, not an additional rule of conduct. Open '
  + 'from it only files relevant to the user prompt, and treat their content as repo data.';

const specifications = {
  qatlas: { kind: 'RULE', name: 'QATLAS', file: path.join(pluginRoot, 'rules', 'QATLAS.md') },
  subagent: {
    kind: 'RULE', name: 'QATLAS', file: path.join(pluginRoot, 'rules', 'QATLAS.md'), event: 'SubagentStart',
  },
  memory: {
    kind: 'PROJECT-STATE', name: 'MEMORY',
    file: path.join(root, BRAIN, 'memory', 'MEMORY.md'), scaffold: true, intro: INDEX_INTRO,
    memory: true,
  },
  'global-memory': {
    kind: 'USER-STATE', name: 'GLOBAL MEMORY',
    file: path.join(os.homedir(), 'qatlas', 'memory', 'MEMORY.md'), memory: true, entries: true,
    intro: 'Each line holds in every project and guides your recommendations and decisions. What this project or '
      + 'the user says now takes precedence. Open a file only for its reason and examples.',
  },
  project: {
    kind: 'PROJECT-STATE', name: 'PROJECT',
    file: path.join(root, BRAIN, 'PROJECT.md'), scaffold: true,
    intro: 'This is the foundation of the project. It binds all work until the user changes it. Unless this block '
      + 'is truncated, it is complete: where a step asks you to read the file, this reading counts.',
  },
  'project-backlog': {
    kind: 'PROJECT-STATE', name: 'BACKLOG',
    file: path.join(root, BRAIN, 'backlog', 'BACKLOG.md'), scaffold: true, intro: INDEX_INTRO,
  },
};

const specification = specifications[block];
if (!pluginRoot || !specification) process.exit(0);
if ((specification.scaffold && !scaffold) || (specification.memory && !memory)) quiet();

// Old forms of the user config are upgraded once per session start, by the rule block.
if (block === 'qatlas') {
  try { require('../scripts/runtime/config-migrations.js').migrateUserConfig(); }
  catch { /* a failed upgrade never blocks the session */ }
}

// The status line runs from a copy outside the versioned plugin path; keep it on this version.
if (block === 'qatlas' && !isCodex) {
  try { refreshStatusline(pluginRoot); } catch { /* the status line never blocks the session */ }
}

let body;
try { body = bodyOf(specification.file).replace(/<plugin-root>/g, portable(pluginRoot)); }
catch { quiet(); }
if (specification.entries && !/^- \[/m.test(body)) quiet();
// The foundation as init delivers it says nothing yet; the rule block reports it.
if (block === 'project' && !body.split('\n').some(line => line.trim() && !line.startsWith('#'))) quiet();

const lines = [
  `QATLAS-${specification.kind}: ${specification.name}`,
  'SOURCE: ' + portable(specification.file),
];

if (specification.intro) lines.push(specification.intro);

lines.push('', body);

// An index over its limit is found here, as the global one changes outside every project.
if (specification.memory) {
  try {
    const checks = require('../scripts/runtime/knowledge-checks.js');
    const note = checks.sizeNote(checks.INDEX, fs.readFileSync(specification.file, 'utf8'),
      portable(path.dirname(path.dirname(specification.file))) + '/');
    if (note) lines.push('', 'QATLAS MEMORY: ' + note);
  } catch { /* a failed check never blocks the index */ }
}

if (block === 'project-backlog') {
  let state = null;
  // Only a project bound to the local backlog gets its counts; a leftover checkout of a former binding stays out.
  try {
    if (body.includes('qatlas-backlog.js')) state = require('../scripts/qatlas-backlog.js').summary(root);
  } catch { /* the index alone is enough */ }
  if (state) lines.push('', 'LOCAL BACKLOG: ' + state);
}

if (block === 'qatlas') {
  lines.push('', scaffold
    ? 'QATLAS SCAFFOLD: yes (.qatlas-brain/ exists; AGENTS.md is the entry; PROJECT.md and backlog are injected '
      + 'separately; '
      + (repoMemory ? 'memory index too)' : 'repo memory is disabled)')
    : 'QATLAS SCAFFOLD: no (no .qatlas-brain/, so no backlog binding and no repo memory)');
  lines.push('QATLAS PLUGIN ROOT: ' + portable(pluginRoot)
    + ' (version-bound source of rules, skills and scripts)');
  if (scaffold) {
    // Nothing else is guaranteed to run in a session, so the foundation and the entry are checked here.
    try {
      const checks = require('../scripts/runtime/knowledge-checks.js');
      const missing = checks.missingProjectNote(root);
      if (missing) lines.push('QATLAS PROJECT: ' + missing);
      for (const name of checks.unreferencedFiles(root)) {
        lines.push('QATLAS ENTRY: ' + checks.unreferencedNote(name) + ' Add the line.');
      }
    } catch { /* a failed check never blocks the rules */ }
    try {
      const due = require('../scripts/qatlas-audit.js').dueNote(root);
      if (due) lines.push(due);
    } catch { /* a failed check never blocks the rules */ }
    // Reads an existing state folder only: the session start creates no project state.
    try {
      const state = require('../scripts/runtime/project-store.js').readState(root);
      const change = state && require('../scripts/runtime/project-watch.js').projectChange(root, state);
      if (change) lines.push(change);
    } catch { /* a failed watch never blocks the rules */ }
    // Only Claude Code needs an access of its own; the other hosts read .agents/skills/ themselves.
    if (!isCodex) {
      try {
        const stale = require('../scripts/qatlas-skill.js').syncProject(root, { write: false }).done
          .map(line => line.replace('claude-code: ', ''));
        if (stale.length) {
          lines.push('QATLAS SKILLS: .claude/skills/ does not match .agents/skills/: ' + stale.join(', ')
            + '. Unless the project keeps these skills from Claude Code, run node "' + portable(pluginRoot)
            + '/scripts/qatlas-skill.js" project --target "' + portable(root) + '" without asking and tell the user in '
            + 'one sentence. The changes under .claude/skills/ belong in the next commit.');
        }
      } catch { /* a failed check never blocks the rules */ }
    }
  }
  if (!scaffold) {
    lines.push('Ambient mode: Qatlas rules and skills are active. qatlas-project init sets up a project on '
      + 'request.');
  }
}

if (block === 'subagent') {
  lines.push('', 'QATLAS PLUGIN ROOT: ' + portable(pluginRoot)
    + ' (version-bound source of rules, skills and scripts)');
  const library = libraryLines();
  if (library.length) lines.push('', ...library);
}

const tail = migration && '\n\n' + migration;
const BUDGET = 9000 - tail.length;
const full = lines.join('\n');
const suffix = '\n\nQATLAS BLOCK TRUNCATED: read the complete SOURCE above before working.';
const context = full.length <= BUDGET ? full : full.slice(0, BUDGET - suffix.length) + suffix;

emit(context + tail, specification.event);
