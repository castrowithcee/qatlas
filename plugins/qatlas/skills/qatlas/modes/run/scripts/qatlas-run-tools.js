#!/usr/bin/env node
'use strict';

// Mechanical helper commands for qatlas run. All commands work
// in the git repo of --repo (default: current directory).
// Usage:
//   qatlas-run-tools.js probe --branch <branch> [--base <ref>] [--repo <path>]
//     Dry-run merge: does <branch> merge into <base> cleanly (default: origin/HEAD).
//     Output: {"result":"clean","base","branch","tree"} or {"result":"conflict",...,"files":[...]}.
//     Exit: 0 clean, 1 conflict, 2 usage error, 3 check not possible.
//   qatlas-run-tools.js proof --merge <sha> --head <sha> --base <branch> [--parent <sha>] [--repo <path>]
//     Squash evidence for a merged pull request: fetches <base> from origin (without an origin from the remote
//     the local <base> tracks, else from the only remote) and checks that the merge commit lies on it and
//     carries exactly the change of the head (equal tree, else equal patch-id, else equal to the conflict-free
//     merge of its parent and the head; git >= 2.38, without it this way proves nothing).
//     --parent is the tip of the base before a rebase merge (merge = last rebased commit, must be its
//     ancestor); default <merge>^. A merge commit needs no tool: git merge-base --is-ancestor.
//     Output: {"result":"proven","proof":"tree"|"patch-id"|"merge-tree","merge_sha","head"} or
//     {"result":"unproven","reason",...}. Exit: 0 proven, 7 unproven, 2 usage error, 3 check not possible.

const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const cli = require('./cli-options.js');

// A script that only requires this module reads its own command line first.
if (require.main === module) {
  cli.start('qatlas-run-tools.js', {
    probe: '--branch <branch> [--base <ref>] [--repo <path>]',
    proof: '--merge <sha> --head <sha> --base <branch> [--parent <sha>] [--repo <path>]',
  }, '--repo <path>');
}
const command = process.argv[2];
const { flag } = cli;

const out = value => process.stdout.write(JSON.stringify(value) + '\n');
const fail = (message, code = 1) => { process.stderr.write(message + '\n'); process.exit(code); };
const need = (...names) => names.map(name => flag(name) || fail('Missing: ' + name, 2));
const repo = path.resolve(flag('--repo') || process.cwd());

const git = args => execFileSync('git', ['-C', repo, ...args],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).trim();

const tryGit = args => { try { return git(args); } catch { return null; } };

// The remote that carries <base>: origin if it exists, else the one the local base tracks, else the only one.
function remoteOf(base) {
  const remotes = (tryGit(['remote']) || '').split('\n').filter(Boolean);
  const tracked = tryGit(['config', '--get', `branch.${base}.remote`]);
  if (remotes.includes('origin')) return 'origin';
  if (remotes.includes(tracked)) return tracked;
  return remotes.length === 1 ? remotes[0] : 'origin';
}

// Fetches <base> from its remote; returns {reason} unless the merge commit lies on it.
function onBase(mergeSha, base) {
  const remote = remoteOf(base);
  try { git(['fetch', '--quiet', remote, base]); } catch (error) {
    return { reason: 'git fetch failed: ' + ((error.stderr || error.message) + '').trim() };
  }
  if (tryGit(['merge-base', '--is-ancestor', mergeSha, 'FETCH_HEAD']) === null) {
    return { reason: `merge commit is not on ${remote}/${base}` };
  }
  return null;
}

// The merge commit must lie on the remote <base> and carry exactly the change of the head: equal tree, equal
// patch-id once the base moved, or equal to the merge of its parent and the head once the base also touched
// the head's files (shifted diff context). Returns {proof} or {reason}.
// For a rebase merge, mergeSha is the last rebased commit and parent the base tip before the merge.
function squashProof(mergeSha, sha, base, parent = mergeSha + '^') {
  const off = onBase(mergeSha, base);
  if (off) return off;
  if (tryGit(['merge-base', '--is-ancestor', parent, mergeSha]) === null) return { reason: 'parent is not an ancestor of the merge commit' };
  if (tryGit(['rev-parse', mergeSha + '^{tree}']) === tryGit(['rev-parse', sha + '^{tree}'])) return { proof: 'tree' };
  const patchId = diffArgs => {
    const diff = tryGit(['diff', ...diffArgs]);
    if (!diff) return null;
    const run = spawnSync('git', ['-C', repo, 'patch-id', '--stable'], { input: diff + '\n', encoding: 'utf8', maxBuffer: 1 << 28 });
    return run.status === 0 ? run.stdout.split(/\s/)[0] || null : null;
  };
  const mergeBase = tryGit(['merge-base', parent, sha]);
  const want = patchId([parent, mergeSha]);
  if (want && mergeBase && want === patchId([mergeBase, sha])) return { proof: 'patch-id' };
  // Exit 1 (conflicts) or a git before 2.38 proves nothing here.
  const merged = spawnSync('git', ['-C', repo, 'merge-tree', '--write-tree', parent, sha], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (merged.status === 0 && merged.stdout.split('\n')[0].trim() === tryGit(['rev-parse', mergeSha + '^{tree}'])) return { proof: 'merge-tree' };
  return { reason: 'merge commit content differs from the branch' };
}

function proof() {
  const [mergeSha, head, base] = need('--merge', '--head', '--base');
  for (const ref of [mergeSha, head, base]) if (ref.startsWith('-')) fail('Invalid: a ref must not start with "-"', 2);
  if (!tryGit(['rev-parse', '--verify', '--quiet', head + '^{commit}'])) fail(`Check not possible: head ${head} does not resolve to a commit`, 3);
  const parent = flag('--parent');
  if (parent && parent.startsWith('-')) fail('Invalid: a ref must not start with "-"', 2);
  const result = squashProof(mergeSha, head, base, parent || undefined);
  if (result.proof) return out({ result: 'proven', proof: result.proof, merge_sha: mergeSha, head });
  out({ result: 'unproven', reason: result.reason, merge_sha: mergeSha, head });
  process.exit(7);
}

function probe() {
  const [branch] = need('--branch');
  let base = flag('--base');
  if (!base) {
    try { base = git(['rev-parse', '--abbrev-ref', 'origin/HEAD']); } catch { base = null; }
    if (!base || base === 'origin/HEAD') fail('origin/HEAD cannot be resolved; pass --base', 2);
  }
  const run = spawnSync('git', ['-C', repo, 'merge-tree', '--write-tree', '--name-only', '--no-messages', base, branch],
    { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (run.error || (run.status !== 0 && run.status !== 1)) {
    fail('Check not possible: ' + (run.error ? run.error.message : (run.stderr || '').trim() || 'Exit ' + run.status), 3);
  }
  const lines = run.stdout.split('\n');
  const tree = lines[0].trim();
  if (!/^[0-9a-f]{40,64}$/.test(tree)) fail('Check not possible: unexpected output from git merge-tree', 3);
  if (run.status === 0) { out({ result: 'clean', base, branch, tree }); return; }
  const files = [];
  for (const line of lines.slice(1)) {
    if (line === '') break;
    if (!files.includes(line)) files.push(line);
  }
  out({ result: 'conflict', base, branch, tree, files });
  process.exit(1);
}

const commands = { probe, proof };
if (require.main === module) {
  if (!commands[command]) fail('Commands: ' + Object.keys(commands).join(', '), 2);
  commands[command]();
}

module.exports = { command, repo, flag, out, fail, need, git, tryGit, remoteOf, onBase, squashProof };
