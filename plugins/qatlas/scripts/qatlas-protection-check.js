#!/usr/bin/env node
'use strict';

// Scans the staged diff for secrets and personal data per the effective protection config. The project file
// <repo>/.qatlas/plugins/config.json counts in its staged version, the user file from disk.
// Usage: node qatlas-protection-check.js [--target <repo>] [--print-config] [--allow <id> [--local]]
// Exit: 0 proceed (output only for warn findings), 1 block, 2 ask, 3 check not possible (also outside a repo).
//
// Allowlist: a confirmed personal-data false positive lives in protection.allow (list of objects with file,
// rule, hash) of <repo>/.qatlas/plugins/config.json, read in its staged version, or of the user file
// ~/.qatlas/plugins/config.json, read from disk. hash = first 16 hex chars of SHA-256 over file NUL rule NUL
// text of the added line; the line number does not count and the plain text is not stored in the file.
// Every personal-data finding prints its id (hash) in square brackets. Only personal-data with ask or warn
// can be allowed; secrets and personal-data with block never can. --allow <id> records the staged finding
// with that id in the project file, with --local in the user file (exit 2 if not allowable), and stages
// nothing. An invalid allowlist file yields exit 3.

const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { readConfig, locations, parseConfigText } = require('./runtime/config-loader.js');

const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
const target = path.resolve(flag('--target') || process.cwd());

