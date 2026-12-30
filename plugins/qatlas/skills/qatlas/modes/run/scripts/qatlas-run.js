#!/usr/bin/env node
'use strict';

// File mailbox of a Qatlas run whose leads run as subagents of the supervisor's host session.
// They talk only through the JSON-lines log run/events.jsonl in the project state folder under
// ~/.qatlas/projects; `seq` is the line index, derived on read. A sender is a lead (--package) and has at most
// one open question until it picks up the answer by repeating the same call or logs done after the answer arrived.
// wait wakes the supervisor on question, done and disk, and a lead on the answer to its open question.
// Usage (--help shows it per command; an option the command does not know is refused):
//   qatlas-run.js begin --repo <root> [--limit <n|0>] [--discard | --takeover]
//     Resumes an unfinished run; --discard archives it and starts anew. Refuses to resume a run that another
//     session still controls: one that showed activity within the last 600 s; --takeover resumes it anyway.
//     A new run records --limit, the package limit of the whole run (0 for none); report shows it, null when
//     the call names none and the default applies.
//     In Claude Code, notice names an auto-compact window that is too low for leads.
//   qatlas-run.js pack --limit <n|0> (--group | --solo) <id:size[,id:size...]> ...
//     Distributes tasks over packages by size; reads and writes no run file. One --group per task or per set of
//     tasks that must stay together, in their order; --solo gives its tasks a package of their own, placed first.
//     A group with a task of size large goes to a package without one while a package is free; every other group
//     fills the first package with room.
//     Sizes: the keys of SIZE_POINTS. --limit is the highest number of packages to form, 0 for none.
//     Output: {"packages":[{"tasks","points"[,"sections"]}],"rest":[id,...]}; rest is what fits no package, in its
//     order. A package above PACKAGE_POINTS gets sections: its tasks in order, cut at task boundaries into runs
//     of at most PACKAGE_POINTS (a single larger task alone), one lead after another.
//   qatlas-run.js plan --repo <root> --package <package> --tasks <id,id,...>
//     Announces a package; a second plan announces the successor of a package that ended with a rest.
//   qatlas-run.js ask --repo <root> --package <package> --question <text> [--timeout <s>]
//     Waits 100 s for the answer unless --timeout says otherwise.
//   qatlas-run.js answer --repo <root> --package <package> --answer <text>
//   qatlas-run.js wait --repo <root> [--role supervisor] [--since <seq>] [--timeout <s>] [--min-free <GB>]
//     Both wait forms default to 3000 s; wait returns at once on an event, so only idle wakeups depend on it.
//     Output: {"events","cursor","timeout"}.
//   qatlas-run.js wait --repo <root> --package <package> [--timeout <s>]
//     Blocks a lead until its open question is answered or the timeout passes.
//     Output: {"answered","timeout"}; the answer itself is collected by repeating ask.
//   qatlas-run.js lock --repo <root> --package <package> --name <name> [--timeout <s>]
//     Queues the package for the lock <name> once and waits (default 3000 s) until it is first in the queue.
//     Output: {"locked":true} or, at the timeout, {"locked":false,"ahead"}; repeating the call keeps the place.
//     The first call that finds the package first logs locked, so lock, locked and unlock give wait and hold time.
//   qatlas-run.js unlock --repo <root> --package <package> --name <name>
//     Leaves the queue of <name>; done of a package leaves every queue it is in.
//   qatlas-run.js done --repo <root> --package <package> [--rest <id,id,...>] [--text <text>]
//   qatlas-run.js log --repo <root> --type <type> [--package <package>] [--task <id>] [--text <text>]
//     Types: LOG_TYPES, any other is refused.
//     Type integrated: a lead records a task it landed and closed; report counts it as integrated.
//     Type hinweis: a note from one lead to the others; only report --notes hinweis shows it.
//   qatlas-run.js report --repo <root> [--brief | --notes <type> [--since <seq>] | --closing]
//     --brief gives only ended, cursor, limit, maxConcurrentPackages, running and open, plus the two fields of a
//     reduced value.
//     --since gives only the notes from that log index on and adds the cursor for the next call.
//     --closing gives only the closing block that close stored, null before close.
//     Besides the log: limit of the run; maxConcurrentPackages, the packages that may work at the same time now
//     (run.max-packages-per-run of the user config for this project, else its default, cut to the share of
//     run.max-packages-total); only when the share is lower, ownMaxConcurrentPackages, the value of the config, and
//     otherRuns, the number of other active runs; and running, the packages without done since their last plan.
//   qatlas-run.js heartbeat --repo <root> [--timeout <s>]
//     Only waits (default 3000 s, like wait) and ends with {"heartbeat":true}; reads and writes no run file, so
//     it also works before begin and after end. Wakes a waiting supervisor before its prompt cache expires.
//   qatlas-run.js end --repo <root>
//   qatlas-run.js close --repo <root> [--text <text>] [--block <file>]
//     Supervisor: last call of an ended run. --block stores the closing block from a UTF-8 file in the log.
//     If ~/.qatlas/plugins/hooks/run-end.js exists, runs it once with node and one JSON line on stdin: {"event":"run-end","project","repo","text","duration","tasks","integrated",
//     "decisions","risks","drafts"}. The file is the switch; a failing or slow hook never fails close.
//     Output: {"closed":true,"hook":"none"|"ok"|"failed"|"skipped"[,"detail"]}; "skipped" on a repeated close.
//   qatlas-run.js cut --repo <root> [--code-repo <path>] --branch <branch> --base <ref> --method <merge|squash|rebase>
//     [--exception <reason>]
//     Cut check before the first push, --method is the merge form of the run (no default): squash needs exactly
//     one non-merge commit over the base, the other forms at least one; --exception accepts more for a justified
//     reason and echoes it.
//   qatlas-run.js stop-hook
//     Stop hook of the host, input on stdin (no --repo). Blocks a stop once while the run of this session is
//     not closed and no background work runs; allows it silently (exit 0) in every other case and on any error.
//   qatlas-run.js compact-hook
//     SessionStart hook for source compact, input on stdin (no --repo). For the session of a run that is not closed,
//     names the role files, the test strategy and the report call to read again; silent otherwise.
//   qatlas-run.js spawn-hook
//     PreToolUse hook of Claude Code for the Agent tool, input on stdin (no --repo). While the run of this
//     session is active and run.hosts.claude-code of the user config is valid, denies a subagent start whose
//     type, model and effort are not a combination listed there; allows it silently in every other case and
//     on any error.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { readState, ensureState, excludeLocal } = require('../../../../../scripts/runtime/project-store.js');
const { compactWindowNote } = require('../../../../../scripts/runtime/compact-window.js');
const cli = require('./cli-options.js');
const { packageShare } = require('./package-share.js');

