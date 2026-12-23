#!/usr/bin/env node
'use strict';

// Exchanges the commits of the user library ~/qatlas/ with its upstream (library.sync) and keeps the access of the
// hosts to its skills up to date (library.skills). Both are off by default; skills that no host reaches because of
// that are reported once per device.
//
// start  SessionStart, in the background: fetch, merge, push what is left, then sync the skills.
// stop   Stop, in the background: push what is new, without any network access when nothing is.
// notes  UserPromptSubmit: hands the agent what start and stop found, each finding once.
// --approve <commit>  records that the user agrees to push the personal data up to that commit.
//
// A conflict is found without touching a file, and there is never a push with force.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { LIBRARY, STATE, commit, freeRepo, git, locked, out } = require('./qatlas-library-commit.js');
const { readConfig } = require('../scripts/runtime/config-loader.js');
const { scanRange } = require('../scripts/qatlas-protection-check.js');

const LOCK = path.join(STATE, 'library-sync.lock');
const LOCK_AGE = 300000;
const SEEN = path.join(STATE, 'library-sync.json');
const NOTES = path.join(STATE, 'library-sync-notes');
const APPROVED = path.join(STATE, 'library-sync-approved');
const REFERENCE = path.resolve(__dirname, '..', 'skills', 'qatlas-core-config', 'references', 'library-sync.md')
  .split(path.sep).join('/');
const NETWORK_MS = 20000;
const COMMIT_WAIT_MS = 10000;
// An offline device is normal for a while; after a day somebody should know.
const FAILING_MS = 24 * 60 * 60 * 1000;
// What a session has loaded from the library at its start.
const LOADED = ['AGENTS.qatlas.md', 'memory/MEMORY.md'];

const readJson = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch { return {}; } };
const failingSince = () => readJson(SEEN).failing;
// Read anew each time, as an approval may come in while a sync is running.
function keep(key, value) {
  const seen = readJson(SEEN);
  if (seen[key] === value) return false;
  if (value === undefined) delete seen[key];
  else seen[key] = value;
  fs.mkdirSync(STATE, { recursive: true });
  fs.writeFileSync(SEEN, JSON.stringify(seen) + '\n');
  return true;
}
// One note per finding: it comes again only after it was settled or when it changes.
function note(kind, text, mark = text) {
  const hash = crypto.createHash('sha1').update(mark).digest('hex');
  if (keep(kind, hash)) fs.appendFileSync(NOTES, JSON.stringify(text) + '\n');
}
const settle = kind => keep(kind, undefined);

// Nothing may ask for a password: no terminal, no window and no helper of an editor.
function network(args) {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', SSH_ASKPASS_REQUIRE: 'never' };
  for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_ASKPASS', 'SSH_ASKPASS']) delete env[name];
  if (!env.GIT_SSH_COMMAND && !env.GIT_SSH && !out(['config', 'core.sshCommand'])) {
    env.GIT_SSH_COMMAND = 'ssh -o BatchMode=yes -o ConnectTimeout=10';
  }
  return git(['-c', 'core.askPass=', ...args], { env, timeout: NETWORK_MS, stdio: ['ignore', 'pipe', 'pipe'] });
}

const reason = result => (result.stderr || result.stdout || 'no answer in time').trim().split('\n').slice(0, 3).join(' ');

// The configured upstream, also one whose branch does not exist at the remote yet; null without one.
function upstream() {
  const head = out(['symbolic-ref', '-q', 'HEAD']);
  const [remote, branch, ref] = (head && out(['for-each-ref', '--format=%(upstream:remotename) %(upstream:remoteref) %(upstream)', head]) || '').split(' ');
  return remote && remote !== '.' && branch && ref ? { remote, branch, ref } : null;
}

const commitOf = name => out(['rev-parse', '-q', '--verify', name + '^{commit}']);
const ahead = up => (commitOf(up.ref) ? [up.ref + '..HEAD'] : ['HEAD']);
const hasNew = up => Number(out(['rev-list', '--count', ...ahead(up)]) || 0) > 0;

