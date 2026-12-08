#!/usr/bin/env node
'use strict';

// Mechanical helper commands for qatlas run. All commands work
// in the git repo of --repo (default: current directory).
// Usage:
//   qatlas-run-tools.js probe --branch <branch> [--base <ref>] [--repo <path>]
//     Dry-run merge: does <branch> merge into <base> cleanly (default: origin/HEAD).
//     Output: {"result":"clean","base","branch","tree"} or {"result":"conflict",...,"files":[...]}.
//     Exit: 0 clean, 1 conflict, 2 usage error, 3 check not possible.
//   qatlas-run-tools.js land --pr <number> --report <file> [--resolved] [--timeout <s>] [--interval <s>]
//       [--repo <path>]
//     Integrates one pull request via gh: reads branch, pr-title, pr-body and merge-method (and the optional head) from the
//     report frontmatter, checks that the PR head is the head the report vouches for (frontmatter "head",
//     else the local branch tip), waits until no check of the PR is running (transient gh errors are retried,
//     at most 5 in a row), merges with --match-head-commit (one retry) in the form of the report field
//     "merge-method" (merge | squash | rebase; missing or anything else exits 2; --subject/--body not for
//     rebase), proves the merge and only then deletes the remote branch. Proof: squash (merge tree equals PR
//     head tree, else equal patch-id, else equal to the conflict-free merge of its parent and the PR head);
//     merge (merge commit on origin/<base> with the PR head as ancestor: "ancestor"); rebase (the same ways as
//     squash, with the tip of origin/<base> fetched right before the merge instead of the merge commit's parent,
//     and the reported merge commit being the last rebased commit).
//     Does not open PRs or touch local worktrees/branches.
//     A PR head ahead of the vouched head is accepted if the vouched head is its ancestor and the commits in
//     between are merge commits or already on origin/<base> (e.g. GitHub "Update branch"); any new own
//     commit stays head-mismatch, as does a merge whose tree is not the conflict-free merge of its two
//     parents (needs git >= 2.38, else exit 3). The PR head is fetched via origin pull/<number>/head. Merge, proof and
//     deletion then use the PR head.
//     With --resolved the lead confirms that a merge in between carries its own resolution of a conflict
//     with the base: the tree of such a merge is not checked, and the local branch tip may be the PR head.
//     A PR that reports no check counts as one still running: land keeps waiting and ends with "timeout" (reason
//     says no check was reported). A PR without any check is never merged.
//     Output: {"pr","result","merge_sha","proof":"tree"|"patch-id"|"merge-tree"|"ancestor"|null,"branch_deleted",...}; result is
//     merged | ci-fail | timeout | head-mismatch | merge-failed | proof-failed; "reason" explains failures.
//     Exit: 0 merged, 1 ci-fail, 4 timeout, 5 head-mismatch, 6 merge-failed, 7 proof-failed,
//     2 usage error (also missing frontmatter or field), 3 gh/git check not possible.
//   qatlas-run-tools.js proof --merge <sha> --head <sha> --base <branch> [--parent <sha>] [--repo <path>]
//     Squash evidence without gh, for a pull request merged by other means: fetches origin <base> and checks
//     that the merge commit lies on it and carries exactly the change of the head (equal tree, else equal
//     patch-id, else equal to the conflict-free merge of its parent and the head; git >= 2.38, without it this
//     way proves nothing). --parent is the tip of the base before a rebase merge (merge = last rebased commit,
//     must be its ancestor); default <merge>^. A merge commit needs no tool: git merge-base --is-ancestor. Output: {"result":"proven","proof":"tree"|"patch-id"|"merge-tree","merge_sha","head"} or
//     {"result":"unproven","reason",...}. Exit: 0 proven, 7 unproven, 2 usage error, 3 check not possible.

const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { parseFrontmatter } = require('./handover-frontmatter.js');

const argv = process.argv.slice(2);
const command = argv[0];
const opts = argv.slice(1);
const flag = name => { const i = opts.indexOf(name); return i >= 0 ? opts[i + 1] : null; };

