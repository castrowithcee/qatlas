#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawn, spawnSync } = require('child_process');

const skill = path.resolve(__dirname, '..', 'plugins', 'qatlas', 'skills', 'qatlas');
const tools = path.join(skill, 'modes', 'run', 'scripts', 'qatlas-run-tools.js');
const github = path.join(skill, 'modes', 'run', 'scripts', 'qatlas-run-github.js');
const runner = path.join(skill, 'modes', 'run', 'scripts', 'qatlas-run.js');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qatlas-run-tools-'));
const store = require(path.join(skill, '..', '..', 'scripts', 'runtime', 'project-store.js'));
const gitDir = path.dirname(execFileSync('which', ['git'], { encoding: 'utf8' }).trim());
// Every spawned script and the store module work in a temporary home, never in the real one.
process.env.HOME = path.join(root, 'home');
fs.mkdirSync(process.env.HOME);
const stateOf = (repo, home = process.env.HOME) => {
  const previous = process.env.HOME;
  process.env.HOME = home;
  try { return store.readState(repo); } finally { process.env.HOME = previous; }
};

// gh stub, steered by files in $STUB_DIR: view.json, checks.json, merge-mode (same|different),
// merge-fail-first, (no checks.json: gh reports "no checks reported") merge-fail-after (merges, then reports failure), merge-calls (log), merge-oid. `pr merge` writes the squash commit (the merge of main and
// the head, as GitHub computes it) to the bare remote; with --merge a merge commit, with --rebase one replayed commit per head commit.
const stub = `#!${process.execPath}
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const dir = process.env.STUB_DIR;
const read = name => { try { return fs.readFileSync(path.join(dir, name), 'utf8'); } catch { return null; } };
const [group, action, , ...rest] = process.argv.slice(2);
if (group === 'pr' && action === 'view') {
  if (process.argv.includes('mergeCommit')) {
    const oid = read('merge-oid');
    process.stdout.write(JSON.stringify({ mergeCommit: oid ? { oid: oid.trim() } : null }));
  } else process.stdout.write(read('view.json'));
} else if (group === 'pr' && action === 'checks') {
  const checks = read('checks.json');
  if (checks === null) { process.stderr.write("no checks reported on the 'task' branch\\n"); process.exit(1); }
  process.stdout.write(checks);
} else if (group === 'pr' && action === 'merge') {
  fs.appendFileSync(path.join(dir, 'merge-calls'), JSON.stringify(process.argv.slice(2)) + '\\n');
  const calls = read('merge-calls').trim().split('\\n').length;
  if (read('merge-fail-first') !== null && calls === 1) { process.stderr.write('transient failure\\n'); process.exit(1); }
  const git = (args, input, env) => execFileSync('git', args,
    { encoding: 'utf8', input, env: { ...process.env, GIT_DIR: read('bare').trim(), ...env } }).trim();
  const sha = process.argv[process.argv.indexOf('--match-head-commit') + 1];
  const index = path.join(dir, 'stub-index');
  const env = { GIT_INDEX_FILE: index };
  const mainTip = git(['rev-parse', 'refs/heads/main']);
  // 'different' adds an extra file to the tree of a commit.
  const tainted = tree => {
    if (read('merge-mode') !== 'different') return tree;
    git(['read-tree', tree], undefined, env);
    const blob = git(['hash-object', '-w', '--stdin'], 'unexpected\\n');
    git(['update-index', '--add', '--cacheinfo', '100644,' + blob + ',extra.txt'], undefined, env);
    return git(['write-tree'], undefined, env);
  };
  const mergedTree = (...args) => git(['merge-tree', '--write-tree', ...args]).split('\\n')[0];
  let commit;
  if (process.argv.includes('--rebase')) {
    // One rebased commit per non-merge commit of the head, replayed on main; the last one is reported.
    const pick = git(['rev-list', '--no-merges', '--reverse', git(['merge-base', mainTip, sha]) + '..' + sha]).split('\\n');
    commit = mainTip;
    pick.forEach((c, i) => {
      const tree = mergedTree('--merge-base', c + '^', commit, c);
      commit = git(['commit-tree', i === pick.length - 1 ? tainted(tree) : tree, '-p', commit, '-m', 'rebase'], undefined);
    });
  } else if (process.argv.includes('--merge')) {
    // 'different' drops the head from the parents: the merge commit does not contain it.
    const parents = read('merge-mode') === 'different' ? ['-p', mainTip] : ['-p', mainTip, '-p', sha];
    commit = git(['commit-tree', mergedTree(mainTip, sha), ...parents, '-m', 'merge'], undefined);
  } else commit = git(['commit-tree', tainted(mergedTree(mainTip, sha)), '-p', mainTip, '-m', 'squash'], undefined);
  git(['update-ref', 'refs/heads/main', commit]);
  fs.writeFileSync(path.join(dir, 'merge-oid'), commit);
  const view = JSON.parse(read('view.json'));
  fs.writeFileSync(path.join(dir, 'view.json'), JSON.stringify({ ...view, state: 'MERGED' }));
  if (read('merge-fail-after') !== null) { process.stderr.write('connection reset\\n'); process.exit(1); }
} else process.exit(64);
`;

const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const identity = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...identity } }).trim();
const commit = (repo, file, text) => { write(path.join(repo, file), text); git(repo, 'add', file); git(repo, 'commit', '-q', '-m', file); };

const bin = path.join(root, 'bin');
write(path.join(bin, 'gh'), stub);
fs.chmodSync(path.join(bin, 'gh'), 0o755);

const green = [{ name: 'build', state: 'SUCCESS', bucket: 'pass', link: 'http://x/1' }];
const red = [{ name: 'build', state: 'FAILURE', bucket: 'fail', link: 'http://x/1' }];

// Own bare remote, clone with main and branch "task" (one commit) per case.
// seed: a.txt on main; edit: a.txt on task besides b.txt; moved: true adds c.txt to main, a string writes a.txt.
function setup(name, { checks = green, mode = 'same', failFirst = false, failAfter = false, moved = false, head = null,
  extra = [], seed = 'a\n', edit = null } = {}) {
  const base = path.join(root, name);
  const bare = path.join(base, 'remote.git');
  const repo = path.join(base, 'repo');
  const stubDir = path.join(base, 'stub');
  git(root, 'init', '-q', '--bare', '-b', 'main', bare);
  git(root, 'clone', '-q', bare, repo, '--no-checkout');
  git(repo, 'checkout', '-q', '-b', 'main');
  commit(repo, 'a.txt', seed);
  git(repo, 'push', '-q', 'origin', 'main');
  git(repo, 'checkout', '-q', '-b', 'task');
  commit(repo, 'b.txt', 'b\n');
  if (edit !== null) commit(repo, 'a.txt', edit);
  for (const file of extra) commit(repo, file, file + '\n');
  git(repo, 'push', '-q', 'origin', 'task');
  if (moved) {
    const other = path.join(base, 'other');
    git(root, 'clone', '-q', bare, other);
    if (typeof moved === 'string') commit(other, 'a.txt', moved); else commit(other, 'c.txt', 'c\n');
    git(other, 'push', '-q', 'origin', 'HEAD:main');
  }
  const sha = git(repo, 'rev-parse', 'task');
  write(path.join(stubDir, 'bare'), bare);
  if (checks !== null) write(path.join(stubDir, 'checks.json'), JSON.stringify(checks));
  write(path.join(stubDir, 'merge-mode'), mode);
  write(path.join(stubDir, 'view.json'), JSON.stringify(
    { headRefOid: head || sha, headRefName: 'task', baseRefName: 'main', state: 'OPEN' }));
  if (failFirst) write(path.join(stubDir, 'merge-fail-first'), '');
  if (failAfter) write(path.join(stubDir, 'merge-fail-after'), '');
  write(path.join(base, 'report.md'),
    '---\nbranch: task\nbase: main\npr-title: "feat: add b"\npr-body: |\n  Body line\nmerge-method: squash\nlast: true\n---\nReport text\n');
  return { bare, repo, stubDir, sha, report: path.join(base, 'report.md') };
}

// PATH holds only the stub as gh, git and node: no real GitHub call is possible.
const env = stubDir => ({ ...process.env, ...identity, STUB_DIR: stubDir,
  PATH: [bin, gitDir, path.dirname(process.execPath)].join(':') });
const land = c => spawnSync(process.execPath, [github, 'land', '--pr', '16', '--report', c.report,
  '--interval', '0.1', '--timeout', '2', '--repo', c.repo], { encoding: 'utf8', env: env(c.stubDir) });
const json = r => JSON.parse(r.stdout.trim().split('\n').pop());
const proof = (c, ...args) => spawnSync(process.execPath, [tools, 'proof', '--repo', c.repo, ...args],
  { encoding: 'utf8', env: env(c.stubDir) });
const mergeCalls = c => { try { return fs.readFileSync(path.join(c.stubDir, 'merge-calls'), 'utf8').trim().split('\n'); } catch { return []; } };
const landWith = (c, ...more) => spawnSync(process.execPath, [github, 'land', '--pr', '16', '--report', c.report,
  '--interval', '0.1', '--timeout', '30', '--repo', c.repo, ...more], { encoding: 'utf8', env: env(c.stubDir) });
// Remote branch update (as GitHub "Update branch" or a push): clone, run fn, push to task and pull/16/head.
const remoteUpdate = (c, fn) => {
  const other = path.join(path.dirname(c.repo), 'updater');
  git(root, 'clone', '-q', c.bare, other);
  git(other, 'checkout', '-q', 'task');
  fn(other);
  git(other, 'push', '-q', 'origin', 'task');
  const tip = git(other, 'rev-parse', 'HEAD');
  git(c.bare, 'update-ref', 'refs/pull/16/head', tip);
  write(path.join(c.stubDir, 'view.json'), JSON.stringify({ headRefOid: tip, headRefName: 'task', baseRefName: 'main', state: 'OPEN' }));
  return tip;
};
const hasBranch = c => git(c.bare, 'branch', '--list', 'task') !== '';

