#!/usr/bin/env node
'use strict';

// Stop and SessionStart: commits what changed in the user library ~/qatlas/, so that every earlier state can be
// recovered. The session start picks up what a stopped session or the user left. Local only, never a push;
// qatlas-library-sync.js exchanges the commits with a remote.
//
// It stays away from a library inside a larger repo, a running merge or rebase, a detached HEAD and changes
// somebody has staged. The commit is built in an index of its own, so a hook the host stops halfway leaves
// nothing staged behind.

const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { readConfig } = require('../scripts/runtime/config-loader.js');

const LIBRARY = path.join(os.homedir(), 'qatlas');
const STATE = path.join(os.homedir(), '.qatlas', 'state');
const LOCK = path.join(STATE, 'library-commit.lock');
const NOTICED = path.join(STATE, 'library-commit');
const CHECK = path.resolve(__dirname, '..', 'scripts', 'qatlas-protection-check.js');
// Raw material never becomes history, and a large file would stay in it for good.
const ZONES = /^zone-(?:import|export)\//;
const MAX_BYTES = 10 * 1024 * 1024;
const LOCK_AGE = 60000;

const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LITERAL_PATHSPECS: '1' };
for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete env[name];
const git = (args, options = {}) => spawnSync('git', ['-C', LIBRARY, ...args],
  { encoding: 'utf8', env, timeout: 8000, ...options });
const out = args => { const result = git(args); return result.status === 0 ? result.stdout.trim() : null; };
const real = file => { try { return fs.realpathSync(file); } catch { return null; } };

// The git folder of a library that is free for an automatic commit, or null.
function freeRepo() {
  const top = out(['rev-parse', '--show-toplevel']);
  if (!top || real(top) !== real(LIBRARY)) return null;
  const dir = out(['rev-parse', '--absolute-git-dir']);
  const busy = ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'BISECT_LOG', 'rebase-merge', 'rebase-apply', 'index.lock'];
  if (!dir || busy.some(name => fs.existsSync(path.join(dir, name)))) return null;
  if (out(['symbolic-ref', '-q', 'HEAD']) === null) return null;
  return git(['diff', '--cached', '--quiet']).status === 0 ? dir : null;
}

// Changed files as { state, file }, and the ones that are too large.
function changes() {
  const status = git(['status', '--porcelain', '-z', '--no-renames', '--untracked-files=all']);
  if (status.status !== 0) return { files: [], large: [] };
  const files = [];
  const large = [];
  for (const entry of status.stdout.split('\0').filter(Boolean)) {
    const file = entry.slice(3);
    // A trailing slash marks a repo of its own inside the library.
    if (ZONES.test(file) || file.endsWith('/')) continue;
    let size = 0;
    try { size = fs.lstatSync(path.join(LIBRARY, file)).size; } catch { /* deleted */ }
    if (size > MAX_BYTES) large.push(file);
    else files.push({ state: entry.startsWith('??') ? 'neu' : entry[1] === 'D' ? 'entfernt' : 'geändert', file });
  }
  return { files, large };
}

function message(files) {
  const line = ({ file, state }) => file + ' ' + state;
  if (files.length === 1) return 'Library: ' + line(files[0]);
  const shown = files.slice(0, 20).map(entry => '- ' + line(entry));
  if (files.length > 20) shown.push('- und ' + (files.length - 20) + ' weitere');
  return 'Library: ' + files.length + ' Dateien geändert\n\n' + shown.join('\n');
}

// Returns the notes for the user: what is left uncommitted and why.
function commit() {
  const gitDir = freeRepo();
  if (!gitDir) return [];
  const { files, large } = changes();
  const notes = large.map(file => '~/qatlas/' + file + ' is larger than 10 MB and stays out of the history. Move it '
    + 'elsewhere or list it in ~/qatlas/.gitignore.');
  if (!files.length) return notes;
  if (['user.name', 'user.email'].some(key => !out(['config', key]))) {
    return [...notes, 'Changes in ~/qatlas/ are not committed, as git has no user.name and user.email.'];
  }

  const index = path.join(gitDir, 'qatlas-index-' + process.pid);
  const own = { env: { ...env, GIT_INDEX_FILE: index } };
  const checkEnv = { ...own.env };
  delete checkEnv.GIT_LITERAL_PATHSPECS;
  try {
    if (fs.existsSync(path.join(gitDir, 'index'))) fs.copyFileSync(path.join(gitDir, 'index'), index);
    const added = git(['add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'],
      { ...own, input: files.map(entry => entry.file).join('\0') });
    if (added.status !== 0) return notes;
    const check = spawnSync(process.execPath, [CHECK, '--target', LIBRARY], { encoding: 'utf8', timeout: 15000, env: checkEnv });
    // 2 asks about personal data, which may stay in a local history of the user's own notes.
    if (check.status !== 0 && check.status !== 2) {
      return [...notes, 'Changes in ~/qatlas/ are not committed, as the protection check stopped them:\n'
        + (check.stdout || 'it did not finish.').trim()];
    }
    // A signature could wait for a passphrase nobody is there to type.
    const done = git(['-c', 'commit.gpgsign=false', 'commit', '-q', '-F', '-'], { ...own, input: message(files) });
    if (done.status === 0) git(['reset', '-q']);
    else notes.push('Changes in ~/qatlas/ are not committed: ' + (done.stderr || done.stdout || 'git commit failed.').trim());
    return notes;
  } finally {
    fs.rmSync(index, { force: true });
    fs.rmSync(index + '.lock', { force: true });
  }
}

// Parallel sessions end at the same time; one commits, the others leave the rest to their next turn.
function locked(action, lock = LOCK, age = LOCK_AGE) {
  fs.mkdirSync(STATE, { recursive: true });
  try { if (Date.now() - fs.statSync(lock).mtimeMs > age) fs.rmSync(lock); } catch { /* no lock */ }
  try { fs.closeSync(fs.openSync(lock, 'wx')); } catch { return null; }
  try { return action(); } finally { fs.rmSync(lock, { force: true }); }
}

// The same notes once, until they change or are settled.
function fresh(notes) {
  if (!notes.length) { fs.rmSync(NOTICED, { force: true }); return false; }
  const hash = crypto.createHash('sha1').update(notes.join('\n')).digest('hex');
  try { if (fs.readFileSync(NOTICED, 'utf8') === hash) return false; } catch { /* not noticed yet */ }
  fs.writeFileSync(NOTICED, hash);
  return true;
}

function main() {
  if (!fs.existsSync(path.join(LIBRARY, '.git')) || !readConfig().library.commit) return;
  const notes = locked(commit);
  // systemMessage reaches the user on both hosts and does not make the agent go on.
  if (notes && fresh(notes)) process.stdout.write(JSON.stringify({ systemMessage: 'Qatlas: ' + notes.join('\n') }));
}

module.exports = { LIBRARY, STATE, commit, freeRepo, git, locked, out };

if (require.main === module) {
  try { main(); } catch { /* a failed commit never disturbs the session; the next turn tries again */ }
  process.exit(0);
}