const SIGNAL = new Set(['question', 'answer', 'picked']);
const SUPERVISOR_WAKES = new Set(['question', 'done', 'disk']);
const RESERVED = new Set([...SIGNAL, 'begin', 'resume', 'plan', 'done', 'disk', 'end', 'close', 'lock', 'locked', 'unlock']);
const LOG_TYPES = ['annahme', 'abweichung', 'risiko', 'erfasst', 'entscheiden', 'pruefen', 'umfang', 'werkzeug', 'regel', 'hinweis',
  'final', 'rerun', 'conflict', 'integrated'];
const LOCK_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const TASK_ID = /^[A-Za-z0-9#_][A-Za-z0-9#_-]*$/;
// Largest closing block close stores, so a run log stays readable in one pass.
const BLOCK_BYTES = 64000;
// Sizes of the backlog norm and what a package holds.
const SIZE_POINTS = { tiny: 1, small: 5, medium: 10, large: 25 };
// Former German names, which trackers may still carry.
const SIZE_ALIASES = { 'sehr-klein': 'tiny', klein: 'small', mittel: 'medium', groß: 'large', gross: 'large' };
const PACKAGE_POINTS = 50;
const MERGE_METHODS = ['merge', 'squash', 'rebase'];
// Log types report only counts, so their entries need no text.
const counts = { rerun: 0, conflict: 0, integrated: 0 };

const USAGE = {
  begin: '--repo <root> [--limit <n|0>] [--discard | --takeover]',
  pack: '--limit <n|0> (--group <id:size,...> | --solo <id:size,...>) ...',
  plan: '--repo <root> --package <package> --tasks <id,id,...>',
  ask: '--repo <root> --package <package> --question <text> [--timeout <s>]',
  answer: '--repo <root> --package <package> --answer <text>',
  wait: '--repo <root> [--role <supervisor> | --package <package>] [--since <seq>] [--timeout <s>] [--min-free <GB>]',
  lock: '--repo <root> --package <package> --name <name> [--timeout <s>]',
  unlock: '--repo <root> --package <package> --name <name>',
  done: '--repo <root> --package <package> [--rest <id,id,...>] [--text <text>]',
  log: '--repo <root> --type <type> [--package <package>] [--task <id>] [--text <text>]',
  report: '--repo <root> [--brief | --notes <type> [--since <seq>] | --closing]',
  heartbeat: '--repo <root> [--timeout <s>]',
  end: '--repo <root>',
  close: '--repo <root> [--text <text>] [--block <file>]',
  cut: '--repo <root> [--code-repo <path>] --branch <branch> --base <ref> --method <merge|squash|rebase> [--exception <reason>]',
  'stop-hook': '',
  'compact-hook': '',
  'spawn-hook': '',
};
// Only a lead asks, answers, locks and logs done: these commands reject --role with their own message.
const ROLE = '--role <role>';
// A hook never fails, as that would disturb the host.
cli.start('qatlas-run.js', USAGE, '--repo <root> --package <package>',
  { hidden: { ask: ROLE, answer: ROLE, lock: ROLE, unlock: ROLE, done: ROLE }, unchecked: ['stop-hook', 'compact-hook', 'spawn-hook'] });

const command = process.argv[2];
const { flag, has } = cli;
const out = value => process.stdout.write(JSON.stringify(value) + '\n');
const fail = (message, code = 1) => { process.stderr.write(message + '\n'); process.exit(code); };
const need = (...names) => names.map(name => flag(name) || fail('Missing: ' + name, 2));
// Default timeout of every wait form and heartbeat: just under the one-hour cache lifetime of a waiting role, so an
// idle wait wakes rarely, never lets the cache expire, and still returns at once on any event.
const WAIT_TIMEOUT = 3000;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const positive = (name, fallback) => {
  if (flag(name) === null) return fallback;
  const value = Number(flag(name));
  return value > 0 && Number.isFinite(value) ? value : fail(name + ' must be positive', 2);
};
const repoKey = () => fs.realpathSync(path.resolve(need('--repo')[0]));
// Read access never creates the state folder and gives null if there is none; write access creates it.
// A found folder is remembered per repo, as wait loops would otherwise start git on every poll. A folder
// found by reading still gets one write access that refreshes its stored path.
const known = new Map();
const runDir = (repo, write = false) => {
  const entry = known.get(repo) || { dir: null, ensured: false };
  if (write ? !entry.ensured : !entry.dir) {
    const found = (write ? ensureState : readState)(repo);
    if (write && !found) fail('No project folder for ' + repo, 3);
    if (found) known.set(repo, { dir: found, ensured: entry.ensured || write });
  }
  const dir = (known.get(repo) || entry).dir;
  return dir && path.join(dir, 'run');
};
const eventsFile = (repo, write = false) => { const dir = runDir(repo, write); return dir && path.join(dir, 'events.jsonl'); };

// Sign of life of a run: every event and every poll of a waiting call renews it, and begin takes a run as
// abandoned once it is older than this. A lock held by a process would have gaps, because none runs while a
// lead works and the supervisor handles an event; the grace covers them.
// shortcut: a wait orphaned by a killed session renews it until its own timeout, add a parent check if --takeover is needed often.
const ALIVE_SECONDS = 600;
const beat = repo => { try { fs.writeFileSync(path.join(runDir(repo), 'alive'), ''); } catch { /* no run folder yet */ } };
const idleSeconds = repo => { try { return (Date.now() - fs.statSync(path.join(runDir(repo), 'alive')).mtimeMs) / 1000; } catch { return Infinity; } };

// O_APPEND keeps single-line appends atomic with several writers.
function record(repo, type, fields = {}) {
  const file = eventsFile(repo, true);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const entry = { at: new Date().toISOString(), type };
  for (const key of ['sender', 'package', 'task', 'tasks', 'rest', 'text', 'session', 'limit', 'block']) if (fields[key] !== undefined && fields[key] !== null && fields[key] !== '') entry[key] = fields[key];
  fs.appendFileSync(file, JSON.stringify(entry) + '\n');
  beat(repo);
}

// Throws if the file cannot be read.
const readLog = file => fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line, seq) => {
  try { return { ...JSON.parse(line), seq }; } catch { return { seq, type: 'unreadable' }; }
});