try {
  let c = setup('tree');
  let r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  let o = json(r);
  assert.strictEqual(o.result, 'merged');
  assert.strictEqual(o.proof, 'tree');
  assert.strictEqual(o.branch_deleted, true);
  assert.strictEqual(o.pr, 16);
  assert.strictEqual(o.merge_sha, git(c.bare, 'rev-parse', 'main'));
  assert.ok(!hasBranch(c));
  // The same evidence without gh, for a merge done by other means.
  r = proof(c, '--merge', o.merge_sha, '--head', c.sha, '--base', 'main');
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(json(r), { result: 'proven', proof: 'tree', merge_sha: o.merge_sha, head: c.sha });
  assert.strictEqual(proof(c, '--merge', c.sha, '--head', c.sha, '--base', 'main').status, 7);
  assert.strictEqual(proof(c, '--merge', o.merge_sha, '--head', '0'.repeat(40), '--base', 'main').status, 3);
  assert.strictEqual(proof(c, '--merge', o.merge_sha, '--head', '-x', '--base', 'main').status, 2);
  // Title, body and the matched head reach gh as plain arguments.
  const args = JSON.parse(mergeCalls(c)[0]);
  assert.strictEqual(args[args.indexOf('--subject') + 1], 'feat: add b');
  assert.strictEqual(args[args.indexOf('--body') + 1], 'Body line');
  assert.strictEqual(args[args.indexOf('--match-head-commit') + 1], c.sha);

  c = setup('patch-id', { moved: true });
  r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  o = json(r);
  assert.strictEqual(o.result, 'merged');
  assert.strictEqual(o.proof, 'patch-id');
  assert.strictEqual(o.branch_deleted, true);
  assert.strictEqual(json(proof(c, '--merge', o.merge_sha, '--head', c.sha, '--base', 'main')).proof, 'patch-id');

  // Base and head change a.txt three lines apart: the moved base shifts the diff context, so the patch-ids
  // differ and only the merge of the squash parent and the head proves the squash.
  const lines = (changes = {}) => Array.from({ length: 12 }, (_, i) => `line ${i + 1}${changes[i + 1] || ''}\n`).join('');
  c = setup('merge-tree', { seed: lines(), edit: lines({ 5: ' head' }), moved: lines({ 8: ' base' }) });
  r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  o = json(r);
  assert.strictEqual(o.result, 'merged');
  assert.strictEqual(o.proof, 'merge-tree');
  assert.strictEqual(o.branch_deleted, true);
  assert.strictEqual(json(proof(c, '--merge', o.merge_sha, '--head', c.sha, '--base', 'main')).proof, 'merge-tree');
  // A squash with an extra change stays unproven.
  c = setup('merge-tree-extra', { seed: lines(), edit: lines({ 5: ' head' }), moved: lines({ 8: ' base' }), mode: 'different' });
  r = land(c);
  assert.strictEqual(r.status, 7);
  assert.strictEqual(json(r).result, 'proof-failed');
  assert.ok(hasBranch(c));
  // A squash that lacks part of the head (b.txt) stays unproven.
  const squashOnMain = (cc, tree) => {
    git(cc.repo, 'fetch', '-q', 'origin', 'main');
    const sha = git(cc.repo, 'commit-tree', tree, '-p', 'FETCH_HEAD', '-m', 'squash');
    git(cc.repo, 'push', '-q', 'origin', sha + ':refs/heads/main');
    return sha;
  };
  c = setup('merge-tree-missing', { seed: lines(), edit: lines({ 5: ' head' }), moved: lines({ 8: ' base' }) });
  git(c.repo, 'fetch', '-q', 'origin', 'main');
  write(path.join(c.repo, 'a.txt'), lines({ 5: ' head', 8: ' base' }));
  git(c.repo, 'read-tree', 'FETCH_HEAD');
  git(c.repo, 'add', 'a.txt');
  let squash = squashOnMain(c, git(c.repo, 'write-tree'));
  r = proof(c, '--merge', squash, '--head', c.sha, '--base', 'main');
  assert.strictEqual(r.status, 7, r.stdout);
  assert.strictEqual(json(r).reason, 'merge commit content differs from the branch');
  // Base and head conflict: even a squash carrying exactly the conflicted merge tree proves nothing.
  c = setup('merge-tree-conflict', { seed: lines(), edit: lines({ 5: ' head' }), moved: lines({ 5: ' base' }) });
  git(c.repo, 'fetch', '-q', 'origin', 'main');
  const conflicted = spawnSync('git', ['-C', c.repo, 'merge-tree', '--write-tree', 'FETCH_HEAD', c.sha], { encoding: 'utf8' });
  assert.strictEqual(conflicted.status, 1, conflicted.stderr);
  squash = squashOnMain(c, conflicted.stdout.split('\n')[0].trim());
  r = proof(c, '--merge', squash, '--head', c.sha, '--base', 'main');
  assert.strictEqual(r.status, 7, r.stdout);
  assert.strictEqual(json(r).result, 'unproven');

  // Merge forms: report field "merge-method" picks the gh flag and the proof.
  const withMethod = (cc, method) => write(cc.report, fs.readFileSync(cc.report, 'utf8').replace('merge-method: squash', 'merge-method: ' + method));
  const callOf = cc => JSON.parse(mergeCalls(cc)[0]);
  c = setup('method-missing', { extra: ['d.txt'] });
  write(c.report, fs.readFileSync(c.report, 'utf8').replace('merge-method: squash\n', ''));
  r = land(c);
  assert.strictEqual(r.status, 2, 'A report without a merge form merges nothing.');
  assert.strictEqual(mergeCalls(c).length, 0);
  c = setup('method-merge', { extra: ['d.txt'] });
  withMethod(c, 'merge');
  r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  o = json(r);
  assert.deepStrictEqual([o.result, o.proof, o.branch_deleted], ['merged', 'ancestor', true]);
  assert.ok(callOf(c).includes('--merge') && !callOf(c).includes('--squash'));
  assert.strictEqual(git(c.bare, 'rev-list', '--parents', '-n', '1', o.merge_sha).split(' ').length, 3);
  // A merge commit that does not contain the PR head stays unproven.
  c = setup('method-merge-different', { extra: ['d.txt'], mode: 'different' });
  withMethod(c, 'merge');
  r = land(c);
  assert.strictEqual(r.status, 7);
  assert.strictEqual(json(r).result, 'proof-failed');
  assert.ok(hasBranch(c));

  c = setup('method-rebase', { extra: ['d.txt'] });
  withMethod(c, 'rebase');
  r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  o = json(r);
  assert.deepStrictEqual([o.result, o.proof, o.branch_deleted], ['merged', 'tree', true]);
  assert.ok(callOf(c).includes('--rebase') && !callOf(c).includes('--subject') && !callOf(c).includes('--body'));
  assert.strictEqual(callOf(c)[callOf(c).indexOf('--match-head-commit') + 1], c.sha);
  // Base moved so that the diff context shifts: only the merge of the base tip before the merge and the head proves it.
  c = setup('method-rebase-moved', { extra: ['d.txt'], seed: lines(), edit: lines({ 5: ' head' }), moved: lines({ 8: ' base' }) });
  withMethod(c, 'rebase');
  r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  o = json(r);
  assert.deepStrictEqual([o.result, o.proof, o.branch_deleted], ['merged', 'merge-tree', true]);
  const before = git(c.bare, 'rev-parse', o.merge_sha + '~3');
  r = proof(c, '--merge', o.merge_sha, '--head', c.sha, '--base', 'main', '--parent', before);
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(json(r).proof, 'merge-tree');
  // A parent that is not an ancestor of the merge commit, and a ref starting with "-", are refused.
  assert.strictEqual(proof(c, '--merge', before, '--head', c.sha, '--base', 'main', '--parent', o.merge_sha).status, 7);
  assert.strictEqual(proof(c, '--merge', o.merge_sha, '--head', c.sha, '--base', 'main', '--parent', '-x').status, 2);
  // A rebase with an extra change stays unproven.
  c = setup('method-rebase-different', { extra: ['d.txt'], seed: lines(), edit: lines({ 5: ' head' }), moved: lines({ 8: ' base' }), mode: 'different' });
  withMethod(c, 'rebase');
  r = land(c);
  assert.strictEqual(r.status, 7);
  assert.strictEqual(json(r).result, 'proof-failed');
  assert.ok(hasBranch(c));

  // Explicit squash behaves like no field; an unknown method is a usage error before gh is called.
  c = setup('method-squash');
  withMethod(c, 'squash');
  r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  o = json(r);
  assert.deepStrictEqual([o.result, o.proof, o.branch_deleted], ['merged', 'tree', true]);
  assert.ok(callOf(c).includes('--squash') && callOf(c).includes('--subject'));
  c = setup('method-bad');
  withMethod(c, 'octopus');
  assert.strictEqual(land(c).status, 2);
  assert.deepStrictEqual(mergeCalls(c), []);
  assert.ok(hasBranch(c));

  c = setup('head-mismatch', { head: '0'.repeat(40) });
  r = land(c);
  assert.strictEqual(r.status, 5);
  o = json(r);
  assert.strictEqual(o.result, 'head-mismatch');
  assert.strictEqual(o.merge_sha, null);
  assert.deepStrictEqual(mergeCalls(c), []);
  assert.ok(hasBranch(c));

  c = setup('ci-fail', { checks: red });
  r = land(c);
  assert.strictEqual(r.status, 1);
  assert.strictEqual(json(r).result, 'ci-fail');
  assert.deepStrictEqual(mergeCalls(c), []);

  c = setup('timeout', { checks: [{ name: 'build', state: 'PENDING', bucket: 'pending', link: 'http://x/1' }] });
  r = land(c);
  assert.strictEqual(r.status, 4);
  assert.strictEqual(json(r).result, 'timeout');
  assert.deepStrictEqual(mergeCalls(c), []);

  c = setup('retry', { failFirst: true });
  r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(json(r).result, 'merged');
  assert.strictEqual(mergeCalls(c).length, 2);

  // gh reports a failure although GitHub merged: no second merge, proof still runs.
  c = setup('merged-despite-error', { failAfter: true });
  r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(json(r).proof, 'tree');
  assert.strictEqual(mergeCalls(c).length, 1);

  c = setup('proof-failed', { mode: 'different' });
  r = land(c);
  assert.strictEqual(r.status, 7);
  o = json(r);
  assert.strictEqual(o.result, 'proof-failed');
  assert.strictEqual(o.branch_deleted, false);
  assert.ok(hasBranch(c));

  // Usage errors: no frontmatter, missing field.
  c = setup('usage');
  write(c.report, 'no frontmatter\n');
  assert.strictEqual(land(c).status, 2);
  write(c.report, '---\nbranch: task\npr-title: t\n---\n');
  assert.strictEqual(land(c).status, 2);
  write(c.report, '---\nbranch: -x\npr-title: t\npr-body: b\n---\n');
  assert.strictEqual(land(c).status, 2);
  assert.deepStrictEqual(mergeCalls(c), []);

  // No check at all counts as a pending one: land waits, ends with timeout and never merges.
  c = setup('no-ci', { checks: null });
  r = spawnSync(process.execPath, [github, 'land', '--pr', '16', '--report', c.report, '--interval', '0.1', '--timeout', '1',
    '--repo', c.repo], { encoding: 'utf8', env: env(c.stubDir) });
  assert.strictEqual(r.status, 4, r.stderr);
  o = json(r);
  assert.strictEqual(o.result, 'timeout');
  assert.match(o.reason, /no check was reported/);
  assert.deepStrictEqual(mergeCalls(c), []);
  assert.ok(hasBranch(c));

  // Remote head after a branch update: merge of the base into the PR branch is accepted, a new own commit is not.
  c = setup('remote-update', { moved: true });
  git(c.repo, 'fetch', '-q', 'origin');
  let updated = remoteUpdate(c, other => git(other, 'merge', '-q', '--no-edit', 'origin/main'));
  r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  o = json(r);
  assert.strictEqual(o.result, 'merged');
  assert.strictEqual(o.proof, 'tree');
  assert.strictEqual(o.branch_deleted, true);
  let mergeArgs = JSON.parse(mergeCalls(c)[0]);
  assert.strictEqual(mergeArgs[mergeArgs.indexOf('--match-head-commit') + 1], updated);
  // Report head (vouched tip) with the local branch gone behind: accepted as well.
  c = setup('remote-update-head', { moved: true });
  updated = remoteUpdate(c, other => git(other, 'merge', '-q', '--no-edit', 'origin/main'));
  write(c.report, fs.readFileSync(c.report, 'utf8').replace('last: true', `last: true\nhead: ${c.sha}`));
  r = land(c);
  assert.strictEqual(r.status, 0, r.stderr);
  // Evil merge: the merge of the base carries an extra file.
  c = setup('remote-evil-merge', { moved: true });
  remoteUpdate(c, other => {
    git(other, 'merge', '-q', '--no-edit', 'origin/main');
    write(path.join(other, 'evil.txt'), 'x\n');
    git(other, 'add', 'evil.txt');
    git(other, 'commit', '-q', '--amend', '--no-edit');
  });
  r = land(c);
  assert.strictEqual(r.status, 5);
  o = json(r);
  assert.strictEqual(o.result, 'head-mismatch');
  assert.match(o.reason, /beyond the merge of its parents/);
  assert.deepStrictEqual(mergeCalls(c), []);
  c = setup('remote-own-commit', { moved: true });
  remoteUpdate(c, other => { git(other, 'merge', '-q', '--no-edit', 'origin/main'); commit(other, 'e.txt', 'e\n'); });
  r = land(c);
  assert.strictEqual(r.status, 5);
  assert.strictEqual(json(r).result, 'head-mismatch');
  assert.deepStrictEqual(mergeCalls(c), []);
  assert.ok(hasBranch(c));
  c = setup('remote-own-commit-only');
  remoteUpdate(c, other => commit(other, 'e.txt', 'e\n'));
  assert.strictEqual(land(c).status, 5);
  assert.deepStrictEqual(mergeCalls(c), []);

  // Conflict resolved by the merger: the merge of the base is accepted only with --resolved, also as local tip.
  c = setup('remote-resolved', { moved: true, extra: ['c.txt'] });
  updated = remoteUpdate(c, other => {
    assert.throws(() => git(other, 'merge', '-q', '--no-edit', 'origin/main'));
    write(path.join(other, 'c.txt'), 'c\nc.txt\n');
    git(other, 'add', 'c.txt');
    git(other, 'commit', '-q', '--no-edit');
  });
  write(c.report, fs.readFileSync(c.report, 'utf8').replace('last: true', `last: true\nhead: ${c.sha}`));
  r = land(c);
  assert.strictEqual(r.status, 5);
  assert.match(json(r).reason, /conflicts between its parents/);
  git(c.repo, 'pull', '-q', 'origin', 'task');
  r = land(c);
  assert.strictEqual(r.status, 5);
  assert.match(json(r).reason, /report head differs from branch/);
  assert.deepStrictEqual(mergeCalls(c), []);
  r = landWith(c, '--resolved');
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(json(r).result, 'merged');
  mergeArgs = JSON.parse(mergeCalls(c)[0]);
  assert.strictEqual(mergeArgs[mergeArgs.indexOf('--match-head-commit') + 1], updated);
  // --resolved does not cover a new own commit.
  c = setup('resolved-own-commit', { moved: true });
  remoteUpdate(c, other => { git(other, 'merge', '-q', '--no-edit', 'origin/main'); commit(other, 'e.txt', 'e\n'); });
  assert.strictEqual(landWith(c, '--resolved').status, 5);
  assert.deepStrictEqual(mergeCalls(c), []);

  // A remote with another name: land and proof read it from the repo, as the only one or as the one main tracks.
  for (const others of [false, true]) {
    c = setup('remote-name-' + others, { moved: true });
    git(c.repo, 'remote', 'rename', 'origin', 'upstream');
    if (others) git(c.repo, 'remote', 'add', 'fork', path.join(root, 'missing.git'));
    else git(c.repo, 'config', '--unset', 'branch.main.remote');
    updated = remoteUpdate(c, other => git(other, 'merge', '-q', '--no-edit', 'origin/main'));
    r = land(c);
    assert.strictEqual(r.status, 0, r.stdout + r.stderr);
    o = json(r);
    assert.strictEqual(o.branch_deleted, true);
    assert.ok(!hasBranch(c));
    assert.strictEqual(json(proof(c, '--merge', o.merge_sha, '--head', updated, '--base', 'main')).proof, 'tree');
  }

  // Two milestones: cut rejects before the first push.
  c = setup('cut', { extra: ['d.txt'] });
  const cutRun = (cc, branch = 'task', method = 'squash') => spawnSync(process.execPath, [runner, 'cut', '--repo', cc.repo,
    '--branch', branch, '--base', 'main', '--method', method], { encoding: 'utf8', env: env(cc.stubDir) });
  r = cutRun(c);
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /Cut rejected: branch task has 2 non-merge commits over main/);
  assert.ok(!fs.existsSync(path.join(c.repo, '.qatlas')));
  const cutWith = (...more) => spawnSync(process.execPath, [runner, 'cut', '--repo', c.repo, '--branch', 'task',
    '--base', 'main', ...more], { encoding: 'utf8', env: env(c.stubDir) });
  r = cutWith('--method', 'squash', '--exception', 'tests travel with the refactoring');
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(json(r).exception, 'tests travel with the refactoring');
  assert.strictEqual(cutWith('--method', 'squash', '--exception', ' ').status, 2);
  // Merge-commit and rebase forms keep the task's own commit cut: several commits pass without an exception.
  for (const method of ['merge', 'rebase']) {
    r = cutRun(c, 'task', method);
    assert.strictEqual(r.status, 0, r.stderr);
    assert.strictEqual(json(r).result, 'ok');
  }
  // No default form: a missing or unknown --method is rejected.
  r = cutWith();
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /--method must be one of merge, squash, rebase/);
  r = cutRun(c, 'task', 'fast-forward');
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /--method must be one of merge, squash, rebase/);
  c = setup('cut-ok');
  r = cutRun(c);
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(json(r).result, 'ok');
  assert.ok(!fs.existsSync(path.join(c.repo, '.qatlas')));
  for (const method of ['merge', 'squash', 'rebase']) {
    r = cutRun(c, 'main', method);
    assert.strictEqual(r.status, 2);
    assert.match(r.stderr, /0 non-merge commits/);
  }
  assert.strictEqual(cutRun(c, '-x').status, 2);

  // A local base that lags behind its upstream is cut against the upstream; without one it stays local.
  c = setup('cut-remote', { moved: true });
  git(c.repo, 'fetch', '-q', 'origin');
  git(c.repo, 'branch', '-q', '--set-upstream-to=origin/main', 'main');
  git(c.repo, 'checkout', '-q', '-b', 'fresh', 'origin/main');
  commit(c.repo, 'e.txt', 'e\n');
  r = cutRun(c, 'fresh');
  assert.strictEqual(r.status, 0, r.stderr);
  git(c.repo, 'branch', '--unset-upstream', 'main');
  r = cutRun(c, 'fresh');
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /branch fresh has 2 non-merge commits over main/);

  // --code-repo: code repo embedded in (and ignored by) the control repo; refs resolve there, not in --repo.
  const embedded = (name, extra) => {
    const code = setup(name, { extra });
    const ops = path.join(root, name, 'ops');
    git(root, 'init', '-q', '-b', 'main', ops);
    write(path.join(ops, '.gitignore'), 'x/\n');
    git(code.repo, 'clone', '-q', code.repo, path.join(ops, 'x'));
    git(path.join(ops, 'x'), 'branch', 'main', 'origin/main');
    return { ...code, ops, codeDir: path.join(ops, 'x') };
  };
  const hand = (e, ...more) => spawnSync(process.execPath, [runner, 'cut', '--repo', e.ops, '--branch', 'task',
    '--base', 'main', '--method', 'squash', ...more], { encoding: 'utf8', env: env(e.stubDir) });
  c = embedded('embed-bad', ['d.txt']);
  r = hand(c, '--code-repo', c.codeDir);
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /Cut rejected: branch task has 2 non-merge commits over main/);
  r = hand(c);
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /does not resolve to a commit/);
  r = hand(c, '--code-repo', 'relative');
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /--code-repo must be an existing absolute path/);
  c = embedded('embed-ok');
  r = hand(c);
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /does not resolve to a commit/);
  r = hand(c, '--code-repo', c.codeDir);
  assert.strictEqual(r.status, 0, r.stderr);

  // Command line: --help only prints the usage, an unknown option is refused before anything happens.
  {
    const c = setup('options');
    const repo = c.repo;
    const call = (script, ...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', env: env(c.stubDir), input: '{}' });
    const log = () => fs.readFileSync(path.join(stateOf(repo), 'run', 'events.jsonl'), 'utf8');
    const untouched = () => {
      assert.ok(!fs.existsSync(path.join(c.stubDir, 'merge-calls')));
      assert.strictEqual(log(), before);
    };
    assert.strictEqual(call(runner, 'begin', '--repo', repo).status, 0);
    const before = log();
    const landArgs = ['land', '--repo', repo, '--pr', '16', '--report', c.report];

    for (const script of [runner, tools, github]) {
      // The dispatcher and the help name the same commands.
      const commands = call(script).stderr.trim().replace('Commands: ', '').split(', ');
      const usage = call(script, '--help');
      assert.strictEqual(usage.status, 0, usage.stderr);
      assert.deepStrictEqual([...usage.stdout.matchAll(/^Usage: \S+ (\S+)/gm)].map(m => m[1]).sort(), [...commands].sort());
      for (const command of commands) {
        const res = call(script, command, '--repo', repo, '--help');
        assert.strictEqual(res.status, 0, res.stderr);
        assert.ok(res.stdout.startsWith(`Usage: ${path.basename(script)} ${command}`), res.stdout);
        if (command.endsWith('-hook')) continue;
        const unknown = call(script, command, '--repo', repo, '--bogus');
        assert.strictEqual(unknown.status, 2, command + unknown.stdout);
        assert.ok(unknown.stderr.includes(command) && unknown.stderr.includes('--bogus'), unknown.stderr);
      }
    }
    // Complete calls: without the check they would write, end or merge.
    assert.strictEqual(call(runner, 'log', '--repo', repo, '--type', 'rerun', '--help').status, 0);
    assert.strictEqual(call(runner, 'end', '--repo', repo, '--help').status, 0);
    assert.strictEqual(call(runner, 'end', '--repo', repo, '--dry-run').status, 2);
    assert.strictEqual(call(runner, 'log', '--repo', repo, '--type', 'risiko', '--text', 'x', '--tsak', '1').status, 2);
    assert.strictEqual(call(github, ...landArgs, '--help').status, 0);
    assert.strictEqual(call(github, ...landArgs, '--dry-run').status, 2);
    assert.match(call(runner, 'log', '--repo', repo, '--type', 'rerun', '--task').stderr, /--task needs a value/);
    for (const text of [[], ['--text', ''], ['--text', '  ']]) {
      const res = call(runner, 'log', '--repo', repo, '--type', 'risiko', ...text);
      assert.strictEqual(res.status, 2, res.stdout);
      assert.match(res.stderr, /--text/);
    }
    untouched();

    // A value is never read as an option.
    for (const text of ['--help fehlt', '--help', '--task']) {
      assert.strictEqual(call(runner, 'log', '--repo', repo, '--type', 'risiko', '--text', text).status, 0);
      const entry = JSON.parse(log().trim().split('\n').pop());
      assert.deepStrictEqual([entry.text, entry.task], [text, undefined]);
    }
    for (const type of ['rerun', 'conflict', 'integrated']) {
      assert.strictEqual(call(runner, 'log', '--repo', repo, '--type', type).status, 0);
    }
    // Every command of the control script takes --repo and --package.
    for (const command of ['report', 'log']) {
      const res = call(runner, command, '--repo', repo, '--package', 'p1', ...(command === 'log' ? ['--type', 'rerun'] : []));
      assert.strictEqual(res.status, 0, res.stderr);
    }
    const cutCall = call(runner, 'cut', '--repo', repo, '--package', 'p1', '--branch', 'task', '--base', 'main', '--method', 'squash');
    assert.strictEqual(cutCall.status, 0, cutCall.stderr);
    for (const hook of ['stop-hook', 'compact-hook', 'spawn-hook']) {
      const res = call(runner, hook, '--bogus');
      assert.deepStrictEqual([res.status, res.stdout, res.stderr], [0, '', '']);
    }
  }

  // Concurrent packages: the value of each project and its share of the limit for the machine. A home of its own,
  // so no run of another block counts.
  {
    const home = path.join(root, 'share-home');
    const userConfig = path.join(home, '.qatlas', 'plugins', 'config.json');
    fs.mkdirSync(path.dirname(userConfig), { recursive: true });
    const configure = run => fs.writeFileSync(userConfig, JSON.stringify({ format: 1, run }));
    const env = { ...process.env, HOME: home };
    delete env.CLAUDE_CODE_SESSION_ID;
    delete env.CLAUDE_PROJECT_DIR;
    const project = name => {
      const dir = path.join(fs.realpathSync(fs.mkdtempSync(path.join(root, 'share-'))), name);
      fs.mkdirSync(dir);
      git(dir, 'init', '-q', '-b', 'main');
      return dir;
    };
    const call = (repo, ...args) => {
      const res = spawnSync(process.execPath, [runner, args[0], '--repo', repo, ...args.slice(1)], { encoding: 'utf8', env });
      assert.strictEqual(res.status, 0, res.stderr);
      return JSON.parse(res.stdout);
    };
    const share = repo => {
      const res = call(repo, 'report', '--brief');
      const full = call(repo, 'report');
      for (const key of ['maxConcurrentPackages', 'ownMaxConcurrentPackages', 'otherRuns']) assert.strictEqual(full[key], res[key], key);
      return [res.maxConcurrentPackages, res.ownMaxConcurrentPackages, res.otherRuns];
    };
    const value = repo => share(repo)[0];
    const runFile = (repo, name) => path.join(stateOf(repo, home), 'run', name);
    const age = (repo, seconds) => {
      const old = new Date(Date.now() - seconds * 1000);
      fs.utimesSync(runFile(repo, 'alive'), old, old);
    };

    // The state folder of this one carries only a cleaned form of its name.
    const nord = project('Nordlicht App');
    const kiesel = project('kiesel');
    const werft = project('werft');
    const perProject = { 'Nordlicht App': { 'max-packages-per-run': 8 }, kiesel: { 'max-packages-per-run': 2 } };

    // report before begin counts the own run and creates nothing.
    configure({ 'max-packages-total': 3, projects: perProject });
    assert.deepStrictEqual(share(nord), [3, 8, 0]);
    assert.ok(!fs.existsSync(path.join(nord, '.qatlas')) && !fs.existsSync(path.join(home, '.qatlas', 'projects')), 'report creates nothing');

    for (const repo of [nord, kiesel, werft]) call(repo, 'begin');
    fs.rmSync(userConfig);
    assert.deepStrictEqual(share(nord), [4, undefined, undefined], 'Without a run block the default applies.');
    configure({ 'max-packages-per-run': 5, projects: perProject });
    assert.deepStrictEqual([nord, kiesel, werft].map(share), [[8, undefined, undefined], [2, undefined, undefined], [5, undefined, undefined]],
      'Without a total other runs change nothing.');
    configure({ 'max-packages-per-run': 5, projects: { 'Nordlicht App': { 'max-packages-per-run': 8, enable: false } } });
    assert.strictEqual(value(nord), 5, 'A disabled entry gives the general value.');

    // The entry of the state folder goes before the one of the folder name; an invalid value gives the next one.
    const stateName = path.basename(stateOf(nord, home));
    assert.ok(stateName.startsWith('nordlicht-app-uid'), stateName);
    configure({ projects: { ...perProject, [stateName]: { 'max-packages-per-run': 3 } } });
    assert.strictEqual(value(nord), 3);
    configure({ projects: { ...perProject, [stateName]: { 'max-packages-per-run': 'x' } } });
    assert.strictEqual(value(nord), 8);
    configure({ 'max-packages-per-run': 5, 'max-packages-total': 0, projects: { 'Nordlicht App': { 'max-packages-per-run': 1.5 } } });
    assert.deepStrictEqual(share(nord), [5, undefined, undefined], 'An invalid total counts as none.');

    configure({ 'max-packages-total': 12, projects: perProject });
    const shares = () => [nord, kiesel, werft].map(share);
    const expected = [[6, 8, 2], [1, 2, 2], [3, 4, 2]];
    assert.deepStrictEqual(shares(), expected);
    configure({ 'max-packages-total': 14, projects: perProject });
    assert.deepStrictEqual(shares().map(s => s[0]), [8, 2, 4], 'A total that covers the sum changes nothing.');
    // By the state folder, another run gets its own value too.
    configure({ 'max-packages-total': 12, projects: { ...perProject, [path.basename(stateOf(kiesel, home))]: { 'max-packages-per-run': 12 } } });
    assert.deepStrictEqual(share(nord), [4, 8, 2]);
    // Even a share below one leaves one package.
    configure({ 'max-packages-total': 2, projects: perProject });
    assert.deepStrictEqual(shares().map(s => s[0]), [1, 1, 1]);

    // An ended run, one with an old sign of life and logs that are foreign or unreadable do not count.
    configure({ 'max-packages-total': 12, projects: perProject });
    const [over, gone, foreign, broken] = ['over', 'gone', 'foreign', 'broken'].map(project);
    for (const repo of [over, gone, foreign, broken]) call(repo, 'begin');
    assert.strictEqual(share(nord)[2], 6);
    call(over, 'end');
    age(gone, 601);
    fs.writeFileSync(runFile(foreign, 'events.jsonl'), 'not json\nnull\n');
    fs.rmSync(runFile(broken, 'events.jsonl'));
    fs.mkdirSync(runFile(broken, 'events.jsonl'));
    assert.deepStrictEqual(shares(), expected);
    age(kiesel, 590);
    assert.deepStrictEqual(shares(), expected, 'A sign of life within the grace counts.');
    // The own run counts even with an old sign of life.
    age(nord, 3600);
    assert.deepStrictEqual(share(nord), [6, 8, 2]);
    assert.ok(Date.now() - fs.statSync(runFile(nord, 'alive')).mtimeMs > 3000e3, 'report writes no sign of life');
  }

  // Run mailbox: one open question per lead, run lifecycle. Plain files only, no host.
  {
    const repo = fs.realpathSync(fs.mkdtempSync(path.join(root, 'run-')));
    git(repo, 'init', '-q', '-b', 'main');
    commit(repo, 'a.txt', 'a\n');
    const cleanEnv = { ...process.env };
    delete cleanEnv.CLAUDE_CODE_SESSION_ID;
    delete cleanEnv.CLAUDE_PROJECT_DIR;
    const run = (...args) => spawnSync(process.execPath, [runner, args[0], '--repo', repo, ...args.slice(1)], { encoding: 'utf8', env: cleanEnv });
    const ok = (...args) => { const res = run(...args); assert.strictEqual(res.status, 0, res.stderr); return JSON.parse(res.stdout); };
    const refused = (pattern, ...args) => { const res = run(...args); assert.strictEqual(res.status, 2, res.stdout); assert.match(res.stderr, pattern); };
    const types = res => res.events.map(e => e.type);
    // The machine's real free space must not add disk events where a test does not ask for them.
    const supervise = since => ok('wait', '--since', String(since), '--timeout', '0.1', '--min-free', '0.000001');
    // Ages the sign of life of the run past the grace of begin, as if its session had gone.
    const abandon = () => { const old = new Date(Date.now() - 3600e3); fs.utimesSync(path.join(stateOf(repo), 'run', 'alive'), old, old); };

    // heartbeat only waits: before begin it creates no project state.
    assert.deepStrictEqual(ok('heartbeat', '--timeout', '0.1'), { heartbeat: true });
    assert.ok(!fs.existsSync(path.join(repo, '.qatlas')), 'heartbeat creates no project state');
    refused(/--timeout must be positive/, 'heartbeat', '--timeout', '0');
    refused(/start one with begin/, 'plan', '--package', 'a', '--tasks', '1,2');
    refused(/start one with begin/, 'log', '--type', 'regel', '--text', 'too early');
    refused(/--limit takes a whole number/, 'begin', '--limit', '-1');
    assert.strictEqual(ok('begin', '--limit', '0').cursor, 1);
    // The package limit of the run, the default of concurrent packages and nothing running yet.
    assert.deepStrictEqual(['limit', 'maxConcurrentPackages', 'running'].map(key => ok('report')[key]), [0, 4, 0]);
    ok('plan', '--package', 'a', '--tasks', '1,2');
    ok('plan', '--package', 'b', '--tasks', '3');
    refused(/already planned/, 'plan', '--package', 'a', '--tasks', '9');
    refused(/comma-separated ids/, 'plan', '--package', 'c', '--tasks', '1,,2');

    // pack: first fit by size in the given order, solo packages first, a group above the package alone and in sections.
    assert.deepStrictEqual(ok('pack', '--limit', '4', '--group', '1:small', '--group', '2:medium,3:large', '--solo', '9:large',
      '--group', '4:large', '--group', '5:tiny', '--group', '6:large,7:large,8:large'), {
      packages: [{ tasks: ['9'], points: 25 }, { tasks: ['1', '2', '3', '5'], points: 41 }, { tasks: ['4'], points: 25 },
        { tasks: ['6', '7', '8'], points: 75, sections: [['6', '7'], ['8']] }],
      rest: [],
    });
    // Large groups get separate packages while one is free, smaller ones fill up in either order.
    const packed = (limit, ...groups) => ok('pack', '--limit', limit, ...groups.flatMap(g => ['--group', g]));
    assert.deepStrictEqual(packed('2', '12:large', '37:large'),
      { packages: [{ tasks: ['12'], points: 25 }, { tasks: ['37'], points: 25 }], rest: [] });
    assert.deepStrictEqual(packed('1', '12:large', '37:large'), { packages: [{ tasks: ['12', '37'], points: 50 }], rest: [] });
    assert.deepStrictEqual(packed('2', '1:large', '2:large', '3:large', '4:large', '5:large'),
      { packages: [{ tasks: ['1', '3'], points: 50 }, { tasks: ['2', '4'], points: 50 }], rest: ['5'] });
    assert.deepStrictEqual(packed('4', '1:small', '2:small', '3:small', '4:small'),
      { packages: [{ tasks: ['1', '2', '3', '4'], points: 20 }], rest: [] });
    assert.deepStrictEqual(packed('4', '1:small', '2:large'), { packages: [{ tasks: ['1', '2'], points: 30 }], rest: [] });
    assert.deepStrictEqual(packed('4', '2:large', '1:small'), { packages: [{ tasks: ['2', '1'], points: 30 }], rest: [] });
    // A long chain keeps its order across sections of at most one package each; a cut never splits a task.
    assert.deepStrictEqual(ok('pack', '--limit', '1', '--group', 'a:large,b:large,c:large,d:large,e:large').packages,
      [{ tasks: ['a', 'b', 'c', 'd', 'e'], points: 125, sections: [['a', 'b'], ['c', 'd'], ['e']] }]);
    assert.deepStrictEqual(ok('pack', '--limit', '1', '--group', 'a:medium,b:large,c:medium,d:small,e:medium').packages[0].sections,
      [['a', 'b', 'c', 'd'], ['e']]);
    // The limit leaves what fits no package in rest; five very small tasks weigh one small task.
    assert.deepStrictEqual(ok('pack', '--limit', '1', '--group', '1:large,2:large', '--group', '3:small', '--group', '4:Tiny'),
      { packages: [{ tasks: ['1', '2'], points: 50 }], rest: ['3', '4'] });
    assert.strictEqual(ok('pack', '--limit', '0', '--group', 'a:tiny,b:tiny,c:tiny,d:tiny,e:tiny').packages[0].points,
      ok('pack', '--limit', '0', '--group', 'a:small').packages[0].points);
    // The former German names still count as the same sizes.
    assert.deepStrictEqual(packed('0', 'a:Sehr klein,b:sehr-klein,c:klein,d:mittel,e:groß,f:gross'),
      packed('0', 'a:tiny,b:tiny,c:small,d:medium,e:large,f:large'));
    refused(/Size missing or unknown for 1/, 'pack', '--limit', '4', '--group', '1');
    refused(/Size missing or unknown for 2/, 'pack', '--limit', '4', '--group', '1:small,2:riesig');
    refused(/Task given twice: 1/, 'pack', '--limit', '4', '--group', '1:small', '--solo', '1:large');
    refused(/--limit takes a whole number/, 'pack', '--limit', 'x', '--group', '1:small');
    refused(/Missing: --limit/, 'pack', '--group', '1:small');
    refused(/Missing: --group or --solo/, 'pack', '--limit', '4');

    // Question: no answer within the timeout, the supervisor wakes, repeating the call collects the answer.
    assert.strictEqual(ok('ask', '--package', 'a', '--question', 'Q1?', '--timeout', '0.1').answer, null);
    refused(/a has an open question/, 'ask', '--package', 'a', '--question', 'Q2?', '--timeout', '0.1');
    let woke = supervise(0);
    assert.deepStrictEqual(woke.events.map(e => [e.type, e.sender, e.text]), [['question', 'a', 'Q1?']]);
    assert.deepStrictEqual(ok('report').open, [{ sender: 'a', type: 'question', question: 'Q1?', answered: false }]);
    ok('answer', '--package', 'a', '--answer', 'A1');
    refused(/already answered/, 'answer', '--package', 'a', '--answer', 'A2');
    // A lead blocks on its own package until the answer is there; the answer is still collected by ask.
    assert.deepStrictEqual(ok('wait', '--package', 'a', '--timeout', '5'), { answered: true, timeout: false });
    assert.deepStrictEqual(ok('wait', '--package', 'b', '--timeout', '0.1'), { answered: false, timeout: true });
    refused(/not both/, 'wait', '--package', 'a', '--role', 'supervisor');
    // Without --timeout every wait form defaults to 3000 s. A preload replaces the clock and setTimeout, so the
    // idle wait runs on virtual time and the test reads how far it advanced.
    const preload = path.join(repo, '..', 'fake-clock.js');
    fs.writeFileSync(preload, "let skew = 0; const now = Date.now.bind(Date); Date.now = () => now() + skew;\n"
      + "global.setTimeout = (fn, ms) => { skew += ms; return setImmediate(fn); };\n"
      + "process.on('exit', () => process.stderr.write(String(skew)));\n");
    const end = String(ok('wait', '--since', '0', '--timeout', '0.1', '--min-free', '0.000001').cursor);
    for (const form of [['--since', end, '--min-free', '0.000001'], ['--package', 'b']]) {
      const res = spawnSync(process.execPath, ['--require', preload, runner, 'wait', '--repo', repo, ...form], { encoding: 'utf8', env: cleanEnv });
      assert.strictEqual(res.status, 0, res.stderr);
      assert.ok(res.stderr >= 3000000 && res.stderr < 3010000, `default timeout of ${form[0]}: ${res.stderr} ms`);
    }
    assert.strictEqual(ok('ask', '--package', 'a', '--question', 'Q1?', '--timeout', '0.1').answer, 'A1');
    refused(/No open question of a/, 'answer', '--package', 'a', '--answer', 'A3');
    assert.deepStrictEqual(supervise(woke.cursor), { events: [], cursor: woke.cursor + 2, timeout: true });

    // Removed commands and options are rejected; log returns no cursor, so a wait cannot continue from it.
    for (const args of [['attach'], ['integrate', '--package', 'a', '--task', '1'], ['handover', '--package', 'a', '--task', '1', '--report', 'r']]) {
      refused(/Commands:/, ...args);
    }
    refused(/--role is not supported/, 'ask', '--role', 'integrator', '--question', 'Push?');
    refused(/--role is not supported/, 'answer', '--role', 'integrator', '--answer', 'x');
    refused(/--role is not supported/, 'done', '--role', 'integrator');
    refused(/--role must be supervisor/, 'wait', '--role', 'integrator');
    assert.deepStrictEqual(ok('log', '--type', 'conflict', '--package', 'b', '--task', '3', '--text', 'probe'), { logged: 'conflict' });
    assert.deepStrictEqual(types(supervise(woke.cursor)), []);

    // Package ends wake the supervisor, notes do not; done --rest is recorded.
    refused(/Reserved event type/, 'log', '--type', 'done');
    const unchanged = ok('report', '--brief').cursor;
    refused(/Unknown --type xx: one of annahme, .*integrated/, 'log', '--type', 'xx', '--text', 't');
    assert.strictEqual(ok('report', '--brief').cursor, unchanged, 'a refused type writes no entry');
    ok('log', '--type', 'erfasst', '--package', 'a', '--task', '7', '--text', 'Bug: x - y');
    ok('log', '--type', 'regel', '--text', 'Flaky test: rerun once');
    ok('done', '--package', 'a', '--rest', '2');
    woke = supervise(woke.cursor);
    assert.deepStrictEqual(types(woke), ['done']);
    assert.deepStrictEqual(woke.events[0].rest, ['2']);
    // Conflicts and integrations logged by a lead count into the metrics and stay out of the notes.
    ok('log', '--type', 'conflict', '--package', 'b', '--task', '3', '--text', 'x.go');
    ok('log', '--type', 'integrated', '--package', 'a', '--task', '1', '--text', 'def456');
    const rep = ok('report');
    assert.deepStrictEqual(rep.log, { rerun: 0, conflict: 2, integrated: 1 });
    assert.deepStrictEqual(rep.tasks, { 1: { package: 'a', integrated: true } });
    assert.ok(!rep.notes.integrated);
    assert.deepStrictEqual([rep.ended, rep.open], [false, []]);
    assert.deepStrictEqual(rep.packages, { a: { tasks: ['1', '2'], questions: 1, finished: 1, rest: ['2'] },
      b: { tasks: ['3'], questions: 0, finished: 0 } });
    // a ended with a rest and no successor yet: only b runs.
    assert.strictEqual(rep.running, 1);
    const userConfig = path.join(process.env.HOME, '.qatlas', 'plugins', 'config.json');
    fs.mkdirSync(path.dirname(userConfig), { recursive: true });
    fs.writeFileSync(userConfig, JSON.stringify({ format: 1, run: { 'max-packages-per-run': 2 } }));
    assert.strictEqual(ok('report').maxConcurrentPackages, 2);
    fs.writeFileSync(userConfig, JSON.stringify({ format: 1, run: { 'max-packages-per-run': 0 } }));
    assert.strictEqual(ok('report').maxConcurrentPackages, 4, 'An invalid value keeps the default.');
    fs.rmSync(userConfig);
    assert.ok(!('summed' in rep));
    // Besides the id, a run writes only run/tmp into the project, and git status stays empty.
    assert.strictEqual(git(repo, 'status', '--short'), '');
    assert.deepStrictEqual(fs.readdirSync(path.join(repo, '.qatlas', 'local')).sort(), ['uid']);
    assert.ok(fs.existsSync(path.join(stateOf(repo), 'run', 'events.jsonl')));
    assert.deepStrictEqual(rep.notes, { erfasst: [{ package: 'a', task: '7', text: 'Bug: x - y' }], regel: [{ text: 'Flaky test: rerun once' }] });
    assert.deepStrictEqual(ok('report', '--notes', 'regel'), { notes: { regel: [{ text: 'Flaky test: rerun once' }] } });
    assert.deepStrictEqual(ok('report', '--notes', 'skipped'), { notes: { skipped: [] } });

    // Leads inform each other through hinweis: read from a cursor, without waking the supervisor or filling report.
    ok('log', '--type', 'hinweis', '--package', 'a', '--text', 'x.go: renamed');
    const hints = ok('report', '--notes', 'hinweis', '--since', '0');
    assert.deepStrictEqual(hints, { notes: { hinweis: [{ package: 'a', text: 'x.go: renamed' }] }, cursor: rep.cursor + 1 });
    ok('log', '--type', 'hinweis', '--package', 'b', '--text', 'y.go: new parameter');
    assert.deepStrictEqual(ok('report', '--notes', 'hinweis', '--since', String(hints.cursor)),
      { notes: { hinweis: [{ package: 'b', text: 'y.go: new parameter' }] }, cursor: rep.cursor + 2 });
    assert.deepStrictEqual(supervise(rep.cursor), { events: [], cursor: rep.cursor + 2, timeout: true });
    const hinted = ok('report');
    assert.deepStrictEqual(hinted.notes, rep.notes);
    refused(/--since needs --notes/, 'report', '--since', '0');
    refused(/--since must be an integer/, 'report', '--notes', 'hinweis', '--since', 'x');
    refused(/past the end of the log/, 'report', '--notes', 'hinweis', '--since', String(hinted.cursor + 1));

    // An unfinished run is resumed: nothing is archived, the events stay and resume is no note.
    const archives = () => fs.readdirSync(path.join(stateOf(repo), 'run')).filter(n => /^events-.*\.jsonl$/.test(n)).length;
    assert.strictEqual(archives(), 0);
    const tmpFile = path.join(repo, '.qatlas', 'local', 'run', 'tmp', 'a', 'x.txt');
    fs.mkdirSync(path.dirname(tmpFile), { recursive: true });
    fs.writeFileSync(tmpFile, '');
    // A run with activity inside the grace is not resumed by a session that cannot prove it is its own.
    refused(/Run not resumed: a session still controls it/, 'begin');
    assert.strictEqual(ok('report').cursor, hinted.cursor, 'a refused begin writes no event');
    abandon();
    assert.deepStrictEqual(ok('begin'), { resumed: true, cursor: hinted.cursor + 1 });
    assert.ok(fs.existsSync(tmpFile), 'resume keeps run/tmp');
    const resumed = ok('report');
    assert.deepStrictEqual([resumed.cursor, resumed.ended, resumed.packages, resumed.notes], [hinted.cursor + 1, false, rep.packages, rep.notes]);
    assert.strictEqual(archives(), 0);
    assert.deepStrictEqual(types(supervise(hinted.cursor + 1)), []);
    // end closes the run; a new run archives the log and needs --since 0.
    ok('end');
    refused(/start one with begin/, 'plan', '--package', 'z', '--tasks', '1');
    const last = ok('report');
    assert.strictEqual(last.ended, true);
    // After end, heartbeat neither logs an event, moves the cursor nor refreshes the sign of life.
    const runDir = path.join(stateOf(repo), 'run');
    const snapshot = () => fs.readdirSync(runDir).sort().map(name => {
      const file = path.join(runDir, name);
      return [name, fs.statSync(file).mtimeMs, fs.statSync(file).isFile() ? fs.readFileSync(file, 'utf8') : null];
    });
    const before = snapshot();
    assert.deepStrictEqual(ok('heartbeat', '--timeout', '0.1'), { heartbeat: true });
    assert.deepStrictEqual(snapshot(), before, 'heartbeat leaves the run files untouched');
    assert.strictEqual(ok('report').cursor, last.cursor);
    ok('begin');
    assert.ok(!fs.existsSync(path.dirname(path.dirname(tmpFile))), 'new run clears run/tmp');
    refused(/past the end of the log/, 'wait', '--since', String(last.cursor), '--timeout', '0.1');
    assert.strictEqual(fs.readdirSync(path.join(stateOf(repo), 'run')).filter(n => /^events-.*\.jsonl$/.test(n)).length, 1);
    ok('plan', '--package', 'z', '--tasks', '1');
    assert.strictEqual(ok('begin', '--takeover').resumed, true);
    assert.deepStrictEqual(Object.keys(ok('report').packages), ['z']);
    assert.strictEqual(archives(), 1);
    fs.mkdirSync(path.dirname(tmpFile), { recursive: true });
    fs.writeFileSync(tmpFile, '');
    assert.deepStrictEqual(ok('begin', '--discard'), { begun: true, cursor: 1 });
    assert.strictEqual(ok('report').limit, null, 'without --limit the default applies, which report tells from a named limit');
    assert.ok(!fs.existsSync(path.dirname(path.dirname(tmpFile))), 'discard clears run/tmp');
    assert.strictEqual(archives(), 2);
    assert.deepStrictEqual(ok('report').packages, {});

    // A read-only folder in run/tmp, as the Go module cache leaves them, does not stop begin. The target of a
    // symlink keeps content and mode. Root ignores the write protection, so the case proves nothing there.
    const outside = path.join(root, 'outside');
    const sealed = path.join(path.dirname(tmpFile), 'mod', 'sealed');
    fs.mkdirSync(outside);
    fs.writeFileSync(path.join(outside, 'keep'), 'keep');
    fs.chmodSync(outside, 0o555);
    fs.mkdirSync(sealed, { recursive: true });
    fs.writeFileSync(path.join(sealed, 'f'), '');
    // Only Linux file systems accept a name that is no valid UTF-8.
    if (process.platform === 'linux') fs.writeFileSync(Buffer.concat([Buffer.from(sealed + path.sep), Buffer.from([0x4d, 0xfc])]), '');
    fs.symlinkSync(outside, path.join(sealed, 'link'));
    fs.chmodSync(sealed, 0o555);
    fs.chmodSync(path.dirname(sealed), 0o555);
    const sealedBegin = run('begin', '--discard');
    const outsideMode = fs.statSync(outside).mode & 0o777;
    // Writable again before any assertion, else the cleanup of a red run hides its message.
    [outside, path.dirname(sealed), sealed].filter(dir => fs.existsSync(dir)).forEach(dir => fs.chmodSync(dir, 0o755));
    assert.strictEqual(sealedBegin.status, 0, sealedBegin.stderr);
    assert.ok(!fs.existsSync(path.dirname(path.dirname(tmpFile))), 'read-only folders are cleared');
    assert.strictEqual(fs.readFileSync(path.join(outside, 'keep'), 'utf8'), 'keep');
    assert.strictEqual(outsideMode, 0o555, 'a symlink target keeps its mode');

    // Lock: first come first served, a repeated call keeps its place, unlock and done leave the queue.
    assert.deepStrictEqual(ok('lock', '--package', 'b', '--name', 'tui'), { locked: true, name: 'tui' });
    assert.deepStrictEqual(ok('lock', '--package', 'c', '--name', 'tui', '--timeout', '0.1'),
      { locked: false, name: 'tui', ahead: 1, hint: 'Not your turn yet. Repeat the same call.' });
    ok('lock', '--package', 'd', '--name', 'tui', '--timeout', '0.1');
    assert.strictEqual(ok('lock', '--package', 'c', '--name', 'tui', '--timeout', '0.1').ahead, 1, 'a repeat keeps its place');
    assert.deepStrictEqual(ok('report').locks, { tui: ['b', 'c', 'd'] });
    refused(/c is not queued for e2e/, 'unlock', '--package', 'c', '--name', 'e2e');
    refused(/--name takes/, 'lock', '--package', 'c', '--name', '-x');
    assert.deepStrictEqual(ok('unlock', '--package', 'b', '--name', 'tui'), { unlocked: true, name: 'tui' });
    assert.strictEqual(ok('lock', '--package', 'c', '--name', 'tui', '--timeout', '0.1').locked, true);
    ok('done', '--package', 'c');
    assert.strictEqual(ok('lock', '--package', 'd', '--name', 'tui', '--timeout', '0.1').locked, true, 'done leaves the queue');
    ok('unlock', '--package', 'd', '--name', 'tui');
    assert.deepStrictEqual(ok('report').locks, {});
    refused(/Reserved event type: lock/, 'log', '--type', 'lock', '--text', 'tui');

    // Wait and hold time of a lock come from the log: queued, granted once, released.
    {
      const lockLog = () => fs.readFileSync(path.join(stateOf(repo), 'run', 'events.jsonl'), 'utf8').split('\n').filter(Boolean)
        .map(l => JSON.parse(l)).filter(e => e.text === 'db' && e.sender === 'f');
      const since = ok('report', '--brief').cursor;
      ok('lock', '--package', 'e', '--name', 'db');
      ok('lock', '--package', 'f', '--name', 'db', '--timeout', '0.1');
      assert.deepStrictEqual(lockLog().map(e => e.type), ['lock'], 'no grant while another package holds the lock');
      ok('unlock', '--package', 'e', '--name', 'db');
      ok('lock', '--package', 'f', '--name', 'db');
      ok('lock', '--package', 'f', '--name', 'db');
      ok('unlock', '--package', 'f', '--name', 'db');
      assert.deepStrictEqual(lockLog().map(e => e.type), ['lock', 'locked', 'unlock']);
      assert.ok(lockLog().every(e => Number.isFinite(Date.parse(e.at))));
      assert.deepStrictEqual(supervise(since).events, []);
      assert.ok(!('locked' in ok('report').notes));
      refused(/Reserved event type: locked/, 'log', '--type', 'locked', '--text', 'db');
    }

    // A successor is announced by a second plan; only an ended package with a rest takes one.
    {
      ok('plan', '--package', 's', '--tasks', '7,8');
      const running = () => ok('report', '--brief').running;
      const before = running();
      refused(/already planned/, 'plan', '--package', 's', '--tasks', '8');
      ok('done', '--package', 's', '--rest', '8');
      assert.strictEqual(running(), before - 1);
      ok('plan', '--package', 's', '--tasks', '8');
      assert.strictEqual(running(), before);
      assert.deepStrictEqual(ok('report').packages.s, { tasks: ['7', '8'], questions: 0, finished: 0 });
      refused(/already planned/, 'plan', '--package', 's', '--tasks', '8');
      ok('done', '--package', 's');
      refused(/already planned/, 'plan', '--package', 's', '--tasks', '8');
      assert.strictEqual(running(), before - 1);
      assert.deepStrictEqual(Object.keys(ok('report', '--brief')), ['ended', 'cursor', 'limit', 'maxConcurrentPackages', 'running', 'open']);
    }

    // An answered question of a lead that logged done is no longer open.
    ok('plan', '--package', 'p', '--tasks', '5');
    ok('ask', '--package', 'p', '--question', 'Q?', '--timeout', '0.1');
    ok('answer', '--package', 'p', '--answer', 'A');
    ok('done', '--package', 'p', '--rest', '5');
    assert.deepStrictEqual(ok('report').open, []);

    // Stop hook: blocks only for the session of the active run without running background work.
    {
      const logFile = path.join(stateOf(repo), 'run', 'events.jsonl');
      const lines = () => fs.readFileSync(logFile, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
      const hook = (input, cwd = repo) => spawnSync(process.execPath, [runner, 'stop-hook'], { encoding: 'utf8', cwd: root, env: cleanEnv,
        input: typeof input === 'string' ? input : JSON.stringify({ session_id: 's1', cwd, stop_hook_active: false, background_tasks: [], ...input }) });
      const allowed = (input, cwd) => { const res = hook(input, cwd); assert.strictEqual(res.status, 0, res.stderr); assert.strictEqual(res.stdout, ''); };
      const withSession = (id, ...args) => { const res = spawnSync(process.execPath, [runner, args[0], '--repo', repo, ...args.slice(1)],
        { encoding: 'utf8', env: id ? { ...cleanEnv, CLAUDE_CODE_SESSION_ID: id } : cleanEnv }); assert.strictEqual(res.status, 0, res.stderr); };
      ok('end');
      // A low auto-compact window is named at begin, only in Claude Code, and never holds the run.
      const claudeHome = path.join(process.env.HOME, '.claude');
      fs.mkdirSync(claudeHome);
      const begun = env => JSON.parse(spawnSync(process.execPath, [runner, 'begin', '--repo', repo, '--discard'],
        { encoding: 'utf8', env: { ...cleanEnv, CLAUDE_CONFIG_DIR: '', CLAUDE_CODE_AUTO_COMPACT_WINDOW: '', ...env } }).stdout);
      assert.match(begun({ CLAUDE_CODE_SESSION_ID: 's1' }).notice, /auto-compact window is the default/);
      assert.strictEqual(begun({}).notice, undefined);
      assert.strictEqual(begun({ CLAUDE_CODE_SESSION_ID: 's1', CLAUDE_CODE_AUTO_COMPACT_WINDOW: '900000' }).notice, undefined);
      fs.rmdirSync(claudeHome);
      ok('end');
      withSession('s1', 'begin');
      assert.strictEqual(lines().pop().session, 's1');
      const res = hook({});
      assert.strictEqual(res.status, 0);
      const block = JSON.parse(res.stdout);
      assert.deepStrictEqual(Object.keys(block).sort(), ['decision', 'reason']);
      assert.strictEqual(block.decision, 'block');
      assert.ok(block.reason);
      allowed('not json');
      allowed({ background_tasks: undefined });
      allowed({ stop_hook_active: true });
      allowed({ session_id: 'other' });
      allowed({ session_id: undefined });
      allowed({ background_tasks: [{ id: 'a', status: 'running' }] });
      allowed({}, path.join(root, 'no-such-dir'));
      allowed({}, fs.mkdtempSync(path.join(root, 'no-git-')));
      // A git repo without a run log, and a log without begin (condition 3).
      const other = fs.realpathSync(fs.mkdtempSync(path.join(root, 'no-run-')));
      execFileSync('git', ['init', '-q', other]);
      allowed({}, other);
      assert.strictEqual(fs.existsSync(path.join(other, '.qatlas')), false, 'a hook creates no project id');
      const otherRun = path.join(store.ensureState(other), 'run');
      fs.mkdirSync(otherRun, { recursive: true });
      fs.writeFileSync(path.join(otherRun, 'events.jsonl'), JSON.stringify({ type: 'resume', session: 's1' }) + '\n');
      allowed({}, other);
      // Two roots with different state folders: the run of the project folder counts, not the first root's.
      const mixed = spawnSync(process.execPath, [runner, 'stop-hook'], { encoding: 'utf8', cwd: root, env: { ...cleanEnv, CLAUDE_PROJECT_DIR: repo },
        input: JSON.stringify({ session_id: 's1', cwd: other, stop_hook_active: false, background_tasks: [] }) });
      assert.strictEqual(JSON.parse(mixed.stdout).decision, 'block', mixed.stderr);
      allowed({ cwd: undefined });
      // A second session does not resume the run its living session controls; that session itself may.
      const count = lines().length;
      const second = spawnSync(process.execPath, [runner, 'begin', '--repo', repo], { encoding: 'utf8', env: { ...cleanEnv, CLAUDE_CODE_SESSION_ID: 's2' } });
      assert.strictEqual(second.status, 2, second.stdout);
      assert.match(second.stderr, /Run not resumed: session s1 still controls it/);
      assert.strictEqual(lines().length, count, 'a refused begin writes no event');
      withSession('s1', 'begin');
      assert.deepStrictEqual([lines().length, lines().pop().type, lines().pop().session], [count + 1, 'resume', 's1']);
      // A waiting call of the run renews the sign of life; without one the run counts as abandoned.
      abandon();
      supervise(0);
      assert.strictEqual(spawnSync(process.execPath, [runner, 'begin', '--repo', repo], { encoding: 'utf8', env: { ...cleanEnv, CLAUDE_CODE_SESSION_ID: 's2' } }).status, 2);
      abandon();
      // Resume records the new session; the old one no longer blocks.
      withSession('s2', 'begin');
      assert.strictEqual(lines().pop().type, 'resume');
      assert.strictEqual(lines().pop().session, 's2');
      allowed({ session_id: 's1' });
      assert.strictEqual(JSON.parse(hook({ session_id: 's2' }).stdout).decision, 'block');
      // Resume without the variable: no session, so no block.
      withSession(null, 'begin', '--takeover');
      assert.strictEqual('session' in lines().pop(), false);
      allowed({ session_id: 's2' });
      // Only a closed run allows the stop; close needs an ended run, runs the user's hook once and never fails.
      withSession('s1', 'begin', '--discard');
      assert.strictEqual(JSON.parse(hook({}).stdout).decision, 'block');
      refused(/run end first/, 'close');
      ok('plan', '--package', 'c', '--tasks', '1,2');
      ok('log', '--type', 'integrated', '--package', 'c', '--task', '1', '--text', 'abc');
      ok('log', '--type', 'entscheiden', '--text', 'x');
      ok('end');
      assert.strictEqual(JSON.parse(hook({}).stdout).decision, 'block');
      const hookFile = path.join(process.env.HOME, '.qatlas', 'plugins', 'hooks', 'run-end.js');
      const got = path.join(root, 'run-end.json');
      fs.mkdirSync(path.dirname(hookFile), { recursive: true });
      fs.writeFileSync(hookFile, `require('fs').writeFileSync(${JSON.stringify(got)}, require('fs').readFileSync(0, 'utf8'));`);
      // The closing block: refused when missing or empty, stored by close, returned by report --closing.
      const blockFile = path.join(root, 'closing.md');
      fs.writeFileSync(blockFile, '  \n');
      refused(/--block is empty/, 'close', '--block', blockFile);
      refused(/--block cannot be read/, 'close', '--block', path.join(root, 'missing.md'));
      assert.deepStrictEqual(ok('report', '--closing'), { closing: null });
      fs.writeFileSync(blockFile, 'Projekt · run · fertig\n\n**Was musst du entscheiden?**\n1. "x" `y`\n');
      assert.deepStrictEqual(ok('close', '--text', 'done', '--block', blockFile), { closed: true, hook: 'ok' });
      assert.deepStrictEqual(ok('report', '--closing'),
        { closing: 'Projekt · run · fertig\n\n**Was musst du entscheiden?**\n1. "x" `y`' });
      const message = JSON.parse(fs.readFileSync(got, 'utf8'));
      assert.deepStrictEqual([message.event, message.project, message.repo, message.text, message.tasks, message.integrated, message.decisions, message.risks, message.drafts],
        ['run-end', path.basename(repo), repo, 'done', 2, 1, 1, 0, 0]);
      fs.rmSync(got);
      assert.deepStrictEqual(ok('close'), { closed: true, hook: 'skipped' });
      assert.ok(!fs.existsSync(got), 'a repeated close runs no hook');
      allowed({});
      ok('begin');
      assert.deepStrictEqual(ok('report', '--closing'), { closing: null }, 'a new run starts without the old block');
      ok('end');
      fs.writeFileSync(hookFile, 'process.stderr.write("boom\\n"); process.exit(3);');
      assert.deepStrictEqual(ok('close'), { closed: true, hook: 'failed', detail: 'boom' });
      ok('begin');
      ok('end');
      fs.rmSync(hookFile);
      assert.deepStrictEqual(ok('close'), { closed: true, hook: 'none' });
      ok('begin', '--discard');
      assert.strictEqual('session' in lines().pop(), false);
    }

    // Spawn hook: while the run of the session is active, a subagent start needs a combination of the config.
    {
      const home = process.env.HOME;
      const config = path.join(home, '.qatlas', 'plugins', 'config.json');
      const host = {
        lead: { model: 'opus', effort: 'high' },
        worker: { light: { model: 'haiku', effort: null }, standard: { model: 'sonnet', effort: 'medium' }, demanding: { model: 'opus', effort: 'high' } },
      };
      const profiles = { light: 'a', standard: 'b', demanding: 'c' };
      const configure = value => write(config, JSON.stringify({ format: 1, ...value }));
      const hook = (call, more = {}, env = {}) => spawnSync(process.execPath, [runner, 'spawn-hook'], { encoding: 'utf8', cwd: root, env: { ...cleanEnv, HOME: home, ...env },
        input: typeof call === 'string' ? call : JSON.stringify({ session_id: 's1', cwd: repo, tool_name: 'Agent', tool_input: { prompt: 'p', ...call }, ...more }) });
      const allowed = (...args) => { const res = hook(...args); assert.strictEqual(res.status, 0, res.stderr); assert.strictEqual(res.stdout, '', JSON.stringify(args)); };
      const denied = (...args) => {
        const res = hook(...args);
        assert.strictEqual(res.status, 0, res.stderr);
        const output = JSON.parse(res.stdout).hookSpecificOutput;
        assert.deepStrictEqual([output.hookEventName, output.permissionDecision], ['PreToolUse', 'deny'], JSON.stringify(args));
        return output.permissionDecisionReason;
      };
      const lead = { subagent_type: 'qatlas:lead', model: 'opus', effort: 'high' };
      const retired = { subagent_type: 'qatlas:integrator' };
      const inLead = { agent_id: 'a1', agent_type: 'qatlas:lead' };
      // Would be denied in an active run: no role carries this combination.
      const stray = { subagent_type: 'Explore', model: 'haiku' };
      const withSession = id => assert.strictEqual(spawnSync(process.execPath, [runner, 'begin', '--repo', repo, '--discard'],
        { encoding: 'utf8', env: { ...cleanEnv, CLAUDE_CODE_SESSION_ID: id } }).status, 0);
      configure({ run: { profiles, hosts: { 'claude-code': host } } });

      // No run of this session: nothing is checked.
      allowed(stray);
      withSession('s1');
      allowed(stray, { session_id: 'other' });

      // Supervisor: the lead with its role, everything else as a worker with a profile.
      allowed(lead);
      allowed({ subagent_type: 'qatlas:worker', model: 'sonnet', effort: 'medium' });
      allowed({ subagent_type: 'qatlas:worker', model: 'haiku' });
      const reason = denied({ subagent_type: 'qatlas:lead', model: 'opus' });
      assert.ok(reason.includes(config) && reason.includes('subagent_type qatlas:lead') && reason.includes('lead: model opus, effort high') && !reason.includes('integrator')
        && reason.includes('standard: model sonnet, effort medium') && reason.includes('light: model haiku, no effort'), reason);
      denied({ subagent_type: 'qatlas:lead', model: 'fable', effort: 'high' });
      // The lead only with its own combination, and no general type. The retired type has none.
      denied({ ...lead, ...retired });
      denied(retired);
      denied({ ...lead, subagent_type: 'general-purpose' });
      denied({ subagent_type: 'general-purpose' });
      denied(stray);
      denied({ subagent_type: 'fork' });
      denied({ subagent_type: 'qatlas:worker' });
      denied({ subagent_type: 'qatlas:worker', model: 'sonnet', effort: 'high' });
      denied({ subagent_type: 'qatlas:worker', model: 'haiku', effort: 'low' });

      // Lead: only workers. A worker starts nothing.
      allowed({ subagent_type: 'qatlas:worker', model: 'opus', effort: 'high' }, inLead);
      denied(lead, inLead);
      denied(retired, inLead);
      allowed({ subagent_type: 'qatlas:worker', model: 'sonnet', effort: 'medium' }, { agent_id: 'a3', agent_type: 'qatlas:lead' });
      denied({ subagent_type: 'qatlas:worker', model: 'haiku' }, { agent_id: 'a2', agent_type: 'qatlas:worker' });

      // A subagent in a task worktree, also of a nested folder, still belongs to the run.
      const tree = path.join(root, 'tree-' + path.basename(repo));
      git(repo, 'worktree', 'add', '-q', '-b', 'spawn-hook', tree);
      denied({ subagent_type: 'qatlas:worker' }, { ...inLead, cwd: tree });
      const outside = fs.mkdtempSync(path.join(root, 'no-git-'));
      allowed({ subagent_type: 'qatlas:worker' }, { ...inLead, cwd: outside });
      denied({ subagent_type: 'qatlas:worker' }, { ...inLead, cwd: outside }, { CLAUDE_PROJECT_DIR: repo });
      git(repo, 'worktree', 'remove', '--force', tree);
      git(repo, 'branch', '-q', '-D', 'spawn-hook');

      // Other tools, broken input and a config without usable models for this host: nothing is checked.
      allowed(stray, { tool_name: 'Bash' });
      allowed('not json');
      allowed(stray, { tool_input: undefined });
      configure({ run: {} });
      allowed(stray);
      configure({ run: { profiles, hosts: { codex: host } } });
      allowed(stray);
      configure({ run: { profiles, hosts: { 'claude-code': { ...host, lead: 'opus' } } } });
      allowed(stray);
      configure({ team: { profiles, hosts: { 'claude-code': host } } });
      allowed(stray);
      fs.rmSync(config);
      allowed(stray);

      // An ended run checks nothing.
      configure({ run: { profiles, hosts: { 'claude-code': host } } });
      denied(stray);
      ok('end');
      allowed(stray);
      ok('begin', '--discard');
    }

    // Compact hook: paths and command only, for the supervisor or a lead of the session's unclosed run.
    {
      const scripts = path.dirname(runner).split(path.sep).join('/');
      const input = { session_id: 's1', cwd: repo, hook_event_name: 'SessionStart', source: 'compact' };
      const hook = (more = {}, raw) => {
        const res = spawnSync(process.execPath, [runner, 'compact-hook'], { encoding: 'utf8', cwd: root, env: cleanEnv,
          input: raw === undefined ? JSON.stringify({ ...input, ...more }) : raw });
        assert.strictEqual(res.status, 0, res.stderr);
        assert.strictEqual(res.stderr, '');
        return res.stdout;
      };
      const begin = id => assert.strictEqual(spawnSync(process.execPath, [runner, 'begin', '--repo', repo, '--discard'],
        { encoding: 'utf8', env: { ...cleanEnv, CLAUDE_CODE_SESSION_ID: id } }).status, 0);
      begin('s1');
      ok('log', '--type', 'regel', '--text', 'LOGTEXT');
      const shared = hook();
      for (const part of [`${scripts}/../run.md`, `${scripts}/../lead.md`].map(p => path.posix.normalize(p))) assert.ok(shared.includes(part), shared);
      assert.ok(shared.includes(`node "${scripts}/qatlas-run.js" report --repo "${repo}" --notes regel`), shared);
      assert.ok(shared.includes('Projektanweisungen') && shared.includes('Worker') && !shared.includes('LOGTEXT'), shared);
      write(path.join(repo, '.qatlas-brain', 'TESTING.md'), 'x\n');
      const lead = hook({ agent_id: 'a1', agent_type: 'qatlas:lead' });
      assert.ok(lead.includes('/lead.md') && !lead.includes('/run.md'), lead);
      assert.ok(lead.includes(`${repo}/.qatlas-brain/TESTING.md`), lead);
      for (const more of [{ agent_id: 'a2', agent_type: 'qatlas:worker' }, { agent_id: 'a3', agent_type: 'Explore' },
        { session_id: 's2' }, { source: 'startup' }, { source: 'resume' }, { source: 'clear' }, { source: undefined },
        { cwd: root }]) assert.strictEqual(hook(more), '', JSON.stringify(more));
      assert.strictEqual(hook({}, 'not json'), '');
      ok('end');
      assert.ok(hook(), 'an ended run is not closed yet');
      ok('close');
      assert.strictEqual(hook(), '');
      // An unreadable log stays silent: broken lines, then a log that cannot be read at all.
      const log = path.join(stateOf(repo), 'run', 'events.jsonl');
      fs.writeFileSync(log, '{broken\nnull\n');
      assert.strictEqual(hook(), '');
      fs.rmSync(log);
      fs.mkdirSync(log);
      assert.strictEqual(hook(), '');
      fs.rmdirSync(log);
      ok('begin', '--discard');
      fs.rmSync(path.join(repo, '.qatlas-brain'), { recursive: true });
    }

    // Low disk wakes the supervisor once per undershoot and re-arms after recovery.
    const low = () => ok('wait', '--since', '0', '--timeout', '0.1', '--min-free', '1e12').events.length;
    assert.strictEqual(low(), 1);
    assert.strictEqual(low(), 1);
    supervise(0);
    assert.strictEqual(low(), 2);
  }

  process.stdout.write('✓ Qatlas run tools: land, run store and cut check passed.\n');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