const out = value => process.stdout.write(JSON.stringify(value) + '\n');
const fail = (message, code = 1) => { process.stderr.write(message + '\n'); process.exit(code); };
const need = (...names) => names.map(name => flag(name) || fail('Missing: ' + name, 2));
const repo = path.resolve(flag('--repo') || process.cwd());
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const number = (name, fallback) => {
  const raw = flag(name);
  if (raw === null) return fallback;
  const value = Number(raw);
  return /^\d+(\.\d+)?$/.test(raw) && value > 0 ? value : fail(`Invalid: ${name} needs a positive number`, 2);
};

const git = args => execFileSync('git', ['-C', repo, ...args],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).trim();

const tryGit = args => { try { return git(args); } catch { return null; } };

// Fetches origin/<base>; returns {reason} unless the merge commit lies on it.
function onBase(mergeSha, base) {
  try { git(['fetch', '--quiet', 'origin', base]); } catch (error) {
    return { reason: 'git fetch failed: ' + ((error.stderr || error.message) + '').trim() };
  }
  if (tryGit(['merge-base', '--is-ancestor', mergeSha, 'FETCH_HEAD']) === null) {
    return { reason: `merge commit is not on origin/${base}` };
  }
  return null;
}

// Merge commit form: the PR head must be an ancestor of the merge commit on origin/<base>.
function ancestorProof(mergeSha, sha, base) {
  const off = onBase(mergeSha, base);
  if (off) return off;
  return tryGit(['merge-base', '--is-ancestor', sha, mergeSha]) === null
    ? { reason: 'pull request head is not an ancestor of the merge commit' } : { proof: 'ancestor' };
}

// The merge commit must lie on origin/<base> and carry exactly the change of the head: equal tree, equal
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

// Polls the checks of a pull request until none is pending. Returns {state, checks, retries} with state
// pass, fail or timeout; no check at all is waited for like a pending one. Exits 3 when gh is unusable.
function waitForChecks(pr, timeout, interval) {
  const deadline = Date.now() + timeout;
  const view = list => list.map(({ name, bucket, link }) => ({ name, bucket, link }));
  let retries = 0, streak = 0, first = true, checks = [], lastError = '';

  for (;;) {
    const run = spawnSync('gh', ['pr', 'checks', pr, '--json', 'name,state,bucket,link'],
      { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 26 });
    if (run.error && run.error.code === 'ENOENT') fail('gh is missing; install the GitHub CLI', 3);
    const stderr = (run.stderr || '').trim();
    let parsed = null;
    try { parsed = JSON.parse(run.stdout); } catch { parsed = null; }
    if (Array.isArray(parsed)) {
      streak = 0;
      checks = parsed;
      if (checks.some(c => c.bucket === 'fail' || c.bucket === 'cancel')) return { state: 'fail', checks: view(checks), retries };
      if (checks.length && !checks.some(c => c.bucket === 'pending')) return { state: 'pass', checks: view(checks), retries };
    } else if (/no checks reported/i.test(stderr)) {
      streak = 0;
      checks = [];
    } else {
      if (first && /gh auth login|not logged in|authentication|GH_TOKEN/i.test(stderr)) {
        fail('gh is not logged in: ' + stderr, 3);
      }
      lastError = stderr || (run.error ? run.error.message : 'no valid JSON output');
      streak += 1;
      retries += 1;
      if (streak >= 5) fail('gh pr checks failed 5 times in a row: ' + lastError, 3);
    }
    first = false;
    if (Date.now() + interval > deadline) return { state: 'timeout', checks: view(checks), retries };
    sleep(interval);
  }
}

const LAND_EXIT = { merged: 0, 'ci-fail': 1, timeout: 4, 'head-mismatch': 5, 'merge-failed': 6, 'proof-failed': 7 };