function events(repo) {
  const file = eventsFile(repo);
  try { return readLog(file); } catch { return []; }
}

// Last question per sender, with the answer once one arrived, whether it was picked up and whether its sender
// logged done since. A question stays open until it is picked, or until it is answered and its sender has
// ended: nobody would pick it up, and an ended run must not wait for it.
function lastSignals(all) {
  const last = new Map();
  for (const e of all) {
    if (!e.sender || !(SIGNAL.has(e.type) || e.type === 'done')) continue;
    if (e.type === 'question') last.set(e.sender, { ...e, answer: null, picked: false, done: false });
    else if (e.type === 'answer' && last.has(e.sender)) last.get(e.sender).answer = e.text;
    else if (e.type === 'picked' && last.has(e.sender)) last.get(e.sender).picked = true;
    else if (e.type === 'done' && last.has(e.sender)) last.get(e.sender).done = true;
  }
  return last;
}

const openSignals = all => new Map([...lastSignals(all)].filter(([, signal]) => !signal.picked && !(signal.done && signal.answer !== null)));

function sender() {
  if (flag('--role') !== null) fail('--role is not supported: only a lead (--package) asks, answers and logs done', 2);
  return need('--package')[0];
}

function idList(name) {
  const ids = need(name)[0].split(',').map(s => s.trim());
  if (ids.some(id => !TASK_ID.test(id))) fail(name + ' takes comma-separated ids of [A-Za-z0-9#_-]', 2);
  return [...new Set(ids)];
}

const ended = all => all.some(e => e.type === 'end');
// Whether the state folder of a project holds a run that has begun, not ended and shown a sign of life within the
// grace of begin. A log that is foreign or cannot be read is no run.
function activeRun(state) {
  try {
    const dir = path.join(state, 'run');
    if (Date.now() - fs.statSync(path.join(dir, 'alive')).mtimeMs >= ALIVE_SECONDS * 1000) return false;
    const all = readLog(path.join(dir, 'events.jsonl'));
    return all.some(e => e.type === 'begin') && !ended(all);
  } catch { return false; }
}
const closed = all => all.some(e => e.type === 'close');
// The begin or resume that last took control of the run.
const controller = all => all.filter(e => e.type === 'begin' || e.type === 'resume').pop();

// lstat keeps symlinks out: their targets lie outside run/tmp. Best effort per entry, such as a name that is no
// valid UTF-8 or a folder of another owner: whether it blocks the removal shows the next rmSync.
function makeFoldersWritable(file) {
  try {
    if (!fs.lstatSync(file).isDirectory()) return;
    fs.chmodSync(file, 0o700);
    fs.readdirSync(file).forEach(name => makeFoldersWritable(path.join(file, name)));
  } catch { /* see above */ }
}