function fetch(up) {
  const result = network(['fetch', '-q', '--no-tags', up.remote]);
  if (result.status === 0) { keep('failing', undefined); settle('fetch'); return true; }
  if (!failingSince()) keep('failing', Date.now());
  else if (Date.now() - failingSince() > FAILING_MS) {
    note('fetch', 'The library has not been synced for more than a day: ' + reason(result), 'fetch');
  }
  return false;
}

// Runs inside the lock of the commit hook, so that no commit of a parallel session comes in between.
function merge(up) {
  const theirs = commitOf(up.ref);
  if (!theirs || git(['merge-base', '--is-ancestor', theirs, 'HEAD']).status === 0) { settle('merge'); return; }
  if (!out(['merge-base', 'HEAD', theirs])) {
    note('merge', 'The library and its remote have no common history, so nothing was merged.', theirs);
    return;
  }
  const probe = git(['merge-tree', '--write-tree', '--name-only', '--no-messages', 'HEAD', theirs]);
  if (probe.status === 1) {
    const files = probe.stdout.trim().split('\n').slice(1);
    note('merge', 'The library and its remote changed the same places, so nothing was merged and the local state is '
      + 'untouched: ' + files.join(', ') + '.', theirs);
    return;
  }
  if (probe.status !== 0) {
    note('merge', 'The library could not be merged with its remote: ' + reason(probe) + ' Git 2.38 or newer is needed.', 'git');
    return;
  }
  // Somebody has staged something or is merging; the next session start tries again.
  if (!freeRepo()) return;
  const before = commitOf('HEAD');
  const result = git(['-c', 'commit.gpgsign=false', 'merge', '-q', '--ff', '--commit', '--no-squash', '--no-autostash', '--no-edit', theirs]);
  if (result.status !== 0) {
    if (commitOf('MERGE_HEAD')) git(['merge', '--abort']);
    note('merge', 'The library could not be merged with its remote: ' + reason(result), theirs);
    return;
  }
  settle('merge');
  const loaded = out(['diff', '--name-only', before, 'HEAD', '--', ...LOADED]);
  if (loaded) {
    note('loaded', 'The library was updated from its remote after this session had loaded it. Read again: '
      + loaded.split('\n').map(name => '~/qatlas/' + name).join(', ') + '.', commitOf('HEAD'));
  }
}

// Whether the new commits may leave the device. The check covers each commit, before the first push the whole history.
function cleared(up, head) {
  const range = ahead(up);
  const state = readConfig(LIBRARY);
  if (!state.protectionValid) {
    note('push', 'The library is not pushed, as the configuration of the protection check is invalid.');
    return false;
  }
  const { secrets, 'personal-data': personal } = state.config.protection;
  const some = found => found.slice(0, 10).join(', ') + (found.length > 10 ? ' and ' + (found.length - 10) + ' more' : '');
  if (secrets !== 'allow') {
    const found = scanRange(LIBRARY, range, 'secrets');
    if (found.length) {
      note('push', 'The library is not pushed, as its new commits hold secrets: ' + some(found) + '.', 'secrets ' + found.join());
      return false;
    }
  }
  if (personal !== 'allow') {
    let approved = null;
    try { approved = personal !== 'block' && commitOf(fs.readFileSync(APPROVED, 'utf8').trim()); } catch { /* none yet */ }
    const found = scanRange(LIBRARY, approved ? [...range, '^' + approved] : range, 'personal');
    if (found.length && personal === 'warn') {
      note('warn', 'The library is pushed with personal data in its new commits: ' + some(found) + '. Tell the user.');
    } else if (found.length) {
      note('push', 'The library is not pushed, as its new commits hold personal data: ' + some(found) + '. '
        + (personal === 'ask' ? 'Ask the user whether it may go to the remote. Commit to approve: ' + head + '.'
          : 'The level block forbids it.'), 'personal ' + found.join());
      return false;
    }
  }
  return true;
}

