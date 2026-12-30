#!/usr/bin/env node
'use strict';

// Keeps text and code equal where both state the same fact. Read-only: it parses the shipped files and
// runs nothing of them.

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const plugin = path.resolve(__dirname, '..', 'plugins', 'qatlas');
const read = (...parts) => fs.readFileSync(path.join(plugin, ...parts), 'utf8');
const evaluate = source => new Function('return (' + source + ');')();
const mentions = (text, word) => new RegExp('(?<![\\w-])' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w-])').test(text);

// Status transitions: the list in the backlog norm against the table of the backlog script.
{
  const script = read('scripts', 'qatlas-backlog.js').match(/const WAYS = (\{[\s\S]*?\n\});/);
  assert.ok(script, 'qatlas-backlog.js no longer declares the table WAYS as an object literal.');
  const coded = evaluate(script[1]);

  const norm = read('skills', 'qatlas-core-backlog', 'SKILL.md');
  const start = norm.indexOf('Zulässige Wege:');
  assert.ok(start >= 0, 'The backlog norm no longer has the list "Zulässige Wege".');
  const written = Object.fromEntries(Object.keys(coded).map(status => [status, new Set()]));
  const list = norm.slice(start).split('\n').slice(1);
  let seen = 0;
  for (const line of list) {
    const way = line.match(/^- `([^`]+) -> ([^`]+)`/);
    if (!way) { if (seen && /^- /.test(line)) break; continue; }
    seen++;
    for (const from of way[1].split('|').map(part => part.trim())) {
      for (const to of way[2].split('|').map(part => part.trim())) (written[from] ||= new Set()).add(to);
    }
  }
  assert.ok(seen, 'The list "Zulässige Wege" has no line of the form `a -> b | c`.');
  const sorted = ways => Object.fromEntries(Object.keys(ways).sort().map(status => [status, [...ways[status]].sort()]));
  assert.deepStrictEqual(sorted(written), sorted(coded),
    'The transitions of the backlog norm (actual) differ from WAYS in qatlas-backlog.js (expected).');
}

// Event types of a run: every type the control script counts or evaluates is named in the role texts.
{
  const run = ['skills', 'qatlas', 'modes', 'run'];
  const script = read(...run, 'scripts', 'qatlas-run.js');
  const counted = script.match(/const counts = (\{[^}]*\});/);
  assert.ok(counted, 'qatlas-run.js no longer declares the counted log types as the object literal counts.');
  const evaluated = [...script.matchAll(/\bcount\('([a-z][a-z0-9-]*)'\)/g)].map(match => match[1]);
  assert.ok(evaluated.length, 'qatlas-run.js no longer evaluates note types with count(\'<type>\').');
  const texts = fs.readdirSync(path.join(plugin, ...run)).filter(name => name.endsWith('.md'))
    .map(name => read(...run, name)).join('\n');
  for (const type of new Set([...Object.keys(evaluate(counted[1])), ...evaluated])) {
    assert.ok(mentions(texts, type), `qatlas-run.js counts the event type ${type}, but no text of the run names it.`);
  }
}

// Log types: the control script accepts exactly the types the role texts name.
{
  const run = ['skills', 'qatlas', 'modes', 'run'];
  const script = read(...run, 'scripts', 'qatlas-run.js').match(/const LOG_TYPES = (\[[^\]]*\]);/);
  assert.ok(script, 'qatlas-run.js no longer declares the log types as the array literal LOG_TYPES.');
  const coded = evaluate(script[1]);
  const named = new Set();
  for (const name of fs.readdirSync(path.join(plugin, ...run)).filter(n => n.endsWith('.md'))) {
    const text = read(...run, name);
    for (const match of text.matchAll(/--(?:type|notes)\s+([a-z][a-z-]*)/g)) named.add(match[1]);
    // The paragraph of the role files that lists what goes into the closing block; draft and review are statuses.
    for (const paragraph of text.split('\n\n').filter(p => /log --type <type>/.test(p))) {
      for (const match of paragraph.matchAll(/`([a-z]+)`/g)) if (!['draft', 'review'].includes(match[1])) named.add(match[1]);
    }
  }
  assert.deepStrictEqual([...named].sort(), [...coded].sort(),
    'The log types of the run texts (actual) differ from LOG_TYPES in qatlas-run.js (expected).');
}