// rmSync cannot empty a read-only folder, as the Go module cache leaves them.
function clearTmp(dir) {
  const remove = () => fs.rmSync(dir, { recursive: true, force: true });
  try { remove(); } catch (error) {
    if (error.code !== 'EACCES' && error.code !== 'EPERM') throw error;
    makeFoldersWritable(dir);
    remove();
  }
}

function begin() {
  const repo = repoKey();
  const all = events(repo);
  if (all.length) {
    if (!ended(all) && !has('--discard')) {
      const own = process.env.CLAUDE_CODE_SESSION_ID;
      const holder = (controller(all) || {}).session;
      const idle = idleSeconds(repo);
      // A second writer on the branches and worktrees of a living run; the own session may always resume.
      if (idle < ALIVE_SECONDS && !has('--takeover') && !(own && holder === own)) {
        fail(`Run not resumed: ${holder ? 'session ' + holder : 'a session'} still controls it, last activity ${Math.round(idle)} s ago. `
          + `begin resumes it after ${ALIVE_SECONDS} s without activity, or at once with --takeover, only on the user's explicit instruction.`, 2);
      }
      record(repo, 'resume', { session: own });
      return out({ resumed: true, cursor: all.length + 1, ...hostNotice(repo) });
    }
    fs.renameSync(eventsFile(repo), path.join(runDir(repo, true), `events-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`));
  }
  fs.rmSync(path.join(runDir(repo, true), 'disk-low'), { force: true });
  clearTmp(path.join(repo, '.qatlas', 'local', 'run', 'tmp'));
  excludeLocal(repo);
  record(repo, 'begin', { session: process.env.CLAUDE_CODE_SESSION_ID, limit: flag('--limit') === null ? undefined : packageLimit(flag('--limit')) });
  out({ begun: true, cursor: 1, ...hostNotice(repo) });
}

// A run works with a low compact window, only less exactly, so this never holds it.
function hostNotice(repo) {
  if (!process.env.CLAUDE_CODE_SESSION_ID) return {};
  const note = compactWindowNote(repo);
  return note ? { notice: note + ' Tell the user this in one line and go on with the run.' } : {};
}

function packageLimit(raw) {
  const limit = Number(raw);
  if (!Number.isInteger(limit) || limit < 0) fail('--limit takes a whole number, 0 for no limit', 2);
  return limit;
}

// First fit in the given order: a group goes to the first package it does not overfill, else to a new one.
// A group above PACKAGE_POINTS therefore ends up alone and is worked in sections.
function pack() {
  const limit = packageLimit(need('--limit')[0]);
  const sizes = Object.keys(SIZE_POINTS).join(', ');
  const seen = new Set();
  const groups = [];
  cli.all().forEach(([name, value]) => {
    if (name !== '--group' && name !== '--solo') return;
    const tasks = value.split(',').map(item => {
      const at = item.lastIndexOf(':');
      const id = (at < 0 ? item : item.slice(0, at)).trim();
      const given = at < 0 ? '' : item.slice(at + 1).trim().toLowerCase().replace(/\s+/g, '-');
      const size = Object.hasOwn(SIZE_ALIASES, given) ? SIZE_ALIASES[given] : given;
      if (!TASK_ID.test(id)) fail(name + ' takes comma-separated id:size with ids of [A-Za-z0-9#_-]', 2);
      if (!Object.hasOwn(SIZE_POINTS, size)) fail(`Size missing or unknown for ${id}: one of ${sizes}`, 2);
      if (seen.has(id)) fail('Task given twice: ' + id, 2);
      seen.add(id);
      return { id, points: SIZE_POINTS[size] };
    });
    groups.push({ solo: name === '--solo', large: tasks.some(t => t.points === SIZE_POINTS.large), tasks,
      ids: tasks.map(t => t.id), points: tasks.reduce((sum, t) => sum + t.points, 0) });
  });
  if (!groups.length) fail('Missing: --group or --solo', 2);
  const packages = [];
  const rest = [];
  const room = () => limit === 0 || packages.length < limit;
  for (const group of [...groups.filter(g => g.solo), ...groups.filter(g => !g.solo)]) {
    const fits = group.solo ? [] : packages.filter(p => !p.solo && p.points + group.points <= PACKAGE_POINTS);
    // Large groups run in parallel while a package is free, because a lead works through its tasks one by one.
    const fit = (group.large && fits.find(p => !p.large)) || (group.large && room() ? null : fits[0]);
    if (fit) { fit.tasks.push(...group.ids); fit.points += group.points; fit.large ||= group.large; }
    else if (room()) packages.push({ solo: group.solo, large: group.large, tasks: [...group.ids], points: group.points, sized: group.tasks });
    else rest.push(...group.ids);
  }
  out({ packages: packages.map(({ tasks, points, sized }) => (points > PACKAGE_POINTS
    ? { tasks, points, sections: sections(sized) } : { tasks, points })), rest });
}

function sections(tasks) {
  const cut = [];
  let points = 0;
  for (const task of tasks) {
    if (!cut.length || points + task.points > PACKAGE_POINTS) { cut.push([]); points = 0; }
    cut[cut.length - 1].push(task.id);
    points += task.points;
  }
  return cut;
}

