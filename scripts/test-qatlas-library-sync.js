#!/usr/bin/env node
'use strict';

// The exchange of the user library with a remote: two devices, each with its own home, and a bare repo.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const hooks = path.resolve(__dirname, '..', 'plugins', 'qatlas', 'hooks');
const sync = path.join(hooks, 'qatlas-library-sync.js');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qatlas-library-sync-'));
const bin = path.join(root, 'bin');
const calls = path.join(root, 'calls');

const write = (file, content, options) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content), options);
};
// A git in front of the real one writes down every network access. gitleaks finds nothing.
const realGit = spawnSync('/bin/sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim();
write(path.join(bin, 'git'), '#!/bin/sh\nfor a in "$@"; do case "$a" in fetch|push) echo "$*" >> "' + calls + '";; esac; done\nexec "' + realGit + '" "$@"\n', { mode: 0o755 });
write(path.join(bin, 'gitleaks'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });

function device(name, remote) {
  const home = path.join(root, name);
  const library = path.join(home, 'qatlas');
  fs.mkdirSync(home);
  const env = { ...process.env, HOME: home, USERPROFILE: home, PATH: bin + path.delimiter + process.env.PATH,
    GIT_CONFIG_GLOBAL: path.join(home, '.gitconfig'), GIT_CONFIG_NOSYSTEM: '1' };
  write(env.GIT_CONFIG_GLOBAL, '[user]\n\tname = Qatlas Test\n\temail = qatlas@example.invalid\n[init]\n\tdefaultBranch = main\n[commit]\n\tgpgsign = true\n');
  const run = (file, args, input) => spawnSync(file, args, { cwd: home, env, encoding: 'utf8', input });
  const d = { home, library, env };
  d.git = (...args) => {
    const result = run(realGit, ['-C', library, ...args]);
    assert.strictEqual(result.status, 0, args.join(' ') + '\n' + result.stderr);
    return result.stdout.trim();
  };
  // Returns the network calls of the hook.
  d.hook = event => {
    fs.rmSync(calls, { force: true });
    const result = run(process.execPath, [sync, event]);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(result.stdout, '', 'It works in the background and says nothing by itself.');
    const made = fs.existsSync(calls) ? fs.readFileSync(calls, 'utf8') : '';
    assert.ok(!/(?:^|\s)(?:--force\S*|-f|\+\S+)(?:\s|$)/m.test(made), 'Never with force: ' + made);
    return made;
  };
  d.notes = (payload = {}) => {
    const { stdout } = run(process.execPath, [sync, 'notes'], JSON.stringify(payload));
    return stdout ? JSON.parse(stdout).hookSpecificOutput.additionalContext : '';
  };
  d.approve = commit => run(process.execPath, [sync, '--approve', commit]);
  d.config = library => write(path.join(home, '.qatlas', 'plugins', 'config.json'), { format: 1, library });
  d.put = (name, text) => write(path.join(library, name), text);
  d.read = name => { try { return fs.readFileSync(path.join(library, name), 'utf8'); } catch { return null; } };
  d.clone = () => assert.strictEqual(run(realGit, ['clone', '-q', remote, library]).status, 0);
  return d;
}

const bare = name => {
  const dir = path.join(root, name);
  assert.strictEqual(spawnSync(realGit, ['init', '-q', '--bare', '-b', 'main', dir]).status, 0);
  return dir;
};
const heads = dir => spawnSync(realGit, ['-C', dir, 'rev-parse', '-q', '--verify', 'main'], { encoding: 'utf8' }).stdout.trim();

function testFirstPush() {
  const remote = bare('first.git');
  const a = device('first', remote);
  a.put('AGENTS.qatlas.md', '# Mine\n');
  a.put('knowledge/contact.md', 'mail' + '@company.com\n');
  a.git('init', '-q');
  assert.strictEqual(a.hook('start') + a.hook('stop'), '', 'Off by default.');
  a.config({ sync: 'full' });
  assert.strictEqual(a.hook('start') + a.hook('stop'), '', 'Without an upstream there is no network access.');
  a.git('remote', 'add', 'origin', remote);
  a.git('config', 'branch.main.remote', 'origin');
  a.git('config', 'branch.main.merge', 'refs/heads/main');

  // The history counts, also what a later commit removed.
  fs.rmSync(path.join(a.library, 'knowledge', 'contact.md'));
  assert.ok(!a.hook('stop').includes('push'));
  const held = a.notes();
  assert.ok(held.includes('personal data: knowledge/contact.md:1 email') && held.includes('library-sync.md'), held);
  assert.ok(!held.includes('@company'), 'The note does not repeat the data.');
  a.hook('stop');
  assert.strictEqual(a.notes(), '', 'A finding comes once.');
  assert.strictEqual(heads(remote), '');
  assert.strictEqual(a.approve('nonsense').status, 1);
  const commit = /approve: ([0-9a-f]{40})/.exec(held)[1];
  assert.strictEqual(a.approve(commit).status, 0);
  a.hook('stop');
  assert.strictEqual(heads(remote), a.git('rev-parse', 'HEAD'));
  assert.strictEqual(a.hook('stop'), '', 'Without new commits there is no network access.');

  // The agreement covers what was shown, not what comes later. The library can allow it for good.
  a.put('b.md', 'other' + '@company.com\n');
  a.hook('stop');
  assert.ok(a.notes().includes('b.md:1 email'));
  a.put('.qatlas/plugins/config.json', { format: 1, protection: { 'personal-data': 'allow' } });
  a.hook('stop');
  assert.strictEqual(heads(remote), a.git('rev-parse', 'HEAD'));

  a.put('.qatlas/plugins/config.json', { format: 1, protection: { 'personal-data': 'warn' } });
  a.put('w.md', 'third' + '@company.com\n');
  a.hook('stop');
  assert.ok(a.notes().includes('is pushed with personal data'), 'warn pushes and says so.');
  assert.strictEqual(heads(remote), a.git('rev-parse', 'HEAD'));

  // A secret in a commit of the user never leaves, and nobody can agree to it.
  const fake = ['abcdefgh', 'ijklmnop', '1234'].join('');
  a.put('c.md', 'token = "' + fake + '"\n');
  a.git('add', 'c.md');
  a.git('-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'c');
  a.git('rm', '-q', 'c.md');
  a.git('-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'd');
  const before = heads(remote);
  a.hook('stop');
  const note = a.notes();
  assert.ok(note.includes('hold secrets: c.md:1') && !note.includes(fake), note);
  a.approve('HEAD');
  a.hook('stop');
  assert.strictEqual(heads(remote), before);
}

// Nothing in the settings, the attributes or the form of the content gets past the check.
function testNothingSlips() {
  const mail = 'who' + '@company.com';
  const token = 'ghp_' + 'a1B2'.repeat(10);
  const cases = {
    root: d => { d.put('a.md', mail + '\n'); d.git('config', 'log.showRoot', 'false'); },
    attribute: d => { d.put('.gitattributes', '*.md -diff\n'); d.put('a.md', mail + '\n'); },
    utf16: d => write(path.join(d.library, 'a.md'), Buffer.from('\ufeffx\n' + token + '\n', 'utf16le').toString('latin1'), 'latin1'),
    plus: d => d.put('a.md', '++ ' + token + '\n'),
    message: d => { d.message = 'Add ' + token; },
    directory: d => { d.put('a.md', mail + '\n'); d.env.GIT_DIR = path.join(d.other, '.git'); },
  };
  for (const [name, prepare] of Object.entries(cases)) {
    const remote = bare('slip-' + name + '.git');
    const d = device('slip-' + name, remote);
    d.put('ok.md', 'ok\n');
    d.git('init', '-q');
    d.other = path.join(root, 'other-' + name);
    assert.strictEqual(spawnSync('/bin/sh', ['-c', '"' + realGit + '" init -q -b main "' + d.other + '" && cd "' + d.other
      + '" && "' + realGit + '" -c commit.gpgsign=false commit -q --allow-empty -m x'], { env: d.env }).status, 0);
    d.git('remote', 'add', 'origin', remote);
    d.git('config', 'branch.main.remote', 'origin');
    d.git('config', 'branch.main.merge', 'refs/heads/main');
    prepare(d);
    delete d.env.GIT_DIR;
    const slipped = name === 'directory' ? path.join(d.other, '.git') : null;
    d.git('add', '-A');
    d.git('-c', 'commit.gpgsign=false', 'commit', '-q', '-m', d.message || 'x');
    if (slipped) d.env.GIT_DIR = slipped;
    d.config({ sync: 'full' });
    d.hook('stop');
    assert.ok(d.notes().includes('is not pushed'), name);
    assert.strictEqual(heads(remote), '', name);
  }
}

function testTwoDevices() {
  const remote = bare('two.git');
  const a = device('two-a', remote);
  a.put('a.md', 'a\n');
  a.put('memory/MEMORY.md', '- one\n');
  a.git('init', '-q');
  a.git('remote', 'add', 'origin', remote);
  a.git('config', 'branch.main.remote', 'origin');
  a.git('config', 'branch.main.merge', 'refs/heads/main');
  a.config({ sync: 'full' });
  a.hook('start');
  const b = device('two-b', remote);
  b.clone();
  b.config({ sync: 'full' });
  assert.ok(!b.hook('start').includes('push'), 'Both are level.');

  // Both sides go on in different places.
  a.put('a2.md', 'a2\n');
  a.hook('stop');
  b.put('b2.md', 'b2\n');
  b.put('zone-import/raw.md', 'raw\n');
  b.hook('stop');
  assert.strictEqual(b.read('a2.md'), 'a2\n', 'A rejected push fetches, merges and pushes again.');
  a.hook('start');
  assert.strictEqual(a.read('b2.md'), 'b2\n');
  assert.strictEqual(a.git('rev-parse', 'HEAD'), b.git('rev-parse', 'HEAD'));
  assert.strictEqual(a.notes() + b.notes(), '');

  // What a session has loaded already is named.
  a.put('memory/MEMORY.md', '- one\n- two\n');
  a.hook('stop');
  b.hook('start');
  assert.strictEqual(b.notes({ agent_id: 'x' }), '', 'A subagent does not take the note away.');
  assert.ok(b.notes().includes('Read again: ~/qatlas/memory/MEMORY.md.'));

  // A conflict leaves everything as it is and is told once.
  a.put('memory/MEMORY.md', '- one\n- two\n- from a\n');
  a.hook('stop');
  b.put('memory/MEMORY.md', '- one\n- two\n- from b\n');
  b.hook('stop');
  assert.strictEqual(b.read('memory/MEMORY.md'), '- one\n- two\n- from b\n');
  assert.strictEqual(b.git('status', '--porcelain'), '?? zone-import/');
  assert.ok(b.notes().includes('untouched: memory/MEMORY.md'));
  b.hook('start');
  b.hook('stop');
  assert.strictEqual(b.notes(), '');
  // With changes that are not committed nothing is stashed or mixed either.
  b.config({ sync: 'full', commit: false });
  b.git('config', 'merge.autostash', 'true');
  b.git('reset', '-q', '--hard', 'HEAD~1');
  b.put('memory/MEMORY.md', '- one\n- two\n- loose\n');
  b.hook('start');
  assert.strictEqual(b.read('memory/MEMORY.md'), '- one\n- two\n- loose\n');
  assert.strictEqual(b.git('stash', 'list'), '');
  b.notes();
  b.config({ sync: 'full' });
  b.put('memory/MEMORY.md', '- one\n- two\n- from b\n');
  b.hook('stop');
  b.notes();
  // The agent merges with the user, the next sync takes it along.
  spawnSync(realGit, ['-C', b.library, 'merge', '-q', 'origin/main'], { env: b.env });
  b.hook('stop');
  assert.ok(fs.existsSync(path.join(b.library, '.git', 'MERGE_HEAD')), 'A merge in progress is left alone.');
  b.put('memory/MEMORY.md', '- one\n- two\n- from a\n- from b\n');
  b.git('add', 'memory/MEMORY.md');
  b.git('-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'merge');
  b.hook('stop');
  a.hook('start');
  assert.strictEqual(a.read('memory/MEMORY.md'), '- one\n- two\n- from a\n- from b\n');
  a.notes();

  // A reading device takes everything and gives nothing.
  const c = device('two-c', remote);
  c.clone();
  c.config({ sync: 'read' });
  a.put('a3.md', 'a3\n');
  a.hook('stop');
  assert.ok(!c.hook('start').includes('push'));
  assert.strictEqual(c.read('a3.md'), 'a3\n');
  assert.strictEqual(c.notes(), '');
  c.put('c.md', 'c\n');
  assert.strictEqual(c.hook('stop'), '');
  assert.ok(c.notes().includes('only reads the library'));
  a.put('a4.md', 'a4\n');
  a.hook('stop');
  assert.ok(!c.hook('start').includes('push'));
  assert.strictEqual(c.read('a4.md') + c.read('c.md'), 'a4\nc\n');
  assert.strictEqual(c.notes(), '');

  // A library with a history of its own is not mixed in.
  const d = device('two-d', remote);
  d.put('AGENTS.qatlas.md', '# New\n');
  d.git('init', '-q');
  d.git('remote', 'add', 'origin', remote);
  d.git('config', 'branch.main.remote', 'origin');
  d.git('config', 'branch.main.merge', 'refs/heads/main');
  d.config({ sync: 'full' });
  const before = heads(remote);
  d.hook('start');
  assert.ok(d.notes().includes('no common history'));
  assert.strictEqual(heads(remote), before);
}

// A remote that cannot be reached or asks for a login costs no waiting and is named after a day.
function testUnreachable() {
  const remote = bare('gone.git');
  const a = device('gone', remote);
  a.put('a.md', 'a\n');
  a.git('init', '-q');
  a.git('remote', 'add', 'origin', remote);
  a.git('config', 'branch.main.remote', 'origin');
  a.git('config', 'branch.main.merge', 'refs/heads/main');
  a.config({ sync: 'full' });
  a.hook('start');
  fs.renameSync(remote, remote + '-away');
  a.put('b.md', 'b\n');
  const begun = Date.now();
  a.hook('start');
  assert.ok(Date.now() - begun < 15000);
  assert.strictEqual(a.git('log', '-1', '--format=%s'), 'Library: b.md neu', 'The commit does not depend on the remote.');
  assert.strictEqual(a.notes(), '', 'Being offline is normal.');
  const state = path.join(a.home, '.qatlas', 'state', 'library-sync.json');
  write(state, { ...JSON.parse(fs.readFileSync(state, 'utf8')), failing: Date.now() - 2 * 24 * 3600 * 1000 });
  a.hook('start');
  assert.ok(a.notes().includes('not been synced for more than a day'));
  a.hook('start');
  assert.strictEqual(a.notes(), '');
  fs.renameSync(remote + '-away', remote);
  a.hook('start');
  assert.strictEqual(heads(remote), a.git('rev-parse', 'HEAD'), 'What was left goes along.');

  // A remote that refuses the push, such as with a key that may only read.
  write(path.join(remote, 'hooks', 'pre-receive'), '#!/bin/sh\necho denied >&2\nexit 1\n', { mode: 0o755 });
  a.put('c.md', 'c\n');
  a.hook('stop');
  assert.ok(a.notes().includes('could not be pushed'));
  a.config({ sync: 'ful' });
  assert.strictEqual(a.hook('start') + a.hook('stop'), '', 'An unclear value means off.');
}

const tests = [testFirstPush, testNothingSlips, testTwoDevices, testUnreachable];
try {
  for (const test of tests) test();
  process.stdout.write('✓ Qatlas library sync: ' + tests.length + ' scenarios passed.\n');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