// Task sizes: the list of the backlog norm against the table of the control script.
{
  const script = read('skills', 'qatlas', 'modes', 'run', 'scripts', 'qatlas-run.js').match(/const SIZE_POINTS = (\{[^}]*\});/);
  assert.ok(script, 'qatlas-run.js no longer declares the table SIZE_POINTS as an object literal.');
  const norm = read('skills', 'qatlas-core-backlog', 'references', 'task-cutting.md');
  const start = norm.indexOf('## Größe');
  assert.ok(start >= 0, 'task-cutting.md no longer has the section "Größe".');
  const written = [...norm.slice(start).matchAll(/^- `([^`]+)`:/gm)].map(match => match[1].replace(/ /g, '-'));
  assert.deepStrictEqual(written.sort(), Object.keys(evaluate(script[1])).sort(),
    'The sizes of the backlog norm (actual) differ from SIZE_POINTS in qatlas-run.js (expected).');
}

// Command card: every mode of the three routers stands on the card.
{
  const card = read('skills', 'qatlas-help', 'references', 'card.md');
  for (const router of ['qatlas', 'qatlas-core', 'qatlas-mode']) {
    const hint = read('skills', router, 'SKILL.md').match(/^argument-hint:\s*"\[([^\]]+)\]/m);
    assert.ok(hint, `${router}/SKILL.md has no argument-hint that starts with its modes.`);
    for (const mode of hint[1].split('|')) {
      assert.ok(mentions(card, router + ' ' + mode), `card.md lacks the call ${router} ${mode} from the argument-hint of ${router}.`);
    }
  }
}

// Naming rule: the prefix examples of the structure reference match prefixOf of the knowledge checks.
{
  const script = read('scripts', 'runtime', 'knowledge-checks.js').match(/const prefixOf = ([^;]+);/);
  assert.ok(script, 'knowledge-checks.js no longer declares prefixOf in one statement.');
  const prefixOf = evaluate(script[1]);
  const structure = read('skills', 'qatlas-core-filing', 'references', 'structure.md');
  const section = (structure.split(/^## Dateinamen$/m)[1] || '').split(/^## /m)[0];
  assert.ok(section, 'structure.md no longer has the section "Dateinamen".');

  const examples = section.match(/Das Präfix ist der Name ihres\s+Ordners, etwa ([^.]+)\./);
  assert.ok(examples, 'The section "Dateinamen" no longer lists prefix examples after "etwa".');
  const named = [...examples[1].matchAll(/`([a-z-]+)-`/g)].map(match => match[1]);
  assert.ok(named.length, 'The prefix examples are no longer written as `<name>-`.');
  for (const folder of named) {
    assert.strictEqual(prefixOf(folder) + '-', folder + '-', `structure.md gives ${folder}- as the prefix of ${folder}/.`);
  }

  const special = [...section.matchAll(/Nur bei `([a-z-]+)\/` lautet es\s+`([a-z-]+-)`/g)].map(match => [match[1], match[2]]);
  for (const [folder, prefix] of special) {
    assert.strictEqual(prefixOf(folder) + '-', prefix, `structure.md gives ${prefix} as the prefix of ${folder}/.`);
  }
  // Every folder prefixOf treats on its own is one of the stated exceptions.
  for (const [, folder] of script[1].matchAll(/folder === '([^']+)'/g)) {
    assert.ok(special.some(([name]) => name === folder), `prefixOf treats ${folder}/ on its own, but structure.md does not state it.`);
  }
}

// Reserved files: the list of the knowledge checks against the table, the core questions and the library.
{
  const checks = read('scripts', 'runtime', 'knowledge-checks.js');
  const script = checks.match(/const RESERVED = (\[[\s\S]*?\]);/);
  assert.ok(script, 'knowledge-checks.js no longer declares RESERVED as an array literal.');
  const coded = evaluate(script[1]);
  const outside = checks.match(/const LIBRARY_RESERVED = RESERVED\.filter\(name => !(\[[^\]]*\])\.includes\(name\)\);/);
  assert.ok(outside, 'knowledge-checks.js no longer derives LIBRARY_RESERVED from a list of excluded names.');
  const library = coded.filter(name => !evaluate(outside[1]).includes(name));
  const same = (found, expected, where) => assert.deepStrictEqual([...found].sort(), [...expected].sort(),
    where + ' names other reserved files than knowledge-checks.js.');
  const names = text => [...text.matchAll(/`([A-Z]+\.md)`/g)].map(match => match[1]);

  const structure = read('skills', 'qatlas-core-filing', 'references', 'structure.md');
  const table = (structure.split(/^## Reservierte Root-Dateien$/m)[1] || '').split(/^## /m)[0];
  const rows = [...table.matchAll(/^\| `([A-Z]+\.md)` \|/gm)].map(match => match[1]);
  same(rows, coded, 'The table of reserved files in structure.md');
  for (const name of coded) {
    assert.ok(mentions(structure, name.replace('.md', '').toLowerCase() + '/'), `structure.md does not name the folder of ${name}.`);
  }

  const section = (structure.split(/^## Library des Nutzers$/m)[1] || '').split(/^## /m)[0];
  const kept = section.match(/gelten können: ([\s\S]*?) mit ihren gleichnamigen Ordnern/);
  const dropped = section.match(/([^\n]*) gibt es dort nicht\./);
  assert.ok(kept && dropped, 'The library section of structure.md no longer lists its files and the ones it leaves out.');
  same(names(kept[1]), library, 'The library list in structure.md');
  same(names(dropped[1]), coded.filter(name => !library.includes(name)), 'The list of files outside the library in structure.md');

  const questions = read('skills', 'qatlas-core-filing', 'references', 'playbook-reserved-files.md');
  same([...questions.matchAll(/^## ([A-Z]+\.md)$/gm)].map(match => match[1]), coded, 'The core questions');

  const lists = { 'qatlas-core-filing': read('skills', 'qatlas-core-filing', 'SKILL.md'),
    'qatlas-core-navigation': read('skills', 'qatlas-core-navigation', 'SKILL.md'),
    'project-questions.md': read('skills', 'qatlas', 'references', 'project-questions.md'),
    'intro.md': read('skills', 'qatlas-help', 'references', 'intro.md') };
  for (const [where, text] of Object.entries(lists)) {
    for (const name of coded) assert.ok(mentions(text, name), `${where} does not name ${name}.`);
  }
}

process.stdout.write('✓ Qatlas coupling: status ways, event types, command card, naming rule and reserved files match in text and code.\n');