function plan() {
  const repo = repoKey();
  const [name] = need('--package');
  const tasks = idList('--tasks');
  const all = events(repo);
  if (!all.some(e => e.type === 'begin') || ended(all)) fail('No running run: start one with begin', 2);
  const last = all.filter(e => (e.type === 'plan' && e.package === name) || (e.type === 'done' && e.sender === name)).pop();
  if (all.some(e => e.type === 'plan' && e.package === name) && !(last.type === 'done' && last.rest)) {
    fail(`Package already planned: ${name}; only a package ended with a rest takes a successor`, 2);
  }
  record(repo, 'plan', { package: name, tasks });
  out({ planned: name, tasks });
}


// A repeated call with the same question only waits, so an answer survives removal of branch and worktree, and
// calls waiting in parallel all get the one answer.
async function ask(text) {
  const repo = repoKey();
  const who = sender();
  const timeout = positive('--timeout', 100);
  const open = openSignals(events(repo)).get(who);
  if (open && open.text !== text) fail(`${who} has an open question; repeat that call to collect its answer.`, 2);
  if (!open) record(repo, 'question', { sender: who, text });
  const end = Date.now() + timeout * 1000;
  for (;;) {
    beat(repo);
    const current = lastSignals(events(repo)).get(who);
    if (current && current.answer !== null) {
      if (!current.picked) record(repo, 'picked', { sender: who });
      return out({ answer: current.answer });
    }
    if (Date.now() >= end) return out({ answer: null, hint: 'No answer yet. Repeat the same question.' });
    await sleep(1000);
  }
}

function answer() {
  const repo = repoKey();
  const who = sender();
  const [text] = need('--answer');
  const open = openSignals(events(repo)).get(who);
  if (!open) fail(`No open question of ${who}`, 2);
  if (open.answer !== null) fail(`The question of ${who} is already answered and not yet picked up.`, 2);
  record(repo, 'answer', { sender: who, text });
  out({ sender: who, answered: true });
}

// The marker re-arms the event once space recovers; begin clears it.
function checkDisk(repo, minFree) {
  const { bavail, bsize } = fs.statfsSync(repo);
  const free = bavail * bsize / 1e9;
  if (free >= minFree) {
    const dir = runDir(repo);
    return dir && fs.rmSync(path.join(dir, 'disk-low'), { force: true });
  }
  const marker = path.join(runDir(repo, true), 'disk-low');
  try {
    fs.mkdirSync(path.dirname(marker), { recursive: true });
    fs.writeFileSync(marker, '', { flag: 'wx' });
  } catch { return; }
  record(repo, 'disk', { text: `Free space ${free.toFixed(1)} GB, below ${minFree} GB.` });
}

async function waitLead(repo, name) {
  const end = Date.now() + positive('--timeout', WAIT_TIMEOUT) * 1000;
  for (;;) {
    beat(repo);
    const open = openSignals(events(repo)).get(name);
    const answered = Boolean(open && open.answer !== null);
    if (answered || Date.now() >= end) return out({ answered, timeout: !answered });
    await sleep(2000);
  }
}

function sinceFlag() {
  const since = Number(flag('--since') ?? 0);
  if (!Number.isInteger(since) || since < 0) fail('--since must be an integer from 0', 2);
  return since;
}

// A new run starts a new log, so an old cursor would match nothing and its reader would miss every event.
function checkSince(since, length) {
  if (since > length) fail(`--since ${since} is past the end of the log (${length} events); a new run started, pass --since 0`, 2);
}

async function wait() {
  const repo = repoKey();
  if (flag('--package') !== null) {
    if (flag('--role') !== null) fail('wait takes --package <package> or --role, not both', 2);
    return waitLead(repo, flag('--package'));
  }
  if ((flag('--role') ?? 'supervisor') !== 'supervisor') fail('--role must be supervisor', 2);
  const since = sinceFlag();
  const end = Date.now() + positive('--timeout', WAIT_TIMEOUT) * 1000;
  const minFree = positive('--min-free', 5);
  for (;;) {
    beat(repo);
    checkDisk(repo, minFree);
    const all = events(repo);
    checkSince(since, all.length);
    const hits = all.filter(e => e.seq >= since && SUPERVISOR_WAKES.has(e.type));
    if (hits.length || Date.now() >= end) return out({ events: hits, cursor: all.length, timeout: !hits.length });
    await sleep(2000);
  }
}

// Packages queued per lock in the order of their first lock call; unlock or done takes a package out.
function lockQueues(all) {
  const queues = {};
  for (const e of all) {
    if (e.type === 'lock' && !(queues[e.text] ||= []).includes(e.sender)) queues[e.text].push(e.sender);
    const leaving = e.type === 'unlock' ? [e.text] : e.type === 'done' ? Object.keys(queues) : [];
    for (const name of leaving) if (queues[name]) queues[name] = queues[name].filter(who => who !== e.sender);
  }
  return Object.fromEntries(Object.entries(queues).filter(([, queue]) => queue.length));
}

function lockName() {
  const [name] = need('--name');
  if (!LOCK_NAME.test(name)) fail('--name takes [A-Za-z0-9._-], starting with a letter or digit', 2);
  return name;
}