function land() {
  const [pr, reportFile] = need('--pr', '--report');
  if (!/^\d+$/.test(pr)) fail('Invalid: --pr needs a number', 2);
  const timeout = number('--timeout', 3600) * 1000;
  const interval = number('--interval', 20) * 1000;
  const resolved = opts.includes('--resolved');

  let text;
  try { text = fs.readFileSync(reportFile, 'utf8'); } catch (error) { fail('Report not readable: ' + error.message, 2); }
  let parsed;
  try { parsed = parseFrontmatter(text); } catch (error) {
    if (error.kind === 'load') fail('Check not possible: YAML parser not loadable (' + error.message + ').', 3);
    fail('Report frontmatter invalid: ' + error.message, 2);
  }
  if (!parsed) fail('Report has no frontmatter', 2);
  const field = key => typeof parsed.data[key] === 'string' && parsed.data[key].trim()
    ? parsed.data[key].trim() : fail(`Report frontmatter: "${key}" must be a non-empty string`, 2);
  const branch = field('branch'), title = field('pr-title'), body = field('pr-body');
  // No default: a merge in the wrong form cannot be taken back.
  const method = parsed.data['merge-method'];
  if (!['merge', 'squash', 'rebase'].includes(method)) fail('Report frontmatter: "merge-method" must be merge, squash or rebase', 2);
  // Refs come from an untrusted report: they reach git only as arguments and may not start with "-".
  const safeRef = (ref, what) => ref.startsWith('-') ? fail(`Invalid: ${what} must not start with "-"`, 2) : ref;
  safeRef(branch, 'branch');
  const vouchedHead = parsed.data.head === undefined ? null : safeRef(field('head'), 'head');

  const gh = args => {
    const run = spawnSync('gh', args, { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 26 });
    if (run.error && run.error.code === 'ENOENT') fail('gh is missing; install the GitHub CLI', 3);
    return run;
  };
  const ghJson = (args, what) => {
    const run = gh(args);
    try { if (run.status === 0) return JSON.parse(run.stdout); } catch { /* handled below */ }
    return fail(`Check not possible: ${what} failed: ${(run.stderr || '').trim() || 'no valid JSON output'}`, 3);
  };
  const gitOr3 = args => {
    try { return git(args); } catch (error) {
      return fail('Check not possible: git ' + args[0] + ' failed: ' + ((error.stderr || error.message) + '').trim(), 3);
    }
  };
  const finish = (state, extra = {}) => {
    out({ pr: Number(pr), result: state, merge_sha: null, proof: null, branch_deleted: false, ...extra });
    process.exit(LAND_EXIT[state]);
  };

  // 2. The head the report vouches for must be the head GitHub will merge.
  const tip = tryGit(['rev-parse', '--verify', '--quiet', branch + '^{commit}']);
  const vouched = vouchedHead === null ? tip : tryGit(['rev-parse', '--verify', '--quiet', vouchedHead + '^{commit}']);
  if (!vouched) fail(`Check not possible: ${vouchedHead === null ? 'branch ' + branch : 'head ' + vouchedHead} does not resolve to a commit`, 3);
  const info = ghJson(['pr', 'view', pr, '--json', 'headRefOid,headRefName,state,baseRefName'], 'gh pr view');
  if (info.state !== 'OPEN') finish('head-mismatch', { reason: `pull request is ${info.state}`, head: info.headRefOid, branch_sha: vouched });
  if (tip && tip !== vouched && !(resolved && tip === info.headRefOid)) {
    finish('head-mismatch', { reason: 'report head differs from branch', head: info.headRefOid, branch_sha: tip });
  }
  const base = safeRef(String(info.baseRefName || ''), 'base');
  if (!base) fail('Check not possible: pull request has no base branch', 3);
  // The PR head was moved on the remote (e.g. "Update branch"): accepted only if it adds nothing of its own
  // to the vouched head, i.e. every commit in between is a merge or already on origin/<base>.
  const sha = info.headRefOid;
  if (sha !== vouched) {
    if (tryGit(['fetch', '--quiet', 'origin', `pull/${pr}/head`]) === null || tryGit(['rev-parse', 'FETCH_HEAD^{commit}']) !== sha) {
      finish('head-mismatch', { reason: 'pull request head not fetchable', head: sha, branch_sha: vouched });
    }
    gitOr3(['fetch', '--quiet', 'origin', base]);
    const baseTip = gitOr3(['rev-parse', 'FETCH_HEAD^{commit}']);
    const ahead = tryGit(['merge-base', '--is-ancestor', vouched, sha]) !== null
      && tryGit(['rev-list', '--no-merges', `${vouched}..${sha}`, '^' + baseTip]) === '';
    if (!ahead) finish('head-mismatch', { reason: 'pull request head differs from branch', head: sha, branch_sha: vouched });
    // A merge in between must be a plain two-parent merge: its tree equals the conflict-free merge of its parents.
    for (const merge of gitOr3(['rev-list', '--merges', `${vouched}..${sha}`]).split('\n').filter(Boolean)) {
      const parents = gitOr3(['rev-list', '--parents', '-n', '1', merge]).split(' ').slice(1);
      const mismatch = reason => finish('head-mismatch', { reason: `merge ${merge} ${reason}`, head: sha, branch_sha: vouched });
      if (parents.length !== 2) mismatch('has ' + parents.length + ' parents');
      if (resolved) continue;
      const run = spawnSync('git', ['-C', repo, 'merge-tree', '--write-tree', ...parents], { encoding: 'utf8', maxBuffer: 1 << 28 });
      if (run.error || (run.status !== 0 && run.status !== 1)) {
        fail('Check not possible: git merge-tree --write-tree failed (git >= 2.38 needed): ' + (run.error ? run.error.message : (run.stderr || '').trim() || 'Exit ' + run.status), 3);
      }
      if (run.status === 1) mismatch('has conflicts between its parents (resolution is an own change)');
      if (run.stdout.split('\n')[0].trim() !== gitOr3(['rev-parse', merge + '^{tree}'])) mismatch('contains changes beyond the merge of its parents');
    }
  }

  // 3. CI
  const ci = waitForChecks(pr, timeout, interval);
  if (ci.state === 'fail' || ci.state === 'timeout') finish(ci.state === 'fail' ? 'ci-fail' : 'timeout', {
    checks: ci.checks, ...(ci.state === 'timeout' && !ci.checks.length ? { reason: 'no check was reported before the timeout' } : {}),
  });

  // 4. Merge with one retry; --match-head-commit refuses a head that moved after the comparison. A failed
  // call may still have merged on GitHub (e.g. a dropped connection), so the PR state decides.
  // A rebase merge is proven against the base tip held right before the merge.
  const before = method === 'rebase' ? (gitOr3(['fetch', '--quiet', 'origin', base]), gitOr3(['rev-parse', 'FETCH_HEAD^{commit}'])) : null;
  const mergeArgs = ['pr', 'merge', pr, '--' + method, ...(method === 'rebase' ? [] : ['--subject', title, '--body', body]),
    '--match-head-commit', sha];
  const isMerged = () => {
    const run = gh(['pr', 'view', pr, '--json', 'state']);
    try { return run.status === 0 && JSON.parse(run.stdout).state === 'MERGED'; } catch { return false; }
  };
  let merged = gh(mergeArgs);
  if (merged.status !== 0 && !isMerged()) {
    sleep(2000);
    merged = gh(mergeArgs);
    if (merged.status !== 0 && !isMerged()) {
      finish('merge-failed', { reason: (merged.stderr || '').trim() || 'gh pr merge failed' });
    }
  }

  // 5. Evidence per form
  const view = ghJson(['pr', 'view', pr, '--json', 'mergeCommit'], 'gh pr view');
  const mergeSha = view.mergeCommit && view.mergeCommit.oid;
  if (typeof mergeSha !== 'string' || !/^[0-9a-f]{40,64}$/.test(mergeSha)) {
    finish('proof-failed', { reason: 'merge commit not reported by gh' });
  }
  const { proof: squash, reason: unproven } = method === 'merge' ? ancestorProof(mergeSha, sha, base)
    : squashProof(mergeSha, sha, base, before || undefined);
  if (!squash) finish('proof-failed', { merge_sha: mergeSha, reason: unproven });

  // 6. Only with proof: delete the remote branch.
  let deleted = false, reason;
  try { git(['push', 'origin', '--delete', branch]); deleted = true; } catch (error) {
    reason = ((error.stderr || error.message) + '').trim();
  }
  const extra = deleted ? {} : { branch_delete_reason: reason };
  out({ pr: Number(pr), result: 'merged', merge_sha: mergeSha, proof: squash, branch_deleted: deleted, ...extra });
}

const commands = { probe, land, proof };
if (!commands[command]) fail('Commands: ' + Object.keys(commands).join(', '), 2);
commands[command]();