// Pushes exactly the commit that was checked. rejected: the remote has moved on.
function push(up) {
  if (!hasNew(up)) { settle('push'); return 'done'; }
  const head = commitOf('HEAD');
  let free = false;
  try { free = cleared(up, head); } catch (error) {
    note('push', 'The library is not pushed, as its new commits could not be checked. Git 2.38 or newer is needed: '
      + String(error.message).split('\n')[0], 'check');
  }
  if (!free) return 'held';
  const result = network(['push', '-q', '--no-follow-tags', up.remote, head + ':' + up.branch]);
  if (result.status === 0) { settle('push'); return 'done'; }
  if (/\[rejected\]/.test(result.stderr || '')) return 'rejected';
  // Without an answer the network is the likely cause, which the next fetch reports.
  if (result.status !== null && !failingSince()) note('push', 'The library could not be pushed: ' + reason(result), 'push');
  return 'failed';
}

// The commit hook may hold its lock at the same moment.
function whenFree(action) {
  for (const end = Date.now() + COMMIT_WAIT_MS; Date.now() < end;) {
    if (locked(() => { action(); return true; })) return true;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
  return false;
}

function exchange(event, { commit: commits, sync }) {
  if (sync === 'off' || !fs.existsSync(path.join(LIBRARY, '.git'))) return;
  // Both hooks start together, so the last changes may not be committed yet. Their notes are left to the other hook.
  if (!whenFree(() => { if (commits) commit(); })) return;
  const up = upstream();
  if (!up) return;
  const pull = () => fetch(up) && whenFree(() => merge(up));
  if (sync === 'read') {
    if (event === 'start') pull();
    if (hasNew(up)) {
      note('read', 'This device only reads the library. Its own commits stay here and reach no other device. Tell the user.');
    } else settle('read');
    return;
  }
  if (event === 'start' && !pull()) return;
  if (push(up) === 'rejected' && pull()) push(up);
}

function skills({ enable }) {
  const { syncLibrary } = require('../scripts/qatlas-skill.js');
  if (!enable) {
    if (readJson(SEEN).access) return;
    const { done, problems } = syncLibrary({ write: false });
    if (done.length + problems.length) {
      note('access', 'The hosts on this device do not reach every skill under ~/qatlas/skills/ in its current state, as '
        + 'the access is not switched on. Ask the user whether to set it up. This comes only once per device.');
    }
    return;
  }
  // Whoever had it on knows it: switching it off later is no reason for a note.
  keep('access', 'on');
  const { problems } = syncLibrary();
  if (problems.length) note('skills', 'Not every skill of the library has its access on this device:\n' + problems.join('\n'));
  else settle('skills');
}

// Each note reaches one session: whoever renames the file first has it.
function notes() {
  const payload = JSON.parse(fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, ''));
  if (!fs.existsSync(NOTES) || payload.agent_id) return;
  const mine = NOTES + '-' + process.pid;
  fs.renameSync(NOTES, mine);
  const lines = fs.readFileSync(mine, 'utf8').trim().split('\n').map(line => JSON.parse(line));
  fs.rmSync(mine);
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit',
    additionalContext: 'QATLAS LIBRARY: ' + lines.join('\n') + '\nProcedure: ' + REFERENCE } }));
}

function approve(name) {
  const full = name && commitOf(name);
  if (!full || git(['merge-base', '--is-ancestor', full, 'HEAD']).status !== 0) {
    process.stderr.write((name || '(missing)') + ' is no commit of the library.\n');
    return 1;
  }
  fs.mkdirSync(STATE, { recursive: true });
  fs.writeFileSync(APPROVED, full + '\n');
  settle('push');
  process.stdout.write('Approved up to ' + full + '; the next push takes it along.\n');
  return 0;
}

function main(event, value) {
  if (event === '--approve') return approve(value);
  if (event === 'notes') { notes(); return 0; }
  const { library } = readConfig();
  if (library.sync === 'off' && !(event === 'start' && fs.existsSync(path.join(LIBRARY, 'skills')))) return 0;
  locked(() => {
    try { exchange(event, library); } finally { if (event === 'start') skills(library.skills); }
    return true;
  }, LOCK, LOCK_AGE);
  return 0;
}

let code = 0;
try { code = main(...process.argv.slice(2)); } catch { /* a failed sync never disturbs the session; the next one tries again */ }
process.exit(code);