async function lock() {
  const repo = repoKey();
  const who = sender();
  const name = lockName();
  const all = events(repo);
  if (!all.some(e => e.type === 'begin') || ended(all)) fail('No running run: start one with begin', 2);
  if (!(lockQueues(all)[name] || []).includes(who)) record(repo, 'lock', { sender: who, text: name });
  const end = Date.now() + positive('--timeout', WAIT_TIMEOUT) * 1000;
  for (;;) {
    beat(repo);
    const queue = lockQueues(events(repo))[name] || [];
    if (queue[0] === who) {
      const last = events(repo).filter(e => e.sender === who && e.text === name && (e.type === 'lock' || e.type === 'locked')).pop();
      if (last.type === 'lock') record(repo, 'locked', { sender: who, text: name });
      return out({ locked: true, name });
    }
    if (Date.now() >= end) return out({ locked: false, name, ahead: queue.indexOf(who), hint: 'Not your turn yet. Repeat the same call.' });
    await sleep(2000);
  }
}

function unlock() {
  const repo = repoKey();
  const who = sender();
  const name = lockName();
  if (!(lockQueues(events(repo))[name] || []).includes(who)) fail(`${who} is not queued for ${name}`, 2);
  record(repo, 'unlock', { sender: who, text: name });
  out({ unlocked: true, name });
}

function done() {
  const repo = repoKey();
  const who = sender();
  const rest = has('--rest') ? idList('--rest') : null;
  record(repo, 'done', { sender: who, rest, text: flag('--text') });
  out({ done: who, ...(rest ? { rest } : {}) });
}

function logEvent() {
  const repo = repoKey();
  const [type] = need('--type');
  if (RESERVED.has(type)) fail('Reserved event type: ' + type, 2);
  if (!LOG_TYPES.includes(type)) fail(`Unknown --type ${type}: one of ${LOG_TYPES.join(', ')}`, 2);
  const text = flag('--text');
  if (!Object.hasOwn(counts, type) && !(text && text.trim())) fail(`log --type ${type} needs a non-empty --text`, 2);
  // An entry without a run would make the next begin take the log for a run to resume.
  if (!events(repo).some(e => e.type === 'begin')) fail('No run: start one with begin', 2);
  record(repo, type, { package: flag('--package'), task: flag('--task'), text });
  // No cursor: continuing a wait from it would skip events that arrived since that wait.
  out({ logged: type });
}

function end() {
  const repo = repoKey();
  if (!ended(events(repo))) record(repo, 'end');
  out({ ended: true });
}

// Times in seconds.
function reportData(repo, since = 0) {
  const all = events(repo);
  const time = e => Date.parse(e.at);
  const secs = ms => Math.round(ms) / 1000;
  const packages = {};
  const tasks = {};
  const counted = { ...counts };
  const notes = {};
  for (const e of all) {
    if (Object.hasOwn(counted, e.type)) counted[e.type]++;
    else if (e.seq >= since && !RESERVED.has(e.type) && e.type !== 'unreadable') {
      (notes[e.type] ||= []).push(Object.fromEntries(['package', 'task', 'text'].filter(k => e[k]).map(k => [k, e[k]])));
    }
    if (e.type === 'plan') {
      const known = packages[e.package];
      // The successor of an ended lead: the package runs again and keeps its full task list.
      if (known && known.finished) { known.finished = 0; delete known.rest; }
      else packages[e.package] = { tasks: e.tasks, questions: 0, finished: 0 };
    }
    const lead = e.sender ? (packages[e.sender] ||= { tasks: [], questions: 0, finished: 0 }) : null;
    if (e.type === 'question' && lead) lead.questions++;
    if (e.type === 'done' && lead) { lead.finished++; lead.rest = e.rest || []; }
    if (e.type === 'integrated' && e.task) tasks[e.task] = { package: e.package, integrated: true };
  }
  const started = all.filter(e => e.type === 'begin').pop();
  const running = Object.values(packages).filter(p => !p.finished).length;
  const open = [...openSignals(all).values()].map(o => ({ sender: o.sender, type: o.type, question: o.text, answered: o.answer !== null }));
  return { ended: ended(all), cursor: all.length, duration: all.length ? secs(time(all[all.length - 1]) - time(all[0])) : null,
    limit: started && Number.isInteger(started.limit) ? started.limit : null, ...packageShare(repo, activeRun), running,
    locks: lockQueues(all),
    packages, open, tasks, log: counted, notes };
}

function report() {
  const repo = repoKey();
  if (has('--closing')) return out({ closing: (events(repo).filter(e => e.type === 'close').pop() || {}).block || null });
  const continued = has('--since');
  if (!has('--notes')) {
    if (continued) fail('--since needs --notes <type>', 2);
    const data = reportData(repo);
    if (has('--brief')) {
      const keys = ['ended', 'cursor', 'limit', 'maxConcurrentPackages', 'ownMaxConcurrentPackages', 'otherRuns', 'running', 'open'];
      return out(Object.fromEntries(keys.filter(key => key in data).map(key => [key, data[key]])));
    }
    delete data.notes.hinweis; // between leads only, neither for the supervisor nor for the closing block
    return out(data);
  }
  const [type] = need('--notes');
  const since = sinceFlag();
  const { notes, cursor } = reportData(repo, since);
  checkSince(since, cursor);
  out({ notes: { [type]: notes[type] || [] }, ...(continued ? { cursor } : {}) });
}