const SECRET_RULES = [
  ['private-key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['aws-access-key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['github-token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ['gitlab-token', /\bglpat-[A-Za-z0-9_-]{20,}\b/],
  ['slack-token', /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/],
  ['google-api-key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['stripe-key', /\b(?:sk|rk)_live_[0-9A-Za-z]{20,}\b/],
  ['anthropic-key', /\bsk-ant-[A-Za-z0-9_-]{20,}\b/],
  ['jwt', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ['credential-assignment',
    /\b(?:api[_-]?key|secret|token|passw(?:or)?d|client[_-]?secret)\b["']?\s*[:=]\s*["'][^"'\s$<{]{12,}["']/i],
];

const PERSONAL_RULES = [
  ['email', /\b[A-Za-z0-9._%+-]+@(?!(?:example|localhost)\b)[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/],
  ['phone', /(?:^|[^\w])\+\d{1,3}[\s/-]?\(?\d{2,5}\)?(?:[\s/-]?\d{2,}){2,}/],
  ['iban', /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/],
];

function git(args) {
  return execFileSync('git', ['-C', target, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 });
}

function addedLines(diff) {
  const lines = [];
  let file = null;
  let line = 0;
  // Lines the hunk still holds on the new side: within it a row with +++ is content, not a header.
  let left = 0;
  for (const row of diff.split('\n')) {
    if (row.startsWith('diff ')) left = 0;
    if (left > 0 && /^[+ ]/.test(row)) {
      left -= 1;
      if (row[0] === '+' && file && file !== '/dev/null') lines.push({ file, line, text: row.slice(1) });
      line += 1;
      continue;
    }
    if (row.startsWith('+++ ')) { file = row.slice(4).replace(/^b\//, ''); continue; }
    const hunk = /^@@ -\S+ \+(\d+)(?:,(\d+))?/.exec(row);
    if (hunk) { line = Number(hunk[1]); left = Number(hunk[2] ?? 1); }
  }
  return lines;
}

// text: also diff files git holds for binary or that carry the attribute -diff, which else show no line.
const diffLines = (text, ...base) => addedLines(git(['diff', '--cached', '--no-color', '--no-ext-diff', '--unified=0',
  ...(text ? ['--text'] : []), ...base]));

// The other parents of a pending merge commit; empty outside a merge.
function mergeParents() {
  try { return fs.readFileSync(path.resolve(target, git(['rev-parse', '--git-path', 'MERGE_HEAD']).trim()), 'utf8').split(/\s+/).filter(Boolean); }
  catch { return []; }
}

// In a merge a line counts only if it is new against every parent: what a merged-in branch already holds
// is not part of this change.
function stagedLines(parents, text = false) {
  let lines = diffLines(text);
  for (const parent of parents) {
    const added = new Set(diffLines(text, parent).map(entry => entry.file + '\0' + entry.text));
    lines = lines.filter(entry => added.has(entry.file + '\0' + entry.text));
  }
  return lines;
}

function scan(lines, rules) {
  const found = [];
  for (const entry of lines) {
    // UTF-16 text puts a NUL between its letters.
    const plain = entry.text.replace(/\0/g, '');
    for (const [rule, pattern] of rules) {
      if (!pattern.test(plain)) continue;
      const hash = crypto.createHash('sha256').update(entry.file + '\0' + rule + '\0' + entry.text)
        .digest('hex').slice(0, 16);
      found.push({ item: entry.file + ':' + entry.line + ' ' + rule, file: entry.file, line: entry.line, rule, hash });
    }
  }
  return found;
}

// The project file counts only in its staged copy, levels and allowlist alike, so an unstaged edit in the
// repo can neither relax the check nor suppress a finding. null: the file is not in the index.
function stagedText(file) {
  try { return git(['show', ':' + path.relative(root, file).split(path.sep).join('/')]); }
  catch { return null; }
}

// The user file and --allow read from disk.
function readAllow(file, staged) {
  let source;
  if (staged) {
    source = stagedText(file);
    if (source === null) return { entries: [], problems: [] };
  } else {
    try { source = fs.readFileSync(file, 'utf8'); }
    catch (error) {
      if (error && error.code === 'ENOENT') return { entries: [], problems: [] };
      return { entries: [], problems: [file + ': ' + error.message] };
    }
  }
  const bad = (text) => ({ entries: [], problems: [file + ': ' + text] });
  let value;
  try { value = parseConfigText(source); } catch (error) { return bad(error.message); }
  const list = value.protection && value.protection.allow !== undefined ? value.protection.allow : [];
  if (!Array.isArray(list)) return bad('protection.allow must be a list.');
  const entries = [];
  for (const entry of list) {
    const valid = entry && typeof entry === 'object' && !Array.isArray(entry)
      && Object.keys(entry).length === 3
      && ['file', 'rule', 'hash'].every(key => typeof entry[key] === 'string' && entry[key]);
    if (!valid) return bad('every entry in protection.allow needs exactly the strings file, rule and hash.');
    entries.push({ file: entry.file, rule: entry.rule, hash: entry.hash });
  }
  return { entries, problems: [], value };
}

// The environment without a repo of the caller, which would win over -C.
const OWN_REPO = () => {
  const env = { ...process.env };
  for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_EXTERNAL_DIFF']) delete env[name];
  return env;
};

// gitleaks if installed: `git` from 8.19, `protect` and `detect` before. null: not usable. Without range it
// reads what is staged, else the commits of that range.
function gitleaks(repo, range = null) {
  const report = path.join(os.tmpdir(), 'qatlas-gitleaks-' + process.pid + '.json');
  const options = ['--redact', '--no-banner', '--report-format', 'json', '--report-path', report];
  const scope = range ? ['--log-opts=' + range.join(' ')] : ['--staged'];
  const variants = [['git', ...scope, ...options, repo], [range ? 'detect' : 'protect', ...scope, ...options, '--source', repo]];
  for (const args of variants) {
    const result = spawnSync('gitleaks', args, { encoding: 'utf8', ...(range && { timeout: 60000, env: OWN_REPO() }) });
    try {
      if (result.error) return null;
      if (result.status !== 0 && result.status !== 1) continue;
      const findings = JSON.parse(fs.readFileSync(report, 'utf8') || '[]');
      return findings.map(item => ({ at: item.File + ':' + item.StartLine, item: item.File + ':' + item.StartLine + ' ' + item.RuleID }));
    } catch {
      // No readable report: this version does not know the call; try the older one.
      continue;
    } finally {
      try { fs.unlinkSync(report); } catch { /* no report written */ }
    }
  }
  return null;
}

let root = null;

function main() {
  try { root = git(['rev-parse', '--show-toplevel']).trim(); } catch { /* not a git repo */ }

  const projectFile = root ? locations(root).projectConfigFile : null;
  // --print-config shows the files as they are on disk.
  const state = root && !argv.includes('--print-config')
    ? readConfig(root, { projectText: stagedText(projectFile) }) : readConfig(root || target);
  if (!state.protectionValid) {
    process.stdout.write('protection: check not possible, invalid configuration.\n'
      + state.problems.map(line => '- ' + line).join('\n') + '\n');
    process.exit(3);
  }
  const protection = state.config.protection;
  if (argv.includes('--print-config')) {
    process.stdout.write(JSON.stringify(protection) + '\n');
    process.exit(0);
  }
  if (!root) {
    process.stdout.write('protection: check not possible, ' + target + ' is not inside a git repository.\n');
    process.exit(3);
  }

  let lines;
  let secretLines;
  let parents;
  try {
    parents = mergeParents();
    lines = stagedLines(parents);
    // Secrets are searched in every staged file; personal data only in what git diffs as text, as binary
    // noise would match its looser patterns.
    secretLines = stagedLines(parents, true);
  } catch {
    process.stdout.write('protection: check not possible, staged diff not readable.\n');
    process.exit(3);
  }

  const recording = argv.includes('--allow');
  const userFile = locations().configFile;
  const allowFile = argv.includes('--local') ? userFile : projectFile;
  const sources = recording ? [readAllow(allowFile, false)] : [readAllow(projectFile, true), readAllow(userFile, false)];
  const problems = sources.flatMap(source => source.problems);
  if (problems.length) {
    process.stdout.write('protection: check not possible, invalid allowlist file.\n'
      + problems.map(line => '- ' + line).join('\n') + '\n');
    process.exit(3);
  }
  const allow = { entries: sources.flatMap(source => source.entries), value: sources[0].value };
  const allowable = ['ask', 'warn'].includes(protection['personal-data']);

  const allowHash = flag('--allow');
  if (recording) {
    const hit = allowHash && allowable
      ? scan(lines, PERSONAL_RULES).find(entry => entry.hash === allowHash) : null;
    if (!hit) {
      process.stdout.write('protection: id ' + (allowHash || '(missing)') + ' is no allowable personal-data '
        + 'finding in the staged diff (only ask or warn); nothing recorded.\n');
      process.exit(2);
    }
    const known = allow.entries.some(e => e.file === hit.file && e.rule === hit.rule && e.hash === hit.hash);
    if (!known) {
      const value = allow.value || { format: 1 };
      value.protection = { ...value.protection, allow: allow.entries.concat([{ file: hit.file, rule: hit.rule, hash: hit.hash }]) };
      fs.mkdirSync(path.dirname(allowFile), { recursive: true });
      fs.writeFileSync(allowFile, JSON.stringify(value, null, 2) + '\n');
    }
    process.stdout.write(allowFile + '\n');
    process.exit(0);
  }

  const results = [];
  if (protection.secrets !== 'allow') {
    let leaks = gitleaks(root);
    // gitleaks diffs against HEAD only; in a merge keep its findings on lines new against every parent.
    if (leaks && parents.length) {
      const fresh = new Set(lines.map(entry => entry.file + ':' + entry.line));
      leaks = leaks.filter(hit => fresh.has(hit.at));
    }
    // The built-in rules always run: an allow comment or ignore file of gitleaks must not clear a finding.
    const seen = new Set((leaks || []).map(hit => hit.at));
    const own = scan(secretLines, SECRET_RULES).filter(hit => !seen.has(hit.file + ':' + hit.line));
    results.push(['secrets', protection.secrets, (leaks || []).concat(own)]);
  }
  if (protection['personal-data'] !== 'allow') {
    const found = scan(lines, PERSONAL_RULES)
      .filter(hit => !(allowable
        && allow.entries.some(e => e.file === hit.file && e.rule === hit.rule && e.hash === hit.hash)))
      .map(hit => ({ item: hit.item + ' [' + hit.hash + ']' }));
    results.push(['personal-data', protection['personal-data'], found]);
  }

  const hits = results.filter(([, , found]) => found.length);
  if (!hits.length) process.exit(0);

  for (const [category, level, found] of hits) {
    process.stdout.write(category + ' (' + level + '):\n' + found.map(hit => '- ' + hit.item).join('\n') + '\n');
  }
  const levels = hits.map(([, level]) => level);
  process.exit(levels.includes('block') ? 1 : levels.includes('ask') ? 2 : 0);
}

// For other scripts: the secret findings among the added lines of a unified diff.
const scanSecrets = diff => scan(addedLines(diff), SECRET_RULES).map(hit => ({ item: hit.item }));

// The findings in the commits of a range, such as ['origin/main..HEAD'], each commit on its own: what a later one
// removed is still in the history. A merge counts with what it adds to the automatic result. The messages go to the
// remote as well. No setting of the user and no attribute of a file may hide a line.
function scanRange(repo, range, kind) {
  const log = (...options) => execFileSync('git', ['-C', repo, '-c', 'log.showRoot=true', 'log', '--no-color', ...options, ...range, '--'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28, env: OWN_REPO() });
  const messages = log('-s', '--format=%x01%h%n%B').split('\x01').slice(1).flatMap(entry => {
    const [id, ...rows] = entry.split('\n');
    return rows.map((text, index) => ({ file: 'message of commit ' + id, line: index + 1, text }));
  });
  const lines = messages.concat(addedLines(log('-p', '--remerge-diff', '--format=', '--no-ext-diff', '--no-textconv',
    '--text', '--unified=0')));
  if (kind === 'secrets') {
    return [...new Set([...(gitleaks(repo, range) || []), ...scan(lines, SECRET_RULES)].map(hit => hit.item))];
  }
  // Binary noise would match the looser patterns; text holds no such control characters.
  const readable = lines.filter(entry => !/[\x01-\x08\x0e-\x1f]/.test(entry.text));
  const allowed = [readAllow(locations(repo).projectConfigFile, false), readAllow(locations().configFile, false)]
    .flatMap(source => source.entries);
  return [...new Set(scan(readable, PERSONAL_RULES).filter(hit => !allowed.some(entry => entry.file === hit.file
    && entry.rule === hit.rule && entry.hash === hit.hash)).map(hit => hit.item))];
}

if (require.main === module) main();

module.exports = { scanSecrets, scanRange };