// The user's hook is optional and foreign code: it gets data on stdin only, and nothing it does fails the run.
function close() {
  const repo = repoKey();
  const all = events(repo);
  if (!ended(all)) fail('Run not ended: run end first', 2);
  if (closed(all)) return out({ closed: true, hook: 'skipped' });
  let block;
  if (flag('--block') !== null) {
    try { block = fs.readFileSync(flag('--block'), 'utf8').trim(); } catch (error) { fail('--block cannot be read: ' + error.message, 2); }
    if (!block) fail('--block is empty', 2);
    if (Buffer.byteLength(block) > BLOCK_BYTES) fail(`--block is larger than ${BLOCK_BYTES} bytes`, 2);
  }
  record(repo, 'close', { text: flag('--text'), block });
  const hook = path.join(os.homedir(), '.qatlas', 'plugins', 'hooks', 'run-end.js');
  if (!fs.existsSync(hook)) return out({ closed: true, hook: 'none' });
  const data = reportData(repo);
  const count = type => (data.notes[type] || []).length;
  const planned = new Set(Object.values(data.packages).flatMap(p => p.tasks));
  const message = { event: 'run-end', project: path.basename(repo), repo, text: flag('--text') || '', duration: data.duration,
    tasks: planned.size, integrated: Object.values(data.tasks).filter(t => t.integrated).length,
    decisions: count('entscheiden'), risks: count('risiko'), drafts: count('erfasst') };
  const res = spawnSync(process.execPath, [hook], { input: JSON.stringify(message) + '\n', encoding: 'utf8', timeout: 60000 });
  if (!res.error && res.status === 0) return out({ closed: true, hook: 'ok' });
  const detail = res.error ? res.error.message : (res.stderr || '').trim().split('\n').pop() || 'exit ' + res.status;
  out({ closed: true, hook: 'failed', detail: detail.slice(0, 300) });
}

function codeRepo(repo) {
  const value = flag('--code-repo');
  if (value === null) return repo;
  if (!path.isAbsolute(value) || !fs.existsSync(value)) fail(`--code-repo must be an existing absolute path: ${value}`, 2);
  return fs.realpathSync(value);
}

// Refs come from an untrusted report: they reach git only as arguments, never via a shell, and may not start
// with "-". Returns the full commit SHA.
function resolveCommit(repo, ref, key, bad) {
  if (ref.startsWith('-')) bad(`"${key}" must not start with "-".`);
  try {
    return execFileSync('git', ['-C', repo, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { return bad(`"${key}" ${JSON.stringify(ref)} does not resolve to a commit in ${repo}.`); }
}

// A pull request is cut against the remote state: a local base that lags behind its upstream gives way to it.
function cutBase(repo, base) {
  const git = args => {
    try { return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; }
  };
  const upstream = git(['rev-parse', '--abbrev-ref', '--symbolic-full-name', `${base}@{upstream}`]);
  if (!upstream || git(['rev-parse', base]) === git(['rev-parse', upstream])) return base;
  return git(['merge-base', '--is-ancestor', base, upstream]) !== null ? upstream : base;
}

// Squash form: a pull request is one unit of the commit boundary, exactly one non-merge commit over the base.
// Other forms (squash = false) only need at least one.
function checkCut(repo, given, tip, label, exception, bad, squash = true) {
  const base = cutBase(repo, given);
  const count = Number(execFileSync('git', ['-C', repo, 'rev-list', '--no-merges', '--count', `${base}..${tip}`], { encoding: 'utf8' }).trim());
  const limit = 'A pull request is one unit of the commit boundary: exactly one non-merge commit';
  if (count === 0) bad(`${label} has 0 non-merge commits over ${base}. ${limit}.`);
  if (squash && count > 1 && exception === undefined) {
    bad(`${label} has ${count} non-merge commits over ${base}. ${limit}; independent milestones become separate pull requests. For a justified exception, repeat with --exception <reason>.`);
  }
}

// The cut check alone, before the first push; writes no run files.
function cut(repo) {
  const bad = message => fail('Cut rejected: ' + message, 2);
  const [branch, base] = need('--branch', '--base');
  // No default: the form decides how many commits a pull request may carry.
  const method = flag('--method');
  if (!MERGE_METHODS.includes(method)) bad('--method must be one of ' + MERGE_METHODS.join(', ') + '.');
  const exception = flag('--exception');
  if (has('--exception') && !(exception && exception.trim())) bad('--exception needs a non-empty reason.');
  resolveCommit(repo, branch, 'branch', bad);
  resolveCommit(repo, base, 'base', bad);
  checkCut(repo, base, branch, `branch ${branch}`, exception === null ? undefined : exception, bad, method === 'squash');
  out({ result: 'ok', branch, base, ...(exception ? { exception } : {}) });
}

// The folder under which the session of a hook input has an active run, else undefined. A subagent may sit in
// a task worktree, so the project folder and the folder of the call count; the store resolves each to its project.
function sessionRuns(input, over = ended) {
  return [process.env.CLAUDE_PROJECT_DIR, input.cwd].filter(Boolean).find(dir => {
    const all = events(dir);
    if (!all.some(e => e.type === 'begin') || over(all)) return false;
    const started = controller(all);
    return Boolean(started.session) && started.session === input.session_id;
  });
}

// Any doubt or error allows the stop; the run is never held against the host's will beyond one nudge.
function stopHook() {
  try {
    const input = JSON.parse(fs.readFileSync(0, 'utf8'));
    if (!Array.isArray(input.background_tasks) || input.stop_hook_active === true) return;
    if (input.background_tasks.some(task => task && task.status === 'running')) return;
    if (!sessionRuns(input, closed)) return;
    out({ decision: 'block', reason: 'The run is not closed and no background work is running: start successors, form new packages from executable tasks as the package limit allows, or run end; after end finish the closing work and run close.' });
  } catch { /* allow the stop */ }
}

const WORKER_TYPE = 'qatlas:worker';
const LEAD_TYPE = 'qatlas:lead';

// A compaction drops the rules a run role has read. Names only paths and a command, never text from the log.
// A subagent gets it only as a lead; without agent fields the note names each role.
function compactHook() {
  try {
    const input = JSON.parse(fs.readFileSync(0, 'utf8'));
    if (input.source !== 'compact') return;
    const lead = input.agent_type === LEAD_TYPE;
    if (!lead && (input.agent_id || input.agent_type === WORKER_TYPE)) return;
    const dir = sessionRuns(input, closed);
    if (!dir) return;
    let repo = dir;
    try {
      repo = execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch { /* the folder itself */ }
    const file = (...parts) => path.join(...parts).split(path.sep).join('/');
    const role = name => file(__dirname, '..', name);
    const testing = file(repo, '.qatlas-brain', 'TESTING.md');
    process.stdout.write([
      lead ? 'QATLAS RUN: Dein Kontext wurde verdichtet.'
        : 'QATLAS RUN: Der Kontext wurde verdichtet. Dieser Hinweis gilt dem Supervisor und jedem Lead des laufenden Laufs, ein Worker übergeht ihn.',
      'Lies vor dem nächsten Schritt neu und vollständig:',
      lead ? '- deine Rolle: ' + role('lead.md')
        : `- deine Rolle: als Supervisor ${role('run.md')}, als Lead ${role('lead.md')}. Führt der Supervisor ein Paket selbst, liest er beide.`,
      '- die Teststrategie des Projekts: ' + (fs.existsSync(testing) ? testing : 'wie in den Projektanweisungen genannt'),
      `- die geltenden Entscheidungen des Laufs: node "${file(__filename)}" report --repo "${file(repo)}" --notes regel`,
    ].join('\n') + '\n');
  } catch { /* never blocks the session start */ }
}

// The model alone cannot be trusted to pass model and effort on every start: an omitted parameter silently
// inherits the session's model. Only the supervisor starts leads; a worker starts nothing.
function spawnHook() {
  try {
    const input = JSON.parse(fs.readFileSync(0, 'utf8'));
    const call = input.tool_input;
    if (input.tool_name !== 'Agent' || !call || !sessionRuns(input)) return;
    const { readConfig } = require('../../../../../scripts/runtime/config-loader.js');
    const state = readConfig();
    const host = state.run && state.run.hosts ? state.run.hosts['claude-code'] : null;
    if (!host || state.problems.some(problem => /^run\.(hosts|profiles)/.test(problem.slice(state.configFile.length + 2)))) return;
    const same = slot => slot.model === (call.model ?? null) && slot.effort === (call.effort ?? null);
    const allowed = input.agent_type === WORKER_TYPE ? false
      : call.subagent_type === WORKER_TYPE ? Object.values(host.worker).some(same)
        : !input.agent_id && call.subagent_type === LEAD_TYPE && same(host.lead);
    if (allowed) return;
    const show = ([name, slot]) => `${name}: ${slot.model === null ? 'no model' : 'model ' + slot.model}, ${slot.effort === null ? 'no effort' : 'effort ' + slot.effort}`;
    out({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason:
      `Qatlas run: this subagent start matches no combination of run.hosts.claude-code in ${state.configFile}. `
      + `Lead, started only by the supervisor with subagent_type ${LEAD_TYPE}: ${show(['lead', host.lead])}. `
      + `Every other subagent, with subagent_type ${WORKER_TYPE}: ${Object.entries(host.worker).map(show).join('; ')}. `
      + 'Omit a parameter listed as "no model" or "no effort". A worker starts no subagents.' } });
  } catch { /* allow the start */ }
}

const commands = {
  begin, 'stop-hook': stopHook, 'spawn-hook': spawnHook, 'compact-hook': compactHook, pack, plan, answer, done, log: logEvent, report, end, close, wait,
  lock, unlock,
  ask: () => ask(need('--question')[0]),
  heartbeat: async () => {
    repoKey();
    await sleep(positive('--timeout', WAIT_TIMEOUT) * 1000);
    out({ heartbeat: true });
  },
  cut: () => cut(codeRepo(repoKey())),
};

if (!commands[command]) fail('Commands: ' + Object.keys(commands).join(', '), 2);
Promise.resolve().then(commands[command]).catch(error => fail((error.stderr ? String(error.stderr).trim() : '') || error.message));
