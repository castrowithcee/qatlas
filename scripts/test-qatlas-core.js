#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..', 'plugins', 'qatlas');
const temporary = [];

// A stub gitleaks on PATH keeps init and doctor reports independent of the host; testInit removes it.
const stubBin = fs.mkdtempSync(path.join(os.tmpdir(), 'qatlas-stub-bin-'));
temporary.push(stubBin);
fs.writeFileSync(path.join(stubBin, 'gitleaks'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });

// A moved Claude config dir of the tester must never receive test writes.
delete process.env.CLAUDE_CONFIG_DIR;

function fixture(name) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qatlas-' + name + '-'));
  temporary.push(root);
  const home = path.join(root, 'home');
  const project = path.join(root, 'project');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(project, { recursive: true });
  return { root, home, project };
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n');
}

function runNode(script, args, options = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: options.cwd,
    env: { ...process.env, PATH: stubBin + path.delimiter + process.env.PATH, HOME: options.home,
      CLAUDE_PLUGIN_ROOT: options.pluginRoot || pluginRoot, ...options.env },
    encoding: 'utf8',
  });
}

function initProject(f) {
  const result = spawnSync('git', ['init', '-q', f.project], { encoding: 'utf8' });
  assert.strictEqual(result.status, 0, result.stderr);
  spawnSync('git', ['-C', f.project, 'config', 'user.name', 'Qatlas Test']);
  spawnSync('git', ['-C', f.project, 'config', 'user.email', 'qatlas@example.invalid']);
}

function hookOutput(f, block, codex = false) {
  const script = path.join(pluginRoot, 'hooks', 'qatlas-context.js');
  const env = codex ? { PLUGIN_ROOT: pluginRoot, CLAUDE_PLUGIN_ROOT: '' } : {};
  const result = runNode(script, [block], { cwd: f.project, home: f.home, env });
  assert.strictEqual(result.status, 0, result.stderr);
  return codex ? JSON.parse(result.stdout).hookSpecificOutput.additionalContext : result.stdout;
}

function readConfigWithHome(home, project) {
  const loader = require.resolve('../plugins/qatlas/scripts/runtime/config-loader.js');
  const previous = process.env.HOME;
  process.env.HOME = home;
  try {
    delete require.cache[loader];
    return require(loader).readConfig(project);
  } finally {
    process.env.HOME = previous;
  }
}

function testConfig() {
  const f = fixture('config');
  const homeConfig = path.join(f.home, '.qatlas', 'plugins', 'config.json');
  const projectConfig = path.join(f.project, '.qatlas', 'plugins', 'config.json');
  let state = readConfigWithHome(f.home, f.project);
  assert.deepStrictEqual(state.config.protection, { secrets: 'block', 'personal-data': 'ask' });
  assert.strictEqual(state.config.memory.enable, true);
  assert.strictEqual(state.protectionValid, true);

  write(homeConfig, { format: 1, extra: true, protection: { enabled: true, 'personal-data': 'warn' } });
  write(projectConfig, { format: 1, other: { x: 1 }, statusline: { layout: 'fixed' },
    protection: { 'personal-data': 'block', allow: [] } });
  state = readConfigWithHome(f.home, f.project);
  assert.strictEqual(state.protectionValid, true, 'Unknown keys never invalidate the configuration.');
  assert.deepStrictEqual(state.config.protection, { secrets: 'block', 'personal-data': 'block' });
  assert.deepStrictEqual(state.unknown.map(line => line.replace(/^.*: /, '')).sort(),
    ['unknown key extra.', 'unknown key other.', 'unknown key protection.enabled.', 'unknown key statusline.'],
    'statusline belongs to the user file; protection.allow is valid in the project file.');
  assert.strictEqual(state.problems.length, 0);
  assert.strictEqual(state.statusline.layout, 'wrap', 'A project statusline block is ignored.');

  write(projectConfig, { format: 1, protection: { secrets: 'warn' } });
  state = readConfigWithHome(f.home, f.project);
  assert.strictEqual(state.protectionValid, false);
  assert.ok(state.problems.some(line => line.includes('protection.secrets must be one of block, allow')));

  write(projectConfig, '{ "format": 1, }\n');
  state = readConfigWithHome(f.home, f.project);
  assert.strictEqual(state.protectionValid, false, 'Broken JSON makes the protection check impossible.');

  write(projectConfig, { format: 2 });
  state = readConfigWithHome(f.home, f.project);
  assert.ok(state.problems.some(line => line.includes('format must be 1')));

  // Only the object form of a widget counts; a listed entry keeps its widget's defaults.
  fs.rmSync(projectConfig);
  write(homeConfig, { format: 1, statusline: { widgets: { model: true, context: { label: { on: false } }, clock: {} } } });
  state = readConfigWithHome(f.home, f.project);
  assert.ok(state.problems.some(line => line.endsWith('statusline.widgets.model must be an object.')), state.problems);
  assert.ok(state.unknown.some(line => line.endsWith('unknown widget statusline.widgets.clock.')), state.unknown);
  assert.strictEqual(state.protectionValid, true, 'A statusline problem leaves the protection check intact.');
  assert.deepStrictEqual(state.statusline.order, ['context']);
  assert.strictEqual(state.statusline.widgets.context.bar.thresholds[1].from, 30);

  // A misspelt key or a wrong type below the top level is reported instead of silently ignored.
  write(homeConfig, { format: 1, statusline: { separator: { text: 1, txt: '-' }, defaults: { lable: {} },
    widgets: { cost: { valeu: { fg: 'red' }, on: 'false', value: { fg: 'green', colour: 'x' } } } } });
  state = readConfigWithHome(f.home, f.project);
  for (const end of ['unknown key statusline.separator.txt.', 'unknown key statusline.defaults.lable.',
    'unknown key statusline.widgets.cost.valeu.', 'unknown key statusline.widgets.cost.value.colour.']) {
    assert.ok(state.unknown.some(line => line.endsWith(end)), end);
  }
  for (const end of ['statusline.separator.text must be a string.', 'statusline.widgets.cost.on must be true or false.']) {
    assert.ok(state.problems.some(line => line.endsWith(end)), end);
  }
  assert.strictEqual(typeof state.statusline.separator.text, 'string', 'The renderer never gets a separator of the wrong type.');
}

const VALID_RUN = {
  profiles: { light: 'Narrow.', standard: 'Several steps.', demanding: 'Hard diagnosis.' },
  hosts: {
    'claude-code': {
      lead: { model: 'opus', effort: 'high' },
      worker: {
        light: { model: 'haiku', effort: null },
        standard: { model: 'sonnet', effort: 'high' },
        demanding: { model: 'opus', effort: 'high' },
      },
    },
  },
};

function testDoctorRunBlock() {
  const f = fixture('doctor-run');
  initProject(f);
  const doctor = path.join(pluginRoot, 'scripts', 'qatlas-doctor.js');
  const config = path.join(f.home, '.qatlas', 'plugins', 'config.json');
  const check = () => runNode(doctor, ['--target', f.project], { cwd: f.project, home: f.home });
  assert.ok(!check().stdout.includes('run'), 'The run block is optional.');
  // The compact window of Claude Code: only checked where Claude Code keeps its settings, and named only by a run.
  const windowModule = path.join(pluginRoot, 'scripts', 'runtime', 'compact-window.js');
  const compact = env => runNode('-p', ['require(' + JSON.stringify(windowModule) + ').compactWindowNote(' + JSON.stringify(f.project) + ')'],
    { cwd: f.project, home: f.home, env: { CLAUDE_CONFIG_DIR: '', CLAUDE_CODE_AUTO_COMPACT_WINDOW: '', ...env } }).stdout;
  assert.ok(!compact().includes('auto-compact'), 'No note without ~/.claude.');
  write(path.join(f.home, '.claude', 'settings.json'), { model: 'opus' });
  assert.ok(compact().includes('auto-compact window is the default'), 'No setting means the default window.');
  assert.ok(compact().includes('"autoCompactWindow": 600000'), 'The note recommends 600k.');
  assert.ok(!check().stdout.includes('auto-compact') && !hookOutput(f, 'qatlas', false).includes('auto-compact'),
    'Neither Doctor nor the session start names the window.');
  for (const [size, low] of [[600000, false], [900000, false], [599999, true]]) {
    write(path.join(f.home, '.claude', 'settings.json'), { autoCompactWindow: size });
    assert.strictEqual(compact().includes('auto-compact'), low, 'From 600k on a window is no finding: ' + size);
  }
  write(path.join(f.project, '.claude', 'settings.json'), { autoCompactWindow: 300000 });
  assert.ok(compact().includes('auto-compact window is 300000'), 'The project setting wins over the user setting.');
  assert.ok(!compact({ CLAUDE_CODE_AUTO_COMPACT_WINDOW: '700000' }).includes('auto-compact'), 'The variable wins over all.');
  assert.ok(!compact({ CLAUDE_CODE_AUTO_COMPACT_WINDOW: '900k' }).includes('auto-compact'), 'The variable may carry a suffix.');
  fs.rmSync(path.join(f.project, '.claude'), { recursive: true });
  // /autocompact saves per model; only the model of the leads counts, and its entry wins over the general key.
  const settings = path.join(f.home, '.claude', 'settings.json');
  const saved = (opus, general) => write(settings, { model: 'opus[1m]', autoCompactWindow: general,
    modelSettings: { 'claude-sonnet-5-5': { autoCompactWindow: 200000 }, 'claude-opus-5-5': { autoCompactWindow: opus } } });
  saved(900000, 900000);
  assert.ok(!compact().includes('auto-compact'), 'The window saved for the model of the leads counts.');
  saved(300000, 900000);
  assert.ok(compact().includes('auto-compact window is 300000'), 'The entry of the model wins over the general key.');
  saved('auto', 900000);
  assert.ok(compact().includes('auto-compact window is the default'), 'A model on auto uses the default.');
  write(config, { format: 1, run: { ...VALID_RUN, hosts: { 'claude-code': { ...VALID_RUN.hosts['claude-code'], lead: { model: 'sonnet', effort: 'high' } } } } });
  saved(900000);
  assert.ok(compact().includes('auto-compact window is 200000'), 'The run block names the model of the leads.');
  fs.rmSync(config);
  // An entry for one model id does not cover the version an alias points to next.
  const only = 'auto-compact window is raised only for claude-opus-5-5; for any other model version, also a newer one, it is ';
  const entry = { modelSettings: { 'claude-opus-5-5': { autoCompactWindow: 900000 }, 'claude-opus-5': { autoCompactWindow: 200000 } } };
  for (const model of [undefined, 'opus', 'opus[1m]']) {
    write(settings, { ...entry, model });
    assert.ok(compact().includes(only + 'the default'), 'A window raised for one version is a finding: ' + model);
  }
  assert.ok(!compact().includes('/autocompact'), 'The note recommends the setting for all models only.');
  write(settings, { ...entry, model: 'opus', autoCompactWindow: 300000 });
  assert.ok(compact().includes(only + '300000'), 'A low general key counts for every other version.');
  write(settings, { ...entry, model: 'opus', autoCompactWindow: 900000 });
  assert.ok(!compact().includes('auto-compact'), 'The general key covers every version.');
  write(settings, { ...entry, model: 'claude-opus-5-5[1m]' });
  assert.ok(!compact().includes('auto-compact'), 'A session pinned to the version needs only its entry.');
  write(settings, { ...entry, model: 'claude-opus-5' });
  assert.ok(compact().includes('auto-compact window is 200000'), 'A pinned version takes its own entry, not a newer one.');
  for (const broken of ['{bad', 'null', '[]', '5', '{"model":5,"modelSettings":"x"}', '{"modelSettings":{"claude-opus-5-5":null}}']) {
    write(settings, broken);
    assert.ok(compact().includes('auto-compact window is the default'), 'Unusable settings mean the default: ' + broken);
  }
  fs.rmSync(path.join(f.home, '.claude'), { recursive: true });
  write(config, { format: 1, run: VALID_RUN });
  const ok = check();
  assert.ok(!ok.stdout.includes('run'), ok.stdout);
  const incomplete = JSON.parse(JSON.stringify(VALID_RUN));
  delete incomplete.hosts['claude-code'].worker.demanding;
  incomplete.hosts['claude-code'].lead = 'opus';
  incomplete.hosts['claude-code'].worker.light.effort = 3;
  write(config, { format: 1, run: incomplete });
  const bad = check().stdout;
  assert.ok(bad.includes('run.hosts.claude-code.worker.demanding needs model and effort'), bad);
  assert.ok(bad.includes('run.hosts.claude-code.lead needs model and effort'), bad);
  assert.ok(bad.includes('run.hosts.claude-code.worker.light needs model and effort'), bad);
  // Claude Code starts a subagent only with an alias; Codex takes full model names.
  const pinned = JSON.parse(JSON.stringify(VALID_RUN));
  pinned.hosts['claude-code'].lead.model = 'claude-opus-5-5';
  pinned.hosts['claude-code'].worker.light.model = 'inherit';
  pinned.hosts['claude-code'].worker.standard.model = null;
  pinned.hosts.codex = { ...VALID_RUN.hosts['claude-code'], lead: { model: 'gpt-6-sol', effort: null } };
  write(config, { format: 1, run: pinned });
  const ids = check().stdout;
  assert.ok(ids.includes('run.hosts.claude-code.lead has the model claude-opus-5-5, but'), ids);
  assert.ok(ids.includes('run.hosts.claude-code.worker.light has the model inherit, but'), ids);
  assert.strictEqual(ids.split(' has the model ').length, 3, ids);
  write(config, { format: 1, run: { 'max-packages-per-run': 4, 'max-packages-total': 12,
    projects: { kiesel: { 'max-packages-per-run': 2, enable: false } }, ...VALID_RUN } });
  assert.ok(!check().stdout.includes('run'), 'The package limits are known keys.');
  write(config, { format: 1, run: { 'max-packages-per-run': 'six', 'max-packages-total': 0, parallel: 4,
    'max-package-total': 3, projects: { kiesel: { 'max-packages-per-run': 1.5, enable: 'no', enabled: true }, werft: 4 } } });
  const limits = check().stdout;
  for (const key of ['max-packages-per-run', 'max-packages-total', 'projects.kiesel.max-packages-per-run']) {
    assert.ok(limits.includes('run.' + key + ' must be a whole number from 1.'), limits);
  }
  assert.ok(limits.includes('run.projects.kiesel.enable must be true or false.'), limits);
  assert.ok(limits.includes('run.projects.werft must be an object.'), limits);
  for (const key of ['parallel', 'max-package-total', 'projects.kiesel.enabled']) {
    assert.ok(limits.includes('unknown key run.' + key + '.'), limits);
  }
  write(config, { format: 1, run: { projects: [] } });
  assert.ok(check().stdout.includes('run.projects must be an object.'));
  write(config, { format: 1, team: VALID_RUN });
  assert.ok(check().stdout.includes('unknown key team.'), 'Doctor only reads: the old team block is an unknown key.');
  const misspelt = JSON.parse(JSON.stringify(VALID_RUN));
  misspelt.test_slots = 4;
  misspelt['test-slots'] = 2;
  misspelt.hosts['claude-code'].lead.modell = 'opus';
  misspelt.hosts['claude-code'].worker.heavy = { model: 'opus', effort: null };
  misspelt.hosts.claude = misspelt.hosts['claude-code'];
  write(config, { format: 1, run: misspelt });
  const typo = check().stdout;
  for (const key of ['test_slots', 'test-slots', 'hosts.claude', 'hosts.claude-code.lead.modell', 'hosts.claude-code.worker.heavy']) {
    assert.ok(typo.includes('unknown key run.' + key + '. Qatlas does not read it'), typo);
  }
}

// The session start upgrades old forms of the user config silently, once, and touches nothing else.
function testConfigMigration() {
  const f = fixture('migration');
  const config = path.join(f.home, '.qatlas', 'plugins', 'config.json');
  const read = () => fs.readFileSync(config, 'utf8');
  const old = JSON.parse(JSON.stringify(VALID_RUN));
  old.hosts['claude-code'].lead = 'opus';
  old.hosts['claude-code'].integrator = null;
  // Codex already has the current form of the roles but still the retired integrator.
  old.hosts.codex = { ...VALID_RUN.hosts['claude-code'], integrator: { model: 'opus', effort: 'low' } };

  // The old block name and the bare role models, with the file's own indentation and key order.
  write(config, JSON.stringify({ format: 1, memory: { enable: true }, team: old, statusline: {} }, null, 4) + '\n');
  const output = hookOutput(f, 'qatlas');
  assert.ok(!/migrat|team/i.test(output), 'The upgrade is silent.');
  const upgraded = read();
  assert.ok(upgraded.startsWith('{\n    "format": 1,'), 'The indentation survives.');
  assert.ok(upgraded.endsWith('}\n'), 'The final newline survives.');
  const value = JSON.parse(upgraded);
  assert.deepStrictEqual(Object.keys(value), ['format', 'memory', 'run', 'statusline'], 'run takes the place of team.');
  assert.deepStrictEqual(value.run.hosts['claude-code'].lead, { model: 'opus', effort: null });
  assert.ok(!('integrator' in value.run.hosts['claude-code']), 'The retired role is dropped after the bare model step.');
  assert.deepStrictEqual(value.run.hosts.codex, VALID_RUN.hosts['claude-code']);
  assert.deepStrictEqual(value.run.hosts['claude-code'].worker, VALID_RUN.hosts['claude-code'].worker);
  assert.deepStrictEqual(readConfigWithHome(f.home, f.project).problems, []);
  assert.deepStrictEqual(fs.readdirSync(path.dirname(config)).filter(name => name.endsWith('.tmp')), []);

  // A file of the current form with only the retired role: raised silently, then loaded without a message.
  const retired = JSON.parse(JSON.stringify(VALID_RUN));
  retired.hosts['claude-code'].integrator = { model: 'opus', effort: 'medium' };
  write(config, { format: 1, run: retired });
  // Not matching `integrator` alone: the checkout path of a worktree may contain it.
  assert.ok(!/migrat|unknown key/i.test(hookOutput(f, 'qatlas')), 'The upgrade is silent.');
  assert.deepStrictEqual(JSON.parse(read()), { format: 1, run: VALID_RUN });
  const loaded = readConfigWithHome(f.home, f.project);
  assert.deepStrictEqual([loaded.problems, loaded.unknown], [[], []]);

  // The retired test slots: the key goes, and a run block left empty goes with it.
  write(config, { format: 1, run: { 'test-slots': 4, ...VALID_RUN } });
  hookOutput(f, 'qatlas');
  assert.deepStrictEqual(JSON.parse(read()), { format: 1, run: VALID_RUN });
  write(config, { format: 1, memory: { enable: true }, run: { 'test-slots': 4 } });
  hookOutput(f, 'qatlas');
  assert.deepStrictEqual(JSON.parse(read()), { format: 1, memory: { enable: true } });

  // A current file is not rewritten; Codex upgrades as well.
  const past = new Date(Date.now() - 60000);
  fs.utimesSync(config, past, past);
  const before = fs.statSync(config);
  hookOutput(f, 'qatlas');
  assert.deepStrictEqual([fs.statSync(config).mtimeMs, fs.statSync(config).ino], [before.mtimeMs, before.ino],
    'A current config stays untouched.');
  // run.parallel takes its new name in place; every other entry stays.
  write(config, { format: 1, memory: { enable: true }, run: { parallel: 8, ...VALID_RUN } });
  assert.ok(!/migrat|unknown key/i.test(hookOutput(f, 'qatlas')), 'The upgrade is silent.');
  assert.strictEqual(read().trim(), JSON.stringify({ format: 1, memory: { enable: true },
    run: { 'max-packages-per-run': 8, ...VALID_RUN } }, null, 2));
  assert.deepStrictEqual(readConfigWithHome(f.home, f.project).problems, []);
  // With both keys the new one already holds the value, so nothing is rewritten.
  const both = '{ "format": 1, "run": { "parallel": 8, "max-packages-per-run": 3 } }\n';
  write(config, both);
  hookOutput(f, 'qatlas');
  assert.strictEqual(read(), both);
  write(config, { format: 1, team: { profiles: VALID_RUN.profiles } });
  hookOutput(f, 'qatlas', true);
  assert.deepStrictEqual(JSON.parse(read()), { format: 1, run: { profiles: VALID_RUN.profiles } });

  // Both blocks at once, a foreign format and broken JSON are left to the user; only the qatlas block upgrades.
  for (const text of ['{ "format": 1, "team": { "profiles": {} }, "run": {} }\n', '{ "format": 2, "team": {} }\n', '{ "format": 1, "team": \n']) {
    write(config, text);
    hookOutput(f, 'qatlas');
    assert.strictEqual(read(), text);
  }
  write(config, { format: 1, team: {} });
  hookOutput(f, 'memory');
  hookOutput(f, 'library');
  assert.ok(read().includes('"team"'));

  // A config synced as a symlink keeps its link.
  const real = path.join(f.root, 'synced.json');
  write(real, { format: 1, team: { profiles: VALID_RUN.profiles } });
  fs.rmSync(config);
  fs.symlinkSync(real, config);
  hookOutput(f, 'qatlas');
  assert.ok(fs.lstatSync(config).isSymbolicLink());
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(real, 'utf8')), { format: 1, run: { profiles: VALID_RUN.profiles } });
}

function testProjectContext() {
  const f = fixture('context');
  write(path.join(f.project, '.qatlas-brain', 'memory', 'MEMORY.md'), '# Memory\n');
  write(path.join(f.project, '.qatlas-brain', 'backlog', 'BACKLOG.md'), '---\ntype: meta\nedit: shared\n---\n# Backlog\n');
  assert.strictEqual(hookOutput(f, 'project-backlog'), hookOutput(f, 'project-backlog', true));
  assert.ok(hookOutput(f, 'memory').includes('# Memory'));
  assert.ok(hookOutput(f, 'project-backlog').includes('# Backlog'));
  assert.ok(!hookOutput(f, 'project-backlog').includes('edit: shared'), 'Frontmatter is stripped.');
  assert.ok(hookOutput(f, 'qatlas').includes('QATLAS SCAFFOLD: yes'));

  write(path.join(f.project, 'AGENTS.md'), '# Project\n');
  for (const codex of [false, true]) {
    const start = hookOutput(f, 'qatlas', codex);
    assert.ok(start.includes('QATLAS PROJECT: .qatlas-brain/PROJECT.md is missing.'), start);
    assert.ok(start.includes('playbook-reserved-files.md'), 'The note names the procedure.');
    assert.ok(!start.includes('QATLAS ENTRY: '), 'No reserved file exists yet.');
  }
  write(path.join(f.project, '.qatlas-brain', 'PROJECT.md'), '---\nedit: locked\n---\n\n# Project\n\n<!-- Empty. -->\n');
  assert.ok(hookOutput(f, 'qatlas').includes('QATLAS PROJECT: .qatlas-brain/PROJECT.md has no content yet.'));
  assert.strictEqual(hookOutput(f, 'project'), '', 'An empty foundation is not loaded as one.');
  write(path.join(f.project, '.qatlas-brain', 'PROJECT.md'), '# Project\n\nPurpose.\n');
  write(path.join(f.project, '.qatlas-brain', 'TESTING.md'), '# Tests\n');
  write(path.join(f.project, 'AGENTS.md'), '# Project\n\n- `.qatlas-brain/PROJECT.md` before planning.\n');
  const unreferenced = hookOutput(f, 'qatlas');
  assert.ok(!unreferenced.includes('QATLAS PROJECT: '), 'An existing foundation is no finding.');
  assert.ok(unreferenced.includes('QATLAS ENTRY: .qatlas-brain/TESTING.md has no line'), unreferenced);
  assert.ok(!unreferenced.includes('QATLAS ENTRY: .qatlas-brain/PROJECT.md'), 'A named file is no finding.');
  assert.ok(!hookOutput(f, 'subagent').includes('QATLAS PROJECT: '), 'Only the session start reports.');
  fs.rmSync(path.join(f.project, '.qatlas-brain', 'PROJECT.md'));
  fs.rmSync(path.join(f.project, '.qatlas-brain', 'TESTING.md'));
  fs.rmSync(path.join(f.project, 'AGENTS.md'));

  const missing = fixture('context-missing');
  fs.mkdirSync(path.join(missing.project, '.qatlas-brain'));
  assert.strictEqual(hookOutput(missing, 'project-backlog'), '', 'A missing index yields no output.');
  assert.deepStrictEqual(fs.readdirSync(path.join(missing.project, '.qatlas-brain')), [],
    'The session start writes nothing into the repo.');

  const unreadable = fixture('context-unreadable');
  fs.mkdirSync(path.join(unreadable.project, '.qatlas-brain', 'backlog', 'BACKLOG.md'), { recursive: true });
  assert.strictEqual(hookOutput(unreadable, 'project-backlog'), '', 'An unreadable index yields no output.');

  const huge = fixture('context-huge');
  write(path.join(huge.project, '.qatlas-brain', 'backlog', 'BACKLOG.md'),
    Array.from({ length: 1200 }, (_, index) => 'Line ' + index).join('\n') + '\nEND-OF-FILE\n');
  const hugeOutput = hookOutput(huge, 'project-backlog');
  assert.ok(hugeOutput.includes('QATLAS BLOCK TRUNCATED'));
  assert.ok(!hugeOutput.includes('END-OF-FILE'));

  const disabled = fixture('context-memory-off');
  write(path.join(disabled.project, '.qatlas-brain', 'memory', 'MEMORY.md'), '# Memory\n');
  write(path.join(disabled.project, '.qatlas-brain', 'backlog', 'BACKLOG.md'), '# Backlog\n');
  write(path.join(disabled.project, '.qatlas', 'plugins', 'config.json'), { format: 1, memory: { enable: false } });
  assert.strictEqual(hookOutput(disabled, 'memory'), '', 'Disabled repo memory is not injected.');
  assert.ok(hookOutput(disabled, 'project-backlog').includes('# Backlog'));
  assert.ok(hookOutput(disabled, 'qatlas').includes('repo memory is disabled'));
  assert.ok(hookOutput(f, 'qatlas').includes('memory index too'));

  const nested = fixture('context-subfolder');
  initProject(nested);
  write(path.join(nested.project, '.qatlas-brain', 'backlog', 'BACKLOG.md'), '# Backlog\n');
  const nestedDir = path.join(nested.project, 'src');
  fs.mkdirSync(nestedDir);
  for (const codex of [false, true]) {
    const env = codex ? { PLUGIN_ROOT: pluginRoot, CLAUDE_PLUGIN_ROOT: '' } : {};
    const result = runNode(path.join(pluginRoot, 'hooks', 'qatlas-context.js'), ['qatlas'],
      { cwd: nestedDir, home: nested.home, env });
    assert.ok(result.stdout.includes('QATLAS SCAFFOLD: yes'), 'A session in a subfolder finds the project root.');
  }

  const ambient = fixture('context-ambient');
  const ambientOutput = hookOutput(ambient, 'qatlas');
  assert.ok(ambientOutput.includes('QATLAS SCAFFOLD: no'));
  assert.ok(ambientOutput.includes('qatlas-project init'));
  assert.strictEqual(hookOutput(ambient, 'project-backlog'), '');
}

function testBrainMigration() {
  const legacy = dir => path.join(dir, '.qatlas-project');
  const brain = dir => path.join(dir, '.qatlas-brain');
  const read = file => fs.readFileSync(file, 'utf8');

  // Any project block moves the folder, reports it and leaves foreign content alone.
  const f = fixture('brain');
  write(path.join(legacy(f.project), 'backlog', 'BACKLOG.md'), '# Backlog\nSee .qatlas-project/plans/ first.\n');
  write(path.join(legacy(f.project), 'memory', 'MEMORY.md'), '# Memory\n');
  write(path.join(legacy(f.project), 'zone-import', 'raw.md'), 'Raw .qatlas-project/ text.\n');
  write(path.join(legacy(f.project), 'knowledge', 'blob.bin'), '.qatlas-project\u0000');
  write(path.join(f.project, 'AGENTS.md'), 'Read .qatlas-project/TESTING.md, not .qatlas-projects/.\n');
  write(path.join(f.project, '.gitignore'), '/.qatlas-project/zone-import/*\n');
  write(path.join(f.project, 'README.md'), 'State lives in .qatlas-project/.\n');
  const backlog = hookOutput(f, 'project-backlog');
  assert.ok(backlog.includes('See .qatlas-brain/plans/ first.'), backlog);
  assert.ok(backlog.includes('QATLAS MIGRATION: '), backlog);
  assert.strictEqual(fs.existsSync(legacy(f.project)), false);
  assert.strictEqual(read(path.join(f.project, 'AGENTS.md')), 'Read .qatlas-brain/TESTING.md, not .qatlas-projects/.\n');
  assert.strictEqual(read(path.join(f.project, '.gitignore')), '/.qatlas-brain/zone-import/*\n');
  assert.strictEqual(read(path.join(brain(f.project), 'zone-import', 'raw.md')), 'Raw .qatlas-project/ text.\n',
    'Zone content is user material and stays untouched.');
  assert.strictEqual(read(path.join(brain(f.project), 'knowledge', 'blob.bin')), '.qatlas-project\u0000');
  assert.strictEqual(read(path.join(f.project, 'README.md')), 'State lives in .qatlas-project/.\n',
    'Files outside the folder, AGENTS.md, CLAUDE.md and .gitignore are left to the agent.');
  assert.deepStrictEqual(fs.readdirSync(path.join(brain(f.project), 'backlog')), ['BACKLOG.md'],
    'The atomic write leaves no temporary file.');
  const second = hookOutput(f, 'qatlas');
  assert.ok(second.includes('QATLAS SCAFFOLD: yes') && !second.includes('QATLAS MIGRATION'), 'The move happens once.');

  // A block without output of its own still reports the move.
  const silent = fixture('brain-silent');
  fs.mkdirSync(legacy(silent.project));
  assert.ok(hookOutput(silent, 'memory').startsWith('QATLAS MIGRATION: '));
  assert.ok(fs.existsSync(brain(silent.project)));

  // A session started in a subfolder finds the old folder at the project root.
  const nested = fixture('brain-subfolder');
  initProject(nested);
  write(path.join(legacy(nested.project), 'backlog', 'BACKLOG.md'), '# Backlog\n');
  const sub = path.join(nested.project, 'src');
  fs.mkdirSync(sub);
  const fromSub = runNode(path.join(pluginRoot, 'hooks', 'qatlas-context.js'), ['qatlas'], { cwd: sub, home: nested.home });
  assert.ok(fromSub.stdout.includes('QATLAS SCAFFOLD: yes') && fromSub.stdout.includes('QATLAS MIGRATION: '), fromSub.stdout);
  assert.ok(fs.existsSync(path.join(brain(nested.project), 'backlog', 'BACKLOG.md')));

  // Both folders: nothing moves, and only the rule block reports it.
  const both = fixture('brain-both');
  write(path.join(legacy(both.project), 'backlog', 'BACKLOG.md'), '# Old\n');
  write(path.join(brain(both.project), 'backlog', 'BACKLOG.md'), '# New\n');
  write(path.join(both.project, 'AGENTS.md'), 'Read .qatlas-project/TESTING.md.\n');
  assert.ok(hookOutput(both, 'qatlas').includes('QATLAS MIGRATION BLOCKED: '));
  const kept = hookOutput(both, 'project-backlog');
  assert.ok(kept.includes('# New') && !kept.includes('QATLAS MIGRATION'), kept);
  assert.strictEqual(read(path.join(legacy(both.project), 'backlog', 'BACKLOG.md')), '# Old\n');
  assert.strictEqual(read(path.join(both.project, 'AGENTS.md')), 'Read .qatlas-project/TESTING.md.\n');

  // The hooks of one session start run in parallel: one moves, the others read the result.
  const race = fixture('brain-race');
  write(path.join(legacy(race.project), 'backlog', 'BACKLOG.md'), '# Backlog\n');
  write(path.join(legacy(race.project), 'memory', 'MEMORY.md'), '# Memory\n');
  const script = path.join(pluginRoot, 'hooks', 'qatlas-context.js');
  const blocks = ['qatlas', 'memory', 'project-backlog'];
  const parallel = spawnSync('sh', ['-c', blocks.map(name =>
    '"$NODE" "$SCRIPT" ' + name + ' > "$OUT/' + name + '" &').join(' ') + ' wait'], {
    cwd: race.project, encoding: 'utf8',
    env: { ...process.env, HOME: race.home, CLAUDE_PLUGIN_ROOT: pluginRoot, NODE: process.execPath, SCRIPT: script, OUT: race.root },
  });
  assert.strictEqual(parallel.status, 0, parallel.stderr);
  const outputs = blocks.map(name => read(path.join(race.root, name)));
  assert.ok(outputs[0].includes('QATLAS SCAFFOLD: yes'), outputs[0]);
  assert.ok(outputs[1].includes('# Memory') && outputs[2].includes('# Backlog'), 'No block misses the scaffold.');
  assert.strictEqual(outputs.filter(text => text.includes('QATLAS MIGRATION: ')).length, 1, 'Exactly one block reports.');
  assert.ok(!outputs.join('').includes('MIGRATION BLOCKED'));

  // Init moves an old folder itself instead of seeding a second one.
  const init = fixture('brain-init');
  initProject(init);
  write(path.join(legacy(init.project), 'backlog', 'BACKLOG.md'), '# Own\n');
  const result = runNode(path.join(pluginRoot, 'scripts', 'qatlas-init.js'), ['--target', init.project], {
    cwd: init.project, home: init.home,
  });
  assert.ok(result.stdout.includes('- .qatlas-brain/ (renamed from the old folder name)'), result.stdout);
  assert.strictEqual(fs.existsSync(legacy(init.project)), false);
  assert.strictEqual(read(path.join(brain(init.project), 'backlog', 'BACKLOG.md')), '# Own\n');
}

function testLibraryAndSubagent() {
  const f = fixture('library');
  initProject(f);
  const doctor = path.join(pluginRoot, 'scripts', 'qatlas-doctor.js');
  const init = path.join(pluginRoot, 'scripts', 'qatlas-init.js');
  const agentsFile = path.join(f.home, 'qatlas', 'AGENTS.qatlas.md');
  assert.strictEqual(hookOutput(f, 'library'), '', 'No pointer without the library.');
  const report = runNode(doctor, ['--target', f.project], { cwd: f.project, home: f.home }).stdout;
  assert.ok(report.includes('~/qatlas/AGENTS.qatlas.md is missing') && !report.includes('~/qatlas/README.md'));
  assert.strictEqual(fs.existsSync(path.join(f.home, 'qatlas')), false, 'The doctor writes nothing.');
  assert.strictEqual(runNode(init, ['--target', f.project], { cwd: f.project, home: f.home }).status, 0);
  assert.deepStrictEqual(fs.readdirSync(path.join(f.home, 'qatlas')).sort(), ['.git', 'AGENTS.qatlas.md', 'memory']);
  fs.rmSync(path.join(f.home, 'qatlas', '.git'), { recursive: true });
  assert.ok(runNode(doctor, ['--target', f.project], { cwd: f.project, home: f.home }).stdout.includes('~/qatlas/ is no git repo'));
  const again = runNode(init, ['--target', f.project], { cwd: f.project, home: f.home });
  assert.strictEqual(again.stdout.trim(), 'CREATED\n- git repo in ~/qatlas/', 'An existing library gets its repo.');

  // A library inside another repo, such as a dotfiles repo, stays as it is.
  const dotfiles = fixture('library-dotfiles');
  initProject(dotfiles);
  assert.strictEqual(spawnSync('git', ['init', '-q', dotfiles.home]).status, 0);
  assert.ok(!runNode(init, ['--target', dotfiles.project], { cwd: dotfiles.project, home: dotfiles.home }).stdout.includes('git repo in'));
  assert.strictEqual(fs.existsSync(path.join(dotfiles.home, 'qatlas', '.git')), false);
  fs.writeFileSync(agentsFile, '# Own version\n');
  runNode(init, ['--target', f.project], { cwd: f.project, home: f.home });
  assert.strictEqual(fs.readFileSync(agentsFile, 'utf8'), '# Own version\n', 'The user file stays unchanged.');

  assert.strictEqual(fs.existsSync(path.join(f.home, '.qatlas', 'plugins', 'config.json')), false,
    'Init writes no configuration file; the shipped defaults apply.');

  assert.ok(hookOutput(f, 'library').includes(agentsFile.split(path.sep).join('/')));
  assert.strictEqual(hookOutput(f, 'library'), hookOutput(f, 'library', true));

  write(path.join(f.home, '.qatlas', 'plugins', 'config.json'), { format: 1, extra: true });
  const unknown = runNode(doctor, ['--target', f.project], { cwd: f.project, home: f.home }).stdout;
  assert.ok(unknown.includes('unknown key extra. Qatlas does not read it'), unknown);
  assert.ok(hookOutput(f, 'library').includes('AGENTS.qatlas.md'), 'The pointer follows the library alone.');

  const worktree = runNode(path.join(pluginRoot, 'scripts', 'qatlas-worktree-path.js'),
    ['task/0001-test', '--target', f.project], { cwd: f.project, home: f.home });
  assert.match(worktree.stdout.trim(),
    /\/\.qatlas\/projects\/project-uid[0-9a-f]{8}\/worktrees\/task\/0001-test$/);

  const script = path.join(pluginRoot, 'hooks', 'qatlas-context.js');
  const subagent = runNode(script, ['subagent'], { cwd: f.project, home: f.home });
  const payload = JSON.parse(subagent.stdout).hookSpecificOutput;
  assert.strictEqual(payload.hookEventName, 'SubagentStart');
  assert.ok(payload.additionalContext.includes('qatlas-core-navigation'));
  assert.ok(payload.additionalContext.includes('QATLAS-LIBRARY'));
}

function testInit() {
  const f = fixture('init');
  write(path.join(f.project, '.gitignore'), '# foreign\n/custom/\n');
  const init = path.join(pluginRoot, 'scripts', 'qatlas-init.js');
  const doctor = path.join(pluginRoot, 'scripts', 'qatlas-doctor.js');
  const run = script => runNode(script, ['--target', f.project], {
    cwd: f.project, home: f.home,
    env: { GIT_CONFIG_GLOBAL: path.join(f.home, '.gitconfig'), GIT_CONFIG_NOSYSTEM: '1' },
  });

  const before = run(doctor).stdout;
  assert.ok(before.includes('git repo: this folder is none'), before);
  assert.strictEqual(fs.existsSync(path.join(f.project, '.git')), false, 'The doctor writes nothing.');

  const { RESERVED, entryLine, isUnfilled, reservedDescription } = require('../plugins/qatlas/scripts/runtime/knowledge-checks.js');
  const first = run(init);
  assert.strictEqual(first.status, 1, 'A missing git identity is reported as a problem.');
  assert.ok(first.stdout.includes('- git repo') && first.stdout.includes('git identity: user.name and user.email'),
    first.stdout);
  assert.ok(fs.existsSync(path.join(f.project, '.git')), 'Init runs git init without asking.');
  assert.deepStrictEqual(fs.readdirSync(path.join(f.project, '.qatlas-brain')).sort(),
    [...RESERVED, 'backlog', 'memory', 'zone-import'].sort());
  assert.deepStrictEqual(fs.readdirSync(path.join(f.project, '.qatlas-brain', 'backlog')), ['BACKLOG.md']);
  assert.deepStrictEqual(fs.readdirSync(path.join(f.project, '.qatlas-brain', 'memory')), ['MEMORY.md']);
  assert.deepStrictEqual(fs.readdirSync(path.join(f.project, '.qatlas-brain', 'zone-import')), ['.gitkeep']);
  assert.strictEqual(fs.readFileSync(path.join(f.project, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
  const entryFile = fs.readFileSync(path.join(f.project, 'AGENTS.md'), 'utf8');
  assert.ok(entryFile.includes('## Projektwissen'));
  for (const name of RESERVED) {
    const seed = fs.readFileSync(path.join(f.project, '.qatlas-brain', name), 'utf8');
    assert.ok(isUnfilled(seed), name);
    assert.ok(!isUnfilled(seed + '\n- An entry.\n'), name);
    assert.ok(seed.replace(/\s+/g, ' ').includes(reservedDescription(name)), name);
    assert.ok(entryFile.includes(entryLine(name) + '\n'), name);
  }
  assert.ok(/\n## Release\n\n## Hosting\n$/.test(fs.readFileSync(path.join(f.project, '.qatlas-brain', 'DEPLOYMENT.md'), 'utf8')));
  assert.strictEqual(fs.readFileSync(path.join(f.project, 'README.md'), 'utf8'), '# project\n',
    'Init adds a minimal README named after the folder.');
  const projectConfig = path.join(f.project, '.qatlas', 'plugins', 'config.json');
  assert.deepStrictEqual(Object.keys(JSON.parse(fs.readFileSync(projectConfig, 'utf8'))), ['format', 'audit'],
    'Init writes nothing but the date of the first audit.');
  const ignore = fs.readFileSync(path.join(f.project, '.gitignore'), 'utf8');
  assert.ok(ignore.startsWith('# foreign\n/custom/\n'));
  for (const rule of ['/.qatlas-brain/zone-import/*', '/.qatlas-brain/zone-export/*', '/.qatlas/local/']) {
    assert.ok(ignore.includes(rule), rule);
  }

  spawnSync('git', ['-C', f.project, 'config', 'user.name', 'Qatlas Test']);
  spawnSync('git', ['-C', f.project, 'config', 'user.email', 'qatlas@example.invalid']);
  assert.strictEqual(run(doctor).stdout.trim(), 'OK: nothing missing.');

  const backlog = path.join(f.project, '.qatlas-brain', 'backlog', 'BACKLOG.md');
  write(backlog, '# External\nhttps://example.invalid/project\nNo local tasks.\n');
  write(path.join(f.project, 'AGENTS.md'), '# Own\n');
  const second = run(init);
  assert.strictEqual(second.status, 0, second.stdout);
  assert.ok(!second.stdout.includes('CREATED'), second.stdout);
  for (const name of RESERVED) assert.ok(second.stdout.includes('  ' + entryLine(name)), 'The note lacks the line for ' + name);
  const gitDir = path.dirname(spawnSync('which', ['git'], { encoding: 'utf8' }).stdout.trim());
  const bare = { PATH: [gitDir, path.dirname(process.execPath)].join(path.delimiter) };
  const noLeaks = script => runNode(script, ['--target', f.project], { cwd: f.project, home: f.home, env: { ...bare,
    GIT_CONFIG_GLOBAL: path.join(f.home, '.gitconfig'), GIT_CONFIG_NOSYSTEM: '1' } });
  const leaksInit = noLeaks(init);
  assert.strictEqual(leaksInit.status, 0, 'Missing gitleaks is a note, not a problem.');
  assert.ok(leaksInit.stdout.includes('\n- gitleaks: not on PATH'), leaksInit.stdout);
  assert.ok(noLeaks(doctor).stdout.includes('- gitleaks: not on PATH'));
  assert.ok(fs.readFileSync(backlog, 'utf8').includes('https://example.invalid/project'));
  assert.strictEqual(fs.readFileSync(path.join(f.project, 'AGENTS.md'), 'utf8'), '# Own\n');
  assert.strictEqual(fs.readFileSync(path.join(f.project, '.gitignore'), 'utf8'), ignore, 'Rules are added once.');

  const long = 'word '.repeat(3501);
  write(path.join(f.project, '.qatlas-brain', 'TESTING.md'), 'word '.repeat(3001));
  write(path.join(f.project, '.qatlas-brain', 'DEPLOYMENT.md'), 'word '.repeat(3000));
  write(path.join(f.project, '.qatlas-brain', 'knowledge', 'knowledge-long.md'), long);
  write(path.join(f.project, '.qatlas-brain', 'knowledge', 'knowledge-short.md'), 'word\n'.repeat(3500));
  write(path.join(f.project, '.qatlas-brain', 'zone-import', 'raw.md'), long);
  write(path.join(f.project, '.qatlas-brain', 'templates', 'template.md'), long);
  const limits = run(doctor).stdout;
  assert.ok(limits.includes('.qatlas-brain/TESTING.md has 3001 words, limit 3000. Move details into testing/'), limits);
  assert.ok(limits.includes('Procedure: ' + path.join(pluginRoot, 'skills', 'qatlas-core-filing', 'references',
    'size-limits.md')), 'The note names the absolute path of the reference.\n' + limits);
  assert.ok(limits.includes('.qatlas-brain/knowledge/knowledge-long.md has 3501 words, limit 3500. Split it'), limits);
  assert.ok(!/knowledge-short\.md has \d|DEPLOYMENT\.md has \d|raw\.md|template\.md/.test(limits), 'Files at the limit, zones and templates stay unreported.');
  for (const part of ['TESTING.md', 'DEPLOYMENT.md', 'knowledge', 'templates', path.join('zone-import', 'raw.md')]) {
    fs.rmSync(path.join(f.project, '.qatlas-brain', part), { recursive: true });
  }
  assert.ok(run(init).stdout.includes('- .qatlas-brain/DEPLOYMENT.md'), 'Init restores a lost reserved file.');

  write(path.join(f.project, '.qatlas-brain', 'PROJECT.md'), 'word\n'.repeat(801));
  assert.ok(run(doctor).stdout.includes('.qatlas-brain/PROJECT.md has 801 words, limit 800. Move details into project/'));
  write(path.join(f.project, '.qatlas-brain', 'PROJECT.md'), 'word\n'.repeat(800));
  assert.ok(!/PROJECT\.md has \d/.test(run(doctor).stdout), 'PROJECT.md at its limit stays unreported.');
  fs.rmSync(path.join(f.project, '.qatlas-brain', 'PROJECT.md'));

  const brainDir = path.join(f.project, '.qatlas-brain');
  const typed = type => '---\ndescription: >\n  Test.\ntype: ' + type + '\nedit: shared\n---\n';
  write(path.join(brainDir, 'PROJECT.md'), typed('policy').replace('type: policy\n', ''));
  write(path.join(brainDir, 'CONVENTIONS.md'), typed('policy'));
  write(path.join(brainDir, 'ROADMAP.md'), typed('policy').replace('type: policy\n', ''));
  write(path.join(brainDir, 'roadmap', 'roadmap-fine.md'), typed('policy').replace('type: policy\n', ''));
  write(path.join(brainDir, 'conventions', 'policy-names.md'), typed('policy'));
  write(path.join(brainDir, 'conventions', 'conventions-fine.md'), typed('policy').replace('type: policy\n', ''));
  write(path.join(brainDir, 'playbooks', 'playbook-fine.md'), typed('playbook'));
  write(path.join(brainDir, 'NOTES.md'), typed('knowledge'));
  write(path.join(brainDir, 'plans', 'plan-old.md'), typed('plan'));
  write(path.join(brainDir, 'docs', 'knowledge-docs.md'), typed('knowledge'));
  write(path.join(brainDir, 'knowledge', 'knowledge-fine.md'), typed('knowledge'));
  write(path.join(brainDir, 'knowledge', 'fact-wrong.md'), typed('knowledge'));
  write(path.join(brainDir, 'knowledge', 'knowledge-bare.md'), '# Bare\n');
  write(path.join(brainDir, 'backlog', 'task-0001-old.md'), '# Old task\n');
  write(path.join(brainDir, 'memory', 'memory-lost.md'), typed('memory'));
  fs.appendFileSync(path.join(brainDir, 'memory', 'MEMORY.md'), '- [Gone](memory-gone.md) - hook.\n');
  write(path.join(f.home, '.qatlas', 'state', 'worktrees', 'x', 'file'), 'x');
  write(path.join(f.project, '.qatlas', 'local', 'team', 'events.jsonl'), '');
  write(path.join(f.project, '.qatlas', 'local', 'slots', 'runs.jsonl'), '');
  write(path.join(f.home, '.qatlas', 'state', 'slots', 'queue', 'x'), '');
  const structure = run(doctor).stdout;
  for (const note of ['.qatlas-brain/NOTES.md is none of the reserved files.',
    '.qatlas-brain/plans/ is no folder of the knowledge space any more.',
    '.qatlas-brain/docs/ is none of the fixed folders.',
    '.qatlas-brain/knowledge/fact-wrong.md lies in knowledge/, so its name starts with knowledge-.',
    '.qatlas-brain/CONVENTIONS.md carries the type policy, which its place replaces. Remove the line.',
    '.qatlas-brain/conventions/policy-names.md carries the type policy,',
    '.qatlas-brain/conventions/policy-names.md lies in conventions/, so its name starts with conventions-.',
    '.qatlas-brain/memory/memory-lost.md carries the type memory,',
    '.qatlas-brain/knowledge/knowledge-bare.md has no frontmatter.',
    '.qatlas-brain/memory/memory-lost.md has no line in MEMORY.md.',
    '.qatlas-brain/memory/MEMORY.md links memory-gone.md, which does not exist.',
    '.qatlas-brain/PROJECT.md has no line with its reading condition in AGENTS.md.',
    '.qatlas-brain/ROADMAP.md has no line with its reading condition in AGENTS.md.',
    '.qatlas-brain/backlog/ holds more than BACKLOG.md.',
    path.join('.qatlas', 'state', 'worktrees') + ': worktrees from before',
    path.join('.qatlas', 'local', 'team') + ': run state',
    path.join('.qatlas', 'local', 'slots') + ': test results',
    path.join('.qatlas', 'state', 'slots') + ': locks and queue of the test slots']) {
    assert.ok(structure.includes(note), note + '\n' + structure);
  }
  assert.ok(!/knowledge-fine|conventions-fine|roadmap|ROADMAP\.md is none|playbook-fine|plan-old|task-0001-old|PROJECT\.md (has (no|the)(?! line)|carries)/.test(structure), structure);
  assert.ok(!structure.includes('MISSING'), 'Structure findings are notes.');

  // qatlas-project migrate reads the same findings and changes nothing.
  const migrate = path.join(pluginRoot, 'scripts', 'qatlas-migrate.js');
  const tree = () => spawnSync('git', ['-C', f.project, 'status', '--porcelain', '-uall'], { encoding: 'utf8' }).stdout;
  const treeBefore = tree();
  const overview = run(migrate).stdout;
  for (const line of ['MIGRATION ' + brainDir, '- rename: 2 ', '- frontmatter: 5 ', '- sort: 3 ', '- entry: ' + RESERVED.length + ' ']) {
    assert.ok(overview.includes(line), line + '\n' + overview);
  }
  const listed = runNode(migrate, ['--target', f.project, '--list'], { cwd: f.project, home: f.home }).stdout;
  assert.ok(listed.includes('rename: .qatlas-brain/knowledge/fact-wrong.md -> .qatlas-brain/knowledge/knowledge-wrong.md'), listed);
  assert.ok(listed.includes('rename: .qatlas-brain/conventions/policy-names.md -> .qatlas-brain/conventions/conventions-names.md'), listed);
  assert.ok(listed.includes('sort: .qatlas-brain/docs/ is none of the fixed folders.'), listed);
  assert.strictEqual(tree(), treeBefore, 'Migrate writes nothing.');
  assert.ok(!overview.includes('- missing:'), overview);
  // A lost part of the setup is a finding of its own, so a migration never ends on OK without it.
  const keep = path.join(brainDir, 'zone-import', '.gitkeep');
  fs.rmSync(path.join(brainDir, 'zone-import'), { recursive: true });
  assert.ok(run(migrate).stdout.includes('- missing: 1 '), run(migrate).stdout);
  const lost = runNode(migrate, ['--target', f.project, '--list'], { cwd: f.project, home: f.home }).stdout;
  assert.ok(lost.includes('missing: .qatlas-brain/zone-import/.gitkeep is missing.'), lost);
  write(keep, '');

  // The library takes the functions that can apply across projects and names them in AGENTS.qatlas.md.
  const lib = path.join(f.home, 'qatlas');
  write(path.join(lib, 'policies', 'tmux.md'), '# Tmux\n');
  write(path.join(lib, 'PROJECT.md'), '# Project\n');
  write(path.join(lib, 'ROADMAP.md'), '# Roadmap\n');
  write(path.join(lib, 'CONVENTIONS.md'), typed('policy').replace('type: policy\n', ''));
  write(path.join(lib, 'PLANNING.md'), typed('policy').replace('type: policy\n', ''));
  write(path.join(lib, 'planning', 'planning-fine.md'), typed('policy').replace('type: policy\n', ''));
  write(path.join(lib, 'playbooks', 'git.md'), typed('playbook'));
  const libraryList = runNode(migrate, ['--library', '--list'], { cwd: f.project, home: f.home }).stdout;
  for (const line of ['sort: ~/qatlas/policies/ is none of the fixed folders.',
    'sort: ~/qatlas/PROJECT.md is none of the reserved files.',
    'sort: ~/qatlas/ROADMAP.md is none of the reserved files.',
    'rename: ~/qatlas/playbooks/git.md -> ~/qatlas/playbooks/playbook-git.md',
    'entry: ~/qatlas/CONVENTIONS.md has no line with its reading condition in AGENTS.qatlas.md.',
    'entry: ~/qatlas/PLANNING.md has no line with its reading condition in AGENTS.qatlas.md.']) {
    assert.ok(libraryList.includes(line), line + '\n' + libraryList);
  }
  assert.ok(!/AGENTS\.qatlas\.md is none|planning/.test(libraryList), libraryList);
  for (const part of ['policies', 'PROJECT.md', 'ROADMAP.md', 'CONVENTIONS.md', 'PLANNING.md', 'planning', 'playbooks']) fs.rmSync(path.join(lib, part), { recursive: true });
  for (const part of ['PROJECT.md', 'ROADMAP.md', 'roadmap', 'CONVENTIONS.md', 'conventions', 'playbooks', 'NOTES.md', 'plans', 'docs', 'knowledge', path.join('backlog', 'task-0001-old.md')]) {
    fs.rmSync(path.join(brainDir, part), { recursive: true });
  }
  fs.rmSync(path.join(f.home, '.qatlas'), { recursive: true });
  fs.rmSync(path.join(f.project, '.qatlas'), { recursive: true });

  const memoryDir = path.join(f.project, '.qatlas-brain', 'memory');
  fs.rmSync(memoryDir, { recursive: true });
  assert.ok(run(doctor).stdout.includes('.qatlas-brain/memory/MEMORY.md is missing'));
  run(init);
  assert.ok(fs.existsSync(path.join(memoryDir, 'MEMORY.md')), 'With repo memory enabled, the index seed is restored.');

  fs.rmSync(memoryDir, { recursive: true });
  write(path.join(f.project, '.qatlas', 'plugins', 'config.json'), { format: 1, memory: { enable: false } });
  assert.strictEqual(run(init).status, 0);
  assert.strictEqual(fs.existsSync(memoryDir), false, 'With repo memory disabled, no memory folder is created.');

  const sub = path.join(f.project, 'src', 'deep');
  fs.mkdirSync(sub, { recursive: true });
  const fromSub = runNode(init, ['--target', sub], { cwd: sub, home: f.home });
  assert.strictEqual(fromSub.status, 0, fromSub.stdout);
  assert.strictEqual(fs.existsSync(path.join(f.project, 'src', '.qatlas-brain')), false,
    'Init inside a repo works on its root, never on a subfolder.');
  assert.strictEqual(fs.existsSync(path.join(sub, '.qatlas-brain')), false);
  assert.strictEqual(fs.existsSync(path.join(sub, 'AGENTS.md')), false);

  const agentsOnly = fixture('init-agents-only');
  initProject(agentsOnly);
  write(path.join(agentsOnly.project, 'AGENTS.md'), '# Own\n');
  write(path.join(agentsOnly.project, 'readme.rst'), 'Own\n');
  const bound = runNode(init, ['--target', agentsOnly.project], { cwd: agentsOnly.project, home: agentsOnly.home });
  assert.strictEqual(bound.status, 0, bound.stdout);
  assert.strictEqual(fs.readFileSync(path.join(agentsOnly.project, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n',
    'An existing AGENTS.md gets the CLAUDE.md that binds it.');
  assert.strictEqual(fs.readFileSync(path.join(agentsOnly.project, 'AGENTS.md'), 'utf8'), '# Own\n');
  assert.strictEqual(fs.existsSync(path.join(agentsOnly.project, 'README.md')), false,
    'An existing README in any format stays the only one.');

  const claudeOnly = fixture('init-claude-only');
  initProject(claudeOnly);
  write(path.join(claudeOnly.project, 'CLAUDE.md'), '# Own\n');
  const entry = runNode(init, ['--target', claudeOnly.project], { cwd: claudeOnly.project, home: claudeOnly.home });
  assert.strictEqual(entry.status, 0, entry.stdout);
  assert.ok(fs.readFileSync(path.join(claudeOnly.project, 'AGENTS.md'), 'utf8').includes('## Projektwissen'),
    'A project with only CLAUDE.md still gets AGENTS.md as the entry.');
  assert.strictEqual(fs.readFileSync(path.join(claudeOnly.project, 'CLAUDE.md'), 'utf8'), '# Own\n',
    'The CLAUDE.md of the user stays untouched.');
  assert.ok(entry.stdout.includes('NOTES\n- CLAUDE.md does not import AGENTS.md'), entry.stdout);
  assert.ok(!bound.stdout.includes('does not import AGENTS.md'), 'A CLAUDE.md that imports AGENTS.md needs no note.');
}

// A knowledge space of the former names is a matter of migrate; init must not put an empty file beside it.
function testFormerNames() {
  const f = fixture('former-names');
  initProject(f);
  const brain = path.join(f.project, '.qatlas-brain');
  write(path.join(brain, 'OPERATIONS.md'), '---\ndescription: >\n  Test.\nedit: locked\n---\n\n# Operations\n\nRelease by hand.\n');
  write(path.join(brain, 'operations', 'operations-app.md'), '---\ndescription: >\n  Test.\nedit: locked\n---\n\n# App\n');
  const run = (script, ...args) => runNode(path.join(pluginRoot, 'scripts', script), ['--target', f.project, ...args],
    { cwd: f.project, home: f.home });
  assert.strictEqual(run('qatlas-init.js').status, 0);
  assert.strictEqual(fs.existsSync(path.join(brain, 'DEPLOYMENT.md')), false);
  assert.ok(fs.existsSync(path.join(brain, 'DESIGN.md')));
  const list = run('qatlas-migrate.js', '--list').stdout;
  assert.ok(list.includes('rename: .qatlas-brain/OPERATIONS.md -> .qatlas-brain/DEPLOYMENT.md\n'), list);
  assert.ok(list.includes('rename: .qatlas-brain/operations/ -> .qatlas-brain/deployment/\n'), list);
  assert.ok(!/(sort|missing): .*(OPERATIONS|DEPLOYMENT|operations)/.test(list), list);
  fs.renameSync(path.join(brain, 'OPERATIONS.md'), path.join(brain, 'DEPLOYMENT.md'));
  fs.renameSync(path.join(brain, 'operations'), path.join(brain, 'deployment'));
  assert.ok(run('qatlas-migrate.js', '--list').stdout.includes(
    'rename: .qatlas-brain/deployment/operations-app.md -> .qatlas-brain/deployment/deployment-app.md'));
}

// The audit is due without a date and until it is done, postponed or switched off.
function testAudit() {
  const f = fixture('audit');
  initProject(f);
  const file = path.join(f.project, '.qatlas', 'plugins', 'config.json');
  const userFile = path.join(f.home, '.qatlas', 'plugins', 'config.json');
  const audit = (...args) => runNode(path.join(pluginRoot, 'scripts', 'qatlas-audit.js'), ['--target', f.project, ...args],
    { cwd: f.project, home: f.home });
  const due = (block = 'qatlas') => hookOutput(f, block).split('\n').find(line => line.startsWith('QATLAS AUDIT: ')) || '';
  const stored = () => JSON.parse(fs.readFileSync(file, 'utf8'));
  const inDays = days => { const date = new Date(); date.setDate(date.getDate() + days);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-'); };

  assert.strictEqual(due(), '', 'A project without Qatlas has nothing to audit.');
  assert.ok(audit('--done').stdout.startsWith('NO SPACE'));
  assert.strictEqual(fs.existsSync(file), false);

  write(path.join(f.project, '.qatlas-brain', 'PROJECT.md'), '# Project\n\nPurpose.\n');
  assert.ok(due().includes('no date set yet') && due().includes('Start nothing before they answer'), due());
  assert.ok(fs.existsSync(due().split('Procedure: ')[1]), 'The note names an existing procedure.');
  assert.strictEqual(due('subagent'), '', 'Only the session start reports.');

  write(file, { format: 1, protection: { 'personal-data': 'warn' }, audit: { days: 14 } });
  assert.strictEqual(audit('--done').stdout.trim(), 'NEXT AUDIT ' + inDays(14));
  assert.deepStrictEqual(stored(), { format: 1, protection: { 'personal-data': 'warn' }, audit: { days: 14, next: inDays(14) } },
    'Everything else in the file stays.');
  assert.strictEqual(due(), '');
  assert.strictEqual(audit('--until', inDays(3)).stdout.trim(), 'NEXT AUDIT ' + inDays(3));
  for (const wrong of ['2020-01-01', '2099-02-30', 'soon']) assert.strictEqual(audit('--until', wrong).status, 2, wrong);
  assert.strictEqual(audit('--until').status, 2);
  assert.strictEqual(stored().audit.next, inDays(3), 'A refused date changes nothing.');

  write(file, { format: 1, audit: { next: inDays(0) } });
  assert.ok(due().includes('since ' + inDays(0)), 'The day itself is due.');
  write(userFile, { format: 1, audit: { mode: 'auto' } });
  assert.ok(due().includes('without asking'), due());
  write(userFile, { format: 1, audit: { mode: 'off' } });
  assert.strictEqual(due(), '', 'The user switches it off for all projects.');
  write(file, { format: 1, audit: { mode: 'remind' } });
  assert.ok(due(), 'A project value overrides the one of the user.');
  fs.rmSync(userFile);
  write(file, { format: 1, audit: { mode: 'off' } });
  assert.strictEqual(due(), '');

  for (const [bad, text] of [[{ mode: 'yes' }, 'audit.mode must be one of'], [{ days: 0 }, 'audit.days must be'],
    [{ next: '2099-02-30' }, 'audit.next must be a date'], [[], 'audit must be an object']]) {
    write(file, { format: 1, audit: bad });
    const state = readConfigWithHome(f.home, f.project);
    assert.ok(state.problems.some(line => line.includes(text)), text);
    assert.strictEqual(state.protectionValid, true, 'A mistake here never stops a commit.');
    assert.strictEqual(due(), '', 'An invalid value starts nothing.');
  }
  write(userFile, { format: 1, audit: { next: inDays(3) } });
  assert.ok(readConfigWithHome(f.home, f.project).unknown.some(line => line.endsWith('unknown key audit.next.')),
    'The date belongs to a project.');
  write(file, '{ broken');
  assert.strictEqual(audit('--done').status, 1);
  assert.strictEqual(fs.readFileSync(file, 'utf8'), '{ broken', 'A broken file is never overwritten.');
  assert.strictEqual(due(), '');
}

// The backlog block carries the counts of the local backlog only while the project is bound to it.
function testLocalBacklogLine() {
  const f = fixture('context-local-backlog');
  initProject(f);
  const run = (script, ...args) => runNode(path.join(pluginRoot, 'scripts', script), args, { cwd: f.project, home: f.home });
  assert.strictEqual(run('qatlas-init.js').status, 0);
  const added = run('qatlas-backlog.js', 'add', '--title', 'First');
  assert.strictEqual(added.status, 0, added.stderr);
  assert.ok(hookOutput(f, 'project-backlog').includes('LOCAL BACKLOG: 1 draft'), hookOutput(f, 'project-backlog'));
  write(path.join(f.project, '.qatlas-brain', 'backlog', 'BACKLOG.md'), '# Backlog\n\n- Tracker elsewhere.\n');
  assert.ok(!hookOutput(f, 'project-backlog').includes('LOCAL BACKLOG'), 'A leftover checkout of a former binding stays out.');
}

function testStatuslineRefresh() {
  const f = fixture('statusline');
  const setup = path.join(pluginRoot, 'scripts', 'qatlas-statusline-claude.js');
  const copy = path.join(f.home, '.qatlas', 'plugins', 'statusline.js');
  const marker = path.join(f.home, '.qatlas', 'plugins', 'runtime', 'VERSION');
  const version = JSON.parse(fs.readFileSync(path.join(pluginRoot, '.claude-plugin', 'plugin.json'), 'utf8')).version;
  hookOutput(f, 'qatlas');
  assert.strictEqual(fs.existsSync(copy), false, 'Without a set-up status line nothing is copied.');

  write(copy, '// old\n');
  hookOutput(f, 'qatlas');
  assert.ok(fs.readFileSync(copy, 'utf8').includes('Renders Claude session JSON'));
  assert.strictEqual(fs.readFileSync(marker, 'utf8').trim(), version);

  write(marker, '999.0.0\n');
  write(copy, '// newer\n');
  hookOutput(f, 'qatlas');
  assert.strictEqual(fs.readFileSync(copy, 'utf8'), '// newer\n', 'An older plugin never downgrades the copy.');

  write(copy, '// codex\n');
  write(marker, '0.0.1\n');
  hookOutput(f, 'qatlas', true);
  assert.strictEqual(fs.readFileSync(copy, 'utf8'), '// codex\n', 'Codex does not use the Claude renderer.');

  const settingsFile = path.join(f.home, '.claude', 'settings.json');
  const foreign = { type: 'command', command: 'echo own' };
  write(settingsFile, { statusLine: foreign, theme: 'dark' });
  const result = runNode(setup, ['setup'], { cwd: f.project, home: f.home });
  assert.strictEqual(result.status, 0, result.stderr);
  assert.strictEqual(fs.readFileSync(marker, 'utf8').trim(), version);
  let settings = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
  assert.ok(settings.statusLine.command.includes('.qatlas/plugins/statusline.js'));
  assert.strictEqual(fs.existsSync(path.join(f.home, '.qatlas', 'plugins', 'config.json')), false,
    'Setup writes no config.json; the shipped defaults apply.');
  assert.deepStrictEqual(fs.readdirSync(path.join(f.home, '.qatlas', 'plugins', 'runtime')).sort(),
    ['VERSION', 'config-loader.js'], 'The status line copy needs no YAML runtime.');

  write(path.join(f.home, '.qatlas', 'plugins', 'config.json'),
    { format: 1, statusline: { widgets: { dir: { on: true } } } });
  const rendered = spawnSync(process.execPath, [copy], {
    input: JSON.stringify({ model: { display_name: 'Some Model' }, workspace: { current_dir: '/x/proj' } }),
    env: { ...process.env, HOME: f.home, NO_COLOR: '1' }, encoding: 'utf8',
  });
  assert.strictEqual(rendered.status, 0, rendered.stderr);
  assert.ok(rendered.stdout.includes('proj') && !rendered.stdout.includes('Some Model'), rendered.stdout);

  // A second setup keeps what the user changed, in the statusline block and in the settings entry.
  settings.statusLine.refreshInterval = 5;
  write(settingsFile, settings);
  const block = fs.readFileSync(path.join(f.home, '.qatlas', 'plugins', 'config.json'), 'utf8');
  assert.strictEqual(runNode(setup, ['setup'], { cwd: f.project, home: f.home }).status, 0);
  assert.strictEqual(fs.readFileSync(path.join(f.home, '.qatlas', 'plugins', 'config.json'), 'utf8'), block);
  assert.strictEqual(JSON.parse(fs.readFileSync(settingsFile, 'utf8')).statusLine.refreshInterval, 5);

  // Without a block the shipped selection applies: cost last, out off, no label on the model.
  const session = JSON.stringify({ model: { display_name: 'Some Model' }, workspace: { current_dir: '/x/proj' },
    cost: { total_cost_usd: 1 }, context_window: { total_output_tokens: 5000 } });
  const render = () => spawnSync(process.execPath, [copy], {
    input: session, env: { ...process.env, HOME: f.home, NO_COLOR: '1', COLUMNS: '' }, encoding: 'utf8',
  }).stdout;
  fs.rmSync(path.join(f.home, '.qatlas', 'plugins', 'config.json'));
  assert.strictEqual(render(), 'Some Model • Dir: proj • Method: API • Costs: 💰$1.00');
  write(path.join(f.home, '.qatlas', 'plugins', 'config.json'), { format: 1, statusline: { widgets: { out: {} } } });
  assert.strictEqual(render(), 'Out: 5K', 'A listed widget shows even if it is off by default.');

  // A widget listed without its own bar keeps the shipped thresholds: yellow from 30 %.
  write(path.join(f.home, '.qatlas', 'plugins', 'config.json'), { format: 1, statusline: { widgets: { context: {} } } });
  const bar = spawnSync(process.execPath, [copy], {
    input: JSON.stringify({ context_window: { total_input_tokens: 32000, context_window_size: 100000 } }),
    env: { ...process.env, HOME: f.home }, encoding: 'utf8',
  });
  assert.ok(bar.stdout.includes('\x1b[38;2;240;200;8m') && bar.stdout.includes('32%'), JSON.stringify(bar.stdout));
  fs.rmSync(path.join(f.home, '.qatlas', 'plugins', 'config.json'));

  const removed = runNode(setup, ['remove'], { cwd: f.project, home: f.home });
  assert.strictEqual(removed.status, 0, removed.stderr);
  settings = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
  assert.deepStrictEqual(settings, { statusLine: foreign, theme: 'dark' }, 'Remove restores the previous entry.');
  assert.strictEqual(fs.existsSync(copy), false);
  assert.strictEqual(fs.existsSync(marker), false);
  hookOutput(f, 'qatlas');
  assert.strictEqual(fs.existsSync(copy), false, 'After remove the session start copies nothing.');

  const again = runNode(setup, ['remove'], { cwd: f.project, home: f.home });
  assert.strictEqual(again.status, 0, again.stderr);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(settingsFile, 'utf8')).statusLine, foreign,
    'A foreign entry is never removed.');
}

function testStatuslineCodex() {
  const f = fixture('statusline-codex');
  const script = path.join(pluginRoot, 'scripts', 'qatlas-statusline-codex.js');
  const config = path.join(f.root, 'config.toml');
  const previous = path.join(f.home, '.qatlas', 'state', 'statusline', 'codex-previous.json');
  const run = (...args) => runNode(script, [...args, '--config', config], { cwd: f.project, home: f.home });
  const own = '# keep me\nmodel = "x"\n\n[tui]\nstatus_line = [\n  "model", # first\n  "git-branch",\n]\n\n[other]\nkey = 1\n';
  write(config, own);

  // Setup without options keeps an existing list; only --defaults replaces it.
  let result = run('setup');
  assert.strictEqual(result.status, 0, result.stderr);
  assert.strictEqual(fs.readFileSync(config, 'utf8'), own);
  assert.strictEqual(fs.existsSync(previous), false);

  result = run('setup', '--defaults');
  assert.strictEqual(result.status, 0, result.stderr);
  let text = fs.readFileSync(config, 'utf8');
  assert.ok(text.startsWith('# keep me\nmodel = "x"\n') && text.endsWith('[other]\nkey = 1\n'), text);
  assert.ok(text.includes('status_line = ["model-with-reasoning", "project-name"') && text.includes('status_line_use_colors = true'), text);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(previous, 'utf8')), { items: ['model', 'git-branch'], colors: null });

  // Without --defaults the existing list is the base; a second setup keeps the first previous state.
  result = run('setup', '--disable', 'used-tokens', '--enable', 'thread-title', '--colors', 'off');
  assert.strictEqual(result.status, 0, result.stderr);
  text = fs.readFileSync(config, 'utf8');
  assert.ok(!text.includes('"used-tokens"') && text.includes('"thread-title"]') && text.includes('status_line_use_colors = false'), text);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(previous, 'utf8')).items, ['model', 'git-branch']);
  assert.strictEqual(run('setup', '--enable', 'no-such-item').status, 1);
  assert.strictEqual(fs.readFileSync(config, 'utf8'), text, 'A rejected call writes nothing.');
  assert.strictEqual(run('setup', '--enable', 'thread-title').status, 0);
  assert.strictEqual(fs.readFileSync(config, 'utf8'), text, 'A later setup keeps the colors the user turned off.');

  result = run('remove');
  assert.strictEqual(result.status, 0, result.stderr);
  assert.strictEqual(fs.readFileSync(config, 'utf8'),
    '# keep me\nmodel = "x"\n\n[tui]\nstatus_line = ["model", "git-branch"]\n\n[other]\nkey = 1\n',
    'Remove restores the previous list and drops the colors line the preset wrote.');
  assert.strictEqual(fs.existsSync(previous), false);

  // Without a previous list setup adds a [tui] table and remove takes it away again.
  write(config, 'model = "x"\n');
  assert.strictEqual(run('setup').status, 0);
  assert.ok(fs.readFileSync(config, 'utf8').startsWith('model = "x"\n\n[tui]\nstatus_line = ['));
  assert.strictEqual(fs.existsSync(previous), false);
  assert.strictEqual(run('remove').status, 0);
  assert.strictEqual(fs.readFileSync(config, 'utf8'), 'model = "x"\n');
}

function testProjectStore() {
  const f = fixture('store');
  const root = fs.realpathSync(f.root);
  const home = fs.realpathSync(f.home);
  const projects = path.join(home, '.qatlas', 'projects');
  const loader = require.resolve('../plugins/qatlas/scripts/runtime/project-store.js');
  const previous = process.env.HOME;
  process.env.HOME = home;
  try {
    const store = require(loader);
    const git = (cwd, ...args) => spawnSync('git', ['-C', cwd, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' });
    const repo = path.join(root, 'My Repo');
    fs.mkdirSync(repo);
    git(repo, 'init', '-q', '-b', 'main');
    git(repo, 'commit', '-q', '--allow-empty', '-m', 'x');
    const folders = () => fs.existsSync(projects) ? fs.readdirSync(projects) : [];

    // Read access creates nothing and finds nothing.
    assert.strictEqual(store.readState(repo), null);
    assert.strictEqual(fs.existsSync(path.join(home, '.qatlas')), false);
    assert.strictEqual(fs.existsSync(path.join(repo, '.qatlas')), false);

    const state = store.ensureState(repo);
    assert.match(path.basename(state), /^my-repo-uid[0-9a-f]{8}$/);
    assert.strictEqual(path.dirname(state), projects);
    assert.strictEqual(fs.readFileSync(path.join(state, 'path'), 'utf8').trim(), repo);
    const id = fs.readFileSync(path.join(repo, '.qatlas', 'local', 'uid'), 'utf8').trim();
    assert.match(id, /^[0-9a-f]{8}$/);
    assert.strictEqual(git(repo, 'status', '--short').stdout, '', 'The id file stays out of git status.');
    assert.strictEqual(store.readState(repo), state);
    assert.strictEqual(store.ensureState(repo), state);

    // A linked worktree and a subfolder share the state of the primary working tree.
    const tree = path.join(root, 'tree');
    assert.strictEqual(git(repo, 'worktree', 'add', '-q', '-b', 'side', tree).status, 0);
    assert.strictEqual(store.ensureState(tree), state);
    assert.strictEqual(store.readState(tree), state);
    assert.strictEqual(fs.existsSync(path.join(tree, '.qatlas')), false);
    fs.mkdirSync(path.join(repo, 'sub'));
    assert.strictEqual(store.readState(path.join(repo, 'sub')), state);
    git(repo, 'worktree', 'remove', '--force', tree);

    // A clone gets its own id.
    const clone = path.join(root, 'clone');
    assert.strictEqual(spawnSync('git', ['clone', '-q', repo, clone]).status, 0);
    const cloneState = store.ensureState(clone);
    assert.notStrictEqual(cloneState, state);
    assert.strictEqual(folders().length, 2);

    // Moving the project and renaming the state folder keep the assignment, the path follows the move.
    const moved = path.join(root, 'moved');
    fs.renameSync(repo, moved);
    assert.strictEqual(store.readState(moved), state);
    assert.strictEqual(store.ensureState(moved), state);
    assert.strictEqual(fs.readFileSync(path.join(state, 'path'), 'utf8').trim(), moved);
    const renamed = path.join(projects, 'chosen-name-uid' + id);
    fs.renameSync(state, renamed);
    assert.strictEqual(store.readState(moved), renamed);
    assert.strictEqual(store.ensureState(moved), renamed);
    assert.strictEqual(folders().length, 2);

    // Without the id file the write access takes over the id of the folder whose path points here.
    fs.rmSync(path.join(moved, '.qatlas'), { recursive: true });
    assert.strictEqual(store.readState(moved), null);
    assert.strictEqual(store.ensureState(moved), renamed);
    assert.strictEqual(fs.readFileSync(path.join(moved, '.qatlas', 'local', 'uid'), 'utf8').trim(), id);
    assert.strictEqual(git(moved, 'status', '--short').stdout, '');

    // The same id in two folders is an error naming both, and no folder is chosen.
    const twin = path.join(projects, 'twin-uid' + id);
    fs.mkdirSync(twin);
    for (const call of [store.readState, store.ensureState]) {
      assert.throws(() => call(moved), error => error.message.includes(renamed) && error.message.includes(twin));
    }
    fs.rmdirSync(twin);

    // Outside git: the nearest folder upwards with .qatlas, else the start folder. Home is never a project.
    const plain = path.join(root, 'plain');
    fs.mkdirSync(path.join(plain, '.qatlas'), { recursive: true });
    fs.mkdirSync(path.join(plain, 'a', 'b'), { recursive: true });
    assert.strictEqual(store.projectDir(path.join(plain, 'a', 'b')), plain);
    const plainState = store.ensureState(path.join(plain, 'a', 'b'));
    assert.ok(fs.existsSync(path.join(plain, '.qatlas', 'local', 'uid')));
    assert.strictEqual(store.readState(plain), plainState);
    const lone = path.join(root, 'lone');
    fs.mkdirSync(lone);
    fs.mkdirSync(path.join(home, 'work'));
    // The temp folder may itself lie below a folder with .qatlas; hide everything above the fixture.
    const { existsSync } = fs;
    fs.existsSync = file => file.startsWith(root + path.sep) && existsSync(file);
    try {
      assert.strictEqual(store.projectDir(lone), lone);
      assert.strictEqual(store.projectDir(home), null);
      assert.strictEqual(store.ensureState(home), null);
      assert.strictEqual(store.projectDir(path.join(home, 'work')), path.join(home, 'work'));
    } finally {
      fs.existsSync = existsSync;
    }
    assert.strictEqual(fs.existsSync(path.join(home, '.qatlas', 'local')), false);

    // A submodule is a project in its own working tree, also seen from one of its linked working trees.
    const outer = path.join(root, 'outer');
    fs.mkdirSync(outer);
    git(outer, 'init', '-q');
    const mod = path.join(outer, 'mod');
    assert.strictEqual(git(outer, '-c', 'protocol.file.allow=always', 'submodule', '--quiet', 'add', clone, 'mod').status, 0);
    assert.strictEqual(store.projectDir(mod), mod);
    const modTree = path.join(root, 'mod-tree');
    assert.strictEqual(git(mod, 'worktree', 'add', '-q', '-b', 'mod-side', modTree).status, 0);
    assert.strictEqual(store.projectDir(modTree), mod);
  } finally {
    process.env.HOME = previous;
  }
}

function listFiles(dir) {
  const out = [];
  const walk = d => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const file = path.join(d, entry.name);
      out.push(path.relative(dir, file) + (entry.isDirectory() ? '/' : ':' + fs.readFileSync(file, 'utf8').length));
      if (entry.isDirectory()) walk(file);
    }
  };
  walk(dir);
  return out.sort();
}

function testSizeLimitsMatchReference() {
  const checks = require('../plugins/qatlas/scripts/runtime/knowledge-checks.js');
  const lines = fs.readFileSync(checks.SIZE_REFERENCE, 'utf8').split('\n').filter(line => line.includes('Wörter'));
  const limitOf = pattern => {
    const found = lines.filter(line => pattern.test(line));
    assert.strictEqual(found.length, 1, 'One limit line per kind in the reference: ' + pattern);
    return Number(/höchstens ([\d.]+) Wörter/.exec(found[0])[1].replace(/\./g, ''));
  };
  assert.strictEqual(limitOf(/PROJECT\.md/), checks.wordLimit('PROJECT.md'));
  assert.strictEqual(limitOf(/reservierte Datei/), checks.wordLimit('TESTING.md'));
  assert.strictEqual(limitOf(/Markdown-Datei/), checks.wordLimit('knowledge/knowledge-x.md'));
  const index = /^- `MEMORY\.md`.*höchstens (\d+) Einträge und ([\d.]+) Zeichen/m.exec(fs.readFileSync(checks.SIZE_REFERENCE, 'utf8'));
  assert.deepStrictEqual([Number(index[1]), Number(index[2].replace('.', ''))], [checks.INDEX_ENTRIES, checks.INDEX_CHARACTERS]);
}

function testDoctorProjectState() {
  const f = fixture('doctor-state');
  const projects = path.join(f.home, '.qatlas', 'projects');
  const doctor = path.join(pluginRoot, 'scripts', 'qatlas-doctor.js');
  const run = () => runNode(doctor, ['--target', f.project], { cwd: f.project, home: f.home });
  const folder = (name, projectPath) => {
    write(path.join(projects, name, 'path'), projectPath === undefined ? '' : projectPath + '\n');
    if (projectPath === undefined) fs.rmSync(path.join(projects, name, 'path'));
  };
  const own = fs.realpathSync(f.project);
  const withId = (dir, id) => write(path.join(dir, '.qatlas', 'local', 'uid'), id + '\n');

  // No state anywhere: nothing about project state, and nothing is created.
  fs.rmSync(f.home, { recursive: true });
  fs.mkdirSync(f.home);
  assert.ok(!/project state|state folder/.test(run().stdout));
  assert.strictEqual(fs.existsSync(path.join(f.home, '.qatlas')), false);

  withId(f.project, 'aaaaaaaa');
  folder('mine-uidaaaaaaaa', own);
  const other = path.join(f.root, 'other');
  withId(other, 'cccccccc');
  folder('valid-uidcccccccc', other);
  folder('nosuffix', path.join(f.root, 'gone'));
  folder('nopath-uid11111111');
  folder('gone-uid22222222', path.join(f.root, 'gone'));
  const foreign = path.join(f.root, 'foreign');
  withId(foreign, 'ffffffff');
  folder('foreign-uid33333333', foreign);
  // A project that lost its id file is taken over again on the next write, so it is no finding.
  const lost = path.join(f.root, 'lost');
  fs.mkdirSync(lost);
  folder('lost-uid44444444', lost);

  const before = [listFiles(f.home), listFiles(f.project)];
  const out = run().stdout;
  assert.ok(!out.includes('project state:'), out);
  const notes = out.slice(out.indexOf('NOTES'));
  assert.strictEqual(notes.split('\n').filter(line => line.startsWith('- ')).length, 3, out);
  assert.ok(notes.includes(path.join(projects, 'nopath-uid11111111') + ' has no path file'));
  assert.ok(notes.includes(path.join(projects, 'gone-uid22222222')) && notes.includes(path.join(f.root, 'gone')));
  assert.ok(notes.includes(path.join(projects, 'foreign-uid33333333')) && notes.includes(foreign));
  assert.ok(!notes.includes('mine-uid') && !notes.includes('valid-uid') && !notes.includes('nosuffix') && !notes.includes('lost-uid'));

  // The same id in two folders is reported with both paths.
  folder('twin-uidaaaaaaaa', own);
  const twin = run().stdout;
  assert.ok(twin.split('NOTES')[0].includes('project state: '), twin);
  assert.ok(twin.includes(path.join(projects, 'mine-uidaaaaaaaa')) && twin.includes(path.join(projects, 'twin-uidaaaaaaaa')));
  fs.rmSync(path.join(projects, 'twin-uidaaaaaaaa'), { recursive: true });

  assert.deepStrictEqual([listFiles(f.home), listFiles(f.project)], before, 'Doctor changes neither home nor project.');
}

function testKnowledgeHook() {
  const f = fixture('knowledge-hook');
  initProject(f);
  const script = path.join(pluginRoot, 'hooks', 'qatlas-knowledge-check.js');
  const brain = path.join(f.project, '.qatlas-brain');
  const doctor = path.join(pluginRoot, 'scripts', 'qatlas-doctor.js');
  const hook = (input, codex = false, cwd = f.project) => {
    const env = codex ? { PLUGIN_ROOT: pluginRoot, CLAUDE_PLUGIN_ROOT: '' } : {};
    const result = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8',
      env: { ...process.env, HOME: f.home, CLAUDE_PROJECT_DIR: '', ...env }, input });
    assert.strictEqual(result.status, 0, result.stderr);
    return result.stdout;
  };
  const claude = (tool = 'Write') => JSON.stringify({ hook_event_name: 'PostToolUse', cwd: f.project, tool_name: tool,
    tool_input: { file_path: path.join(brain, 'x.md') } });
  const codex = JSON.stringify({ hook_event_name: 'PostToolUse', cwd: f.project, tool_name: 'apply_patch',
    tool_input: { command: '*** Begin Patch\n*** End Patch' } });
  const notes = out => out ? JSON.parse(out).hookSpecificOutput.additionalContext : '';

  write(path.join(f.project, 'AGENTS.md'), '# Own\n');
  write(path.join(brain, 'knowledge', 'knowledge-a.md'), 'word\n');
  assert.strictEqual(hook(claude()), '', 'The first call only stores the baseline.');
  assert.deepStrictEqual(fs.readdirSync(f.project).sort(), ['.git', '.qatlas', 'AGENTS.md', '.qatlas-brain'].sort());

  write(path.join(brain, 'knowledge', 'knowledge-a.md'), 'word '.repeat(3501));
  const over = hook(claude('Edit'));
  const parsed = JSON.parse(over).hookSpecificOutput;
  assert.strictEqual(parsed.hookEventName, 'PostToolUse');
  assert.ok(parsed.additionalContext.includes('.qatlas-brain/knowledge/knowledge-a.md has 3501 words, limit 3500.'), over);
  assert.ok(parsed.additionalContext.includes('size-limits.md'), 'The note names the reference.');
  assert.strictEqual(hook(codex, true), '', 'An unchanged file over the limit is not reported again.');
  write(path.join(f.project, 'src', 'code.js'), 'x\n');
  assert.strictEqual(hook(claude()), '', 'A change outside the knowledge space stays silent.');

  write(path.join(brain, 'knowledge', 'knowledge-a.md'), 'word '.repeat(3500));
  assert.strictEqual(hook(claude()), '', 'A file at its limit stays silent.');
  write(path.join(brain, 'PROJECT.md'), 'word\n'.repeat(801));
  const project = notes(hook(codex, true));
  assert.ok(project.includes('.qatlas-brain/PROJECT.md has 801 words, limit 800. Move details into project/'), project);
  assert.ok(project.includes('.qatlas-brain/PROJECT.md has no line with its reading condition in AGENTS.md.'), project);

  write(path.join(brain, 'PROJECT.md'), 'word\n'.repeat(5));
  const open = notes(hook(claude()));
  assert.ok(open.includes('PROJECT.md has no line'), 'A reserved file without a line is reported after its write.');
  write(path.join(f.project, 'AGENTS.md'), '# Own\nPROJECT.md: read it first.\n');
  assert.strictEqual(hook(claude()), '', 'A written AGENTS.md that names the file stays silent.');
  write(path.join(brain, 'TESTING.md'), 'word\n');
  write(path.join(f.project, 'AGENTS.md'), '# Own\nPROJECT.md: read it first.\n\n');
  assert.strictEqual(notes(hook(claude())), '.qatlas-brain/TESTING.md has no line with its reading condition in AGENTS.md.',
    'Writing AGENTS.md reports a reserved file it leaves out.');

  // The doctor reports the same sentences from the same code.
  write(path.join(brain, 'knowledge', 'knowledge-a.md'), 'word '.repeat(3501));
  const hooked = notes(hook(claude()));
  const doctored = runNode(doctor, ['--target', f.project], { cwd: f.project, home: f.home }).stdout;
  for (const line of hooked.split('\n')) assert.ok(doctored.includes(line), 'The doctor lacks: ' + line);

  assert.strictEqual(hook('{broken'), '', 'Broken input ends silently with 0.');
  assert.strictEqual(hook(''), '', 'Empty input ends silently with 0.');
  assert.strictEqual(hook(claude(), false, path.join(f.project, 'src')), '', 'A subfolder finds the project.');

  // A session that moved into a nested repo without a knowledge space keeps its project.
  const inner = path.join(f.project, 'inner');
  fs.mkdirSync(path.join(inner, '.git'), { recursive: true });
  write(path.join(brain, 'knowledge', 'knowledge-b.md'), 'word '.repeat(3501));
  const fromInner = env => spawnSync(process.execPath, [script], { cwd: inner, encoding: 'utf8',
    env: { ...process.env, HOME: f.home, CLAUDE_PROJECT_DIR: '', ...env }, input: JSON.stringify({ cwd: inner }) }).stdout;
  assert.strictEqual(fromInner({}), '', 'A nested repo alone is no project.');
  assert.ok(notes(fromInner({ CLAUDE_PROJECT_DIR: f.project })).includes('knowledge-b.md has 3501 words'));

  const plain = fixture('knowledge-hook-plain');
  initProject(plain);
  write(path.join(plain.project, 'AGENTS.md'), '# Own\n');
  const quiet = spawnSync(process.execPath, [script], { cwd: plain.project, encoding: 'utf8', input: JSON.stringify({ cwd: plain.project }),
    env: { ...process.env, HOME: plain.home, CLAUDE_PROJECT_DIR: '' } });
  assert.strictEqual(quiet.status, 0);
  assert.strictEqual(quiet.stdout, '');
  assert.strictEqual(fs.existsSync(path.join(plain.project, '.qatlas')), false, 'No state without a knowledge space.');
  assert.strictEqual(fs.existsSync(path.join(plain.home, '.qatlas')), false);
}

function testProjectWatch() {
  const f = fixture('project-watch');
  initProject(f);
  const script = path.join(pluginRoot, 'hooks', 'qatlas-knowledge-check.js');
  const file = path.join(f.project, '.qatlas-brain', 'PROJECT.md');
  const other = path.join(f.project, 'src', 'code.js');
  const hook = input => {
    const result = spawnSync(process.execPath, [script], { cwd: f.project, encoding: 'utf8',
      env: { ...process.env, HOME: f.home, CLAUDE_PROJECT_DIR: '' }, input: JSON.stringify({ hook_event_name: 'PostToolUse', cwd: f.project, ...input }) });
    assert.strictEqual(result.status, 0, result.stderr);
    return result.stdout ? JSON.parse(result.stdout).hookSpecificOutput.additionalContext : '';
  };
  const wrote = target => ({ tool_name: 'Write', tool_input: { file_path: target } });
  const start = () => hookOutput(f, 'qatlas');
  const MARK = 'QATLAS PROJECT CHANGED: ';
  const git = (...args) => assert.strictEqual(spawnSync('git', ['-C', f.project, ...args]).status, 0, args.join(' '));

  write(path.join(f.project, 'AGENTS.md'), '# Own\nPROJECT.md: read it first.\n');
  write(file, 'a\n');
  assert.ok(!start().includes(MARK), 'Without state the session start has no baseline.');
  assert.strictEqual(fs.existsSync(path.join(f.home, '.qatlas')), false, 'The session start creates no state.');
  assert.strictEqual(hook(wrote(other)), '', 'The first call only stores the baseline.');

  write(file, 'b\n');
  assert.ok(!hook(wrote(file)).includes(MARK), 'A write that names the file is the agent\'s own.');
  assert.ok(!start().includes(MARK), 'An own change is known at the next session start.');

  write(file, 'c\n');
  const started = start();
  assert.ok(started.includes(MARK) && started.includes('uncommitted in the working tree'), started);
  assert.ok(started.includes('playbook-keep-current.md'), 'The note names the reference.');
  assert.ok(!start().includes(MARK), 'The note appears once.');
  assert.ok(!hookOutput(f, 'subagent').includes(MARK), 'Only the session start reports.');

  write(file, 'd\n');
  assert.ok(hook(wrote(other)).includes(MARK), 'A change beside another write is from outside.');
  assert.strictEqual(hook(wrote(other)), '', 'It is reported once.');

  write(file, 'e\n');
  const patch = { tool_name: 'apply_patch',
    tool_input: { command: '*** Begin Patch\n*** Update File: .qatlas-brain/PROJECT.md\n*** End Patch' } };
  assert.ok(!hook(patch).includes(MARK), 'A patch text that names the file is the agent\'s own.');

  write(file, 'f\n');
  assert.ok(!hook({ ...wrote(other), agent_id: 'a1' }).includes(MARK), 'A subagent leaves the note to its parent.');
  assert.ok(hook(wrote(other)).includes(MARK), 'The parent still gets it.');

  // Only a reflog entry makes a pull or merge certain.
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  git('checkout', '-q', '-b', 'elsewhere');
  write(file, 'g\n');
  git('commit', '-q', '-am', 'change');
  git('checkout', '-q', '-');
  assert.ok(!start().includes(MARK), 'The known content is back after the switch.');
  git('merge', '-q', 'elsewhere');
  const merged = start();
  assert.ok(merged.includes(MARK) && merged.includes('certain: it arrived in this checkout with "merge elsewhere'), merged);
}

function testMemoryGuard() {
  const f = fixture('memory-guard');
  const script = path.join(pluginRoot, 'hooks', 'qatlas-memory-guard.js');
  const host = path.join(f.home, '.claude', 'projects', '-some-project', 'memory', 'feedback.md');
  const guard = (file, extra = {}) => {
    const result = spawnSync(process.execPath, [script], { cwd: extra.cwd || f.project, encoding: 'utf8',
      env: { ...process.env, HOME: f.home, CLAUDE_CONFIG_DIR: '', CLAUDE_PROJECT_DIR: '', ...extra.env },
      input: JSON.stringify({ hook_event_name: 'PreToolUse', cwd: extra.cwd || f.project, tool_name: 'Write',
        tool_input: extra.input || { file_path: file } }) });
    assert.strictEqual(result.status, 0, result.stderr);
    return result.stdout ? JSON.parse(result.stdout).hookSpecificOutput : null;
  };

  assert.strictEqual(guard(host), null, 'Without .qatlas-brain/ the host memory stays untouched.');
  fs.mkdirSync(path.join(f.project, '.qatlas-brain'));
  const denied = guard(host);
  assert.strictEqual(denied.permissionDecision, 'deny');
  assert.ok(denied.permissionDecisionReason.includes('.qatlas-brain/memory/MEMORY.md'), 'The reason names the repo memory.');
  assert.strictEqual(guard(path.join(f.project, '.qatlas-brain', 'memory', 'memory-a.md')), null, 'The repo memory passes.');
  assert.strictEqual(guard(path.join(f.home, '.claude', 'projects', '-some-project', 'session.jsonl')), null, 'Other host files pass.');
  assert.strictEqual(guard(path.join(f.home, '.claude', 'projects', 'memory', 'x.md')), null, 'A project named memory is no memory folder.');
  assert.strictEqual(guard('', { input: { command: '*** Begin Patch' } }), null, 'A call without a path passes.');

  const nested = path.join(f.project, 'nested');
  fs.mkdirSync(path.join(nested, '.git'), { recursive: true });
  assert.strictEqual(guard(host, { cwd: nested }), null, 'A nested repo alone is no project.');
  assert.strictEqual(guard(host, { cwd: nested, env: { CLAUDE_PROJECT_DIR: f.project } }).permissionDecision, 'deny',
    'A session that moved into a nested repo keeps its project.');

  const moved = path.join(f.root, 'config');
  assert.strictEqual(guard(host, { env: { CLAUDE_CONFIG_DIR: moved } }), null, 'A moved config dir moves the memory.');
  assert.strictEqual(guard(path.join(moved, 'projects', 'p', 'memory', 'MEMORY.md'), { env: { CLAUDE_CONFIG_DIR: moved } }).permissionDecision, 'deny');

  write(path.join(f.project, '.qatlas', 'plugins', 'config.json'), { format: 1, memory: { enable: false } });
  assert.strictEqual(guard(host), null, 'With repo memory disabled nothing is denied.');
}

function testWorktreePath() {
  const f = fixture('worktree');
  initProject(f);
  spawnSync('git', ['-C', f.project, 'commit', '-q', '--allow-empty', '-m', 'x']);
  const script = path.join(pluginRoot, 'scripts', 'qatlas-worktree-path.js');
  const where = (target, branch = 'task/0001-test') => {
    const result = runNode(script, [branch, '--target', target], { cwd: f.root, home: f.home });
    assert.strictEqual(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const first = where(f.project);

  // A linked worktree resolves to the same state folder.
  const linked = path.join(f.root, 'linked');
  assert.strictEqual(spawnSync('git', ['-C', f.project, 'worktree', 'add', '-q', '-b', 'side', linked]).status, 0);
  assert.strictEqual(where(linked), first);
  assert.strictEqual(spawnSync('git', ['-C', f.project, 'worktree', 'remove', linked]).status, 0);

  // The path depends on the project id, not on where the repo lies.
  const moved = path.join(f.root, 'moved');
  fs.renameSync(f.project, moved);
  assert.strictEqual(where(moved), first);

  // A fix/ branch lies under its own intermediate folder, apart from the task/ path.
  const fix = where(moved, 'fix/0001-test');
  assert.ok(fix.includes(`${path.sep}worktrees${path.sep}fix${path.sep}`), fix);
  assert.notStrictEqual(fix, first);

  const plain = path.join(f.root, 'plain');
  fs.mkdirSync(plain);
  assert.strictEqual(runNode(script, ['task/x', '--target', plain], { cwd: f.root, home: f.home }).status, 1);
  assert.strictEqual(fs.existsSync(path.join(plain, '.qatlas')), false, 'No project id outside a repo.');
}

// PROJECT.md and the global memory are loaded at the session start, each as its own block.
function testLoadedFoundation() {
  const f = fixture('foundation');
  initProject(f);
  const brain = path.join(f.project, '.qatlas-brain');
  const index = path.join(f.home, 'qatlas', 'memory', 'MEMORY.md');
  const entry = number => '- [Entry ' + number + '](memory-' + number + '.md) - Do it.\n';
  assert.strictEqual(hookOutput(f, 'global-memory'), '', 'Nothing without a library.');
  write(index, '# Memory\n\n<!-- - [Title](memory-x.md) - example -->\n');
  assert.strictEqual(hookOutput(f, 'global-memory'), '', 'An index without entries stays silent.');
  write(index, '---\nedit: shared\n---\n# Memory\n\n' + entry(1));
  assert.ok(hookOutput(f, 'global-memory').includes('QATLAS-USER-STATE: GLOBAL MEMORY'), 'It loads without a set-up project.');
  assert.strictEqual(hookOutput(f, 'project'), '');

  fs.mkdirSync(brain);
  assert.strictEqual(hookOutput(f, 'project'), '', 'A missing PROJECT.md is no block of its own.');
  write(path.join(brain, 'PROJECT.md'), '---\ndescription: >\n  Head.\n---\n\n# Thing\n\nPurpose.\n');
  for (const codex of [false, true]) {
    const project = hookOutput(f, 'project', codex);
    assert.ok(project.includes('QATLAS-PROJECT-STATE: PROJECT') && project.includes('Purpose.') && !project.includes('Head.'), project);
    assert.ok(hookOutput(f, 'global-memory', codex).includes(entry(1).trim()));
  }

  const entries = count => Array.from({ length: count }, (_, number) => entry(number)).join('');
  write(index, entries(40));
  assert.ok(!hookOutput(f, 'global-memory').includes('QATLAS MEMORY:'), 'An index at its limit stays unreported.');
  write(index, entries(41));
  assert.ok(hookOutput(f, 'global-memory').includes('memory/MEMORY.md has 41 entries'), 'An index over its limit is reported.');
  const doctor = runNode(path.join(pluginRoot, 'scripts', 'qatlas-doctor.js'), ['--target', f.project], { cwd: f.project, home: f.home });
  assert.ok(doctor.stdout.includes('~/qatlas/memory/MEMORY.md has 41 entries'), doctor.stdout);
  write(index, entry(1) + 'x'.repeat(6000));
  assert.ok(hookOutput(f, 'global-memory').includes('has 1 entries and 60'), 'The characters count as well.');

  write(path.join(f.project, '.qatlas', 'plugins', 'config.json'), { format: 1, memory: { enable: false } });
  assert.strictEqual(hookOutput(f, 'global-memory'), '', 'The switch covers both memories.');
}

// A reserved file an agent writes carries the purpose of the reference as its description.
function testReservedDescription() {
  const f = fixture('description');
  initProject(f);
  const { RESERVED, reservedDescription } = require('../plugins/qatlas/scripts/runtime/knowledge-checks.js');
  const script = path.join(pluginRoot, 'hooks', 'qatlas-knowledge-check.js');
  const brain = path.join(f.project, '.qatlas-brain');
  const read = name => fs.readFileSync(path.join(brain, name), 'utf8');
  const hook = input => {
    const result = spawnSync(process.execPath, [script], { cwd: f.project, encoding: 'utf8',
      env: { ...process.env, HOME: f.home, CLAUDE_PROJECT_DIR: '' }, input: JSON.stringify({ cwd: f.project, ...input }) });
    assert.strictEqual(result.status, 0, result.stderr);
    return result.stdout ? JSON.parse(result.stdout).hookSpecificOutput.additionalContext : '';
  };
  const wrote = name => ({ tool_name: 'Write', tool_input: { file_path: path.join(brain, name) } });
  const own = '---\ndescription: >\n  A list of\n  contents: many.\nedit: locked\n---\n\n# Body\n\ndescription: stays\n';
  const flat = text => text.replace(/\s+/g, ' ');

  write(path.join(f.project, 'AGENTS.md'), RESERVED.join(' ') + '\n');
  for (const name of RESERVED) {
    write(path.join(brain, name), own);
    assert.ok(hook(wrote(name)).includes('standard description of .qatlas-brain/' + name), name);
    assert.strictEqual(flat(read(name)), flat('---\ndescription: > ' + reservedDescription(name)
      + '\nedit: locked\n---\n\n# Body\n\ndescription: stays\n'), name);
    assert.ok(read(name).split('\n').every(line => line.length <= 110), 'The text is wrapped.');
    const before = read(name);
    assert.strictEqual(hook(wrote(name)), '', 'A standard description is left alone.');
    assert.strictEqual(read(name), before);
  }
  assert.ok(!hookOutput(f, 'qatlas').includes('QATLAS PROJECT CHANGED'), 'The change of the hook is known.');

  // Only the file the call wrote is touched.
  write(path.join(brain, 'TESTING.md'), own);
  write(path.join(brain, 'project', 'project-area.md'), own);
  hook(wrote('project/project-area.md'));
  hook({ tool_name: 'Write', tool_input: { file_path: path.join(f.project, 'AGENTS.md'), content: '.qatlas-brain/TESTING.md' } });
  assert.strictEqual(read('TESTING.md'), own, 'A change from outside keeps its description.');
  assert.strictEqual(read('project/project-area.md'), own, 'Files of the folders keep their own description.');

  const patch = file => ({ tool_name: 'apply_patch', tool_input: { command: '*** Begin Patch\n*** Update File: ' + file
    + '\n+see .qatlas-brain/TESTING.md\n*** End Patch' } });
  hook(patch('AGENTS.md'));
  assert.strictEqual(read('TESTING.md'), own, 'A patch that only mentions the file does not touch it.');
  write(path.join(brain, 'TESTING.md'), own.replace(/\n/g, '\r\n'));
  hook(patch('.qatlas-brain/TESTING.md'));
  assert.ok(flat(read('TESTING.md')).includes(reservedDescription('TESTING.md')), 'A patch of the file sets it.');
  assert.ok(!/[^\r]\n/.test(read('TESTING.md')), 'Line ends stay.');

  write(path.join(brain, 'TESTING.md'), '# No frontmatter\n');
  hook(wrote('TESTING.md'));
  assert.strictEqual(read('TESTING.md'), '# No frontmatter\n');
}

// The reminder follows a longer message of the user and nothing else.
function testMemoryReminder() {
  const f = fixture('reminder');
  const script = path.join(pluginRoot, 'hooks', 'qatlas-memory-reminder.js');
  const remind = (prompt, extra = {}) => {
    const result = spawnSync(process.execPath, [script], { cwd: f.project, encoding: 'utf8',
      env: { ...process.env, HOME: f.home, CLAUDE_PROJECT_DIR: '' },
      input: typeof prompt === 'object' ? 'broken' : JSON.stringify({ cwd: f.project, prompt, ...extra }) });
    assert.strictEqual(result.status, 0, result.stderr);
    return result.stdout ? JSON.parse(result.stdout).hookSpecificOutput : null;
  };
  const long = 'No, most users do not work like this, think of ten windows at once.';
  assert.strictEqual(remind(long), null, 'Without library and project there is no place to record.');
  fs.mkdirSync(path.join(f.home, 'qatlas'));
  const global = remind(long).additionalContext;
  assert.ok(global.includes('record only what the user states for all projects in `') && global.includes('/qatlas/memory/`'));
  assert.ok(!global.includes('repo memory') && !global.includes('reserved file'), 'Without a project only the library is named.');
  fs.mkdirSync(path.join(f.project, '.qatlas-brain'));
  const note = remind(long);
  assert.strictEqual(note.hookEventName, 'UserPromptSubmit');
  assert.ok(note.additionalContext.includes('reserved file') && note.additionalContext.includes('repo memory')
    && note.additionalContext.includes('ask the user') && note.additionalContext.includes('playbook-keep-current.md'));
  assert.ok(!note.additionalContext.includes('qatlas/memory'), 'In a project the global memory is not named.');
  fs.rmdirSync(path.join(f.home, 'qatlas'));
  assert.strictEqual(remind(long).additionalContext, note.additionalContext, 'The library changes nothing in a project.');
  assert.ok(remind('<pasted_content id="1">\n' + long + '\n</pasted_content id="1">'), 'A pasted answer counts.');
  assert.strictEqual(remind('<pasted_content id="1">\nyes\n</pasted_content id="1">'), null);
  for (const quiet of ['1', 'ja, passt', '/qatlas:qatlas shape backlog with a long scope behind it', '$qatlas shape backlog with a long scope behind it',
    '<task-notification>' + long, '<command-message>' + long, 'Another Claude session sent a message while you were working: ' + long]) {
    assert.strictEqual(remind(quiet), null, quiet);
  }
  assert.strictEqual(remind(long, { agent_id: 'a1' }), null, 'A subagent does not talk to the user.');
  assert.strictEqual(remind({}), null, 'Broken input ends silently.');
  write(path.join(f.project, '.qatlas', 'plugins', 'config.json'), { format: 1, memory: { enable: false } });
  assert.strictEqual(remind(long), null, 'Without memory there is nothing to remind of.');
}

// Changes in the library are committed on their own, locally and only while nothing speaks against it.
function testLibraryCommit() {
  const f = fixture('library-commit');
  const library = path.join(f.home, 'qatlas');
  const script = path.join(pluginRoot, 'hooks', 'qatlas-library-commit.js');
  const env = { GIT_CONFIG_GLOBAL: path.join(f.home, '.gitconfig'), GIT_CONFIG_NOSYSTEM: '1' };
  const hook = () => {
    const result = runNode(script, [], { cwd: f.project, home: f.home, env });
    assert.strictEqual(result.status, 0, result.stderr);
    return result.stdout ? JSON.parse(result.stdout).systemMessage : '';
  };
  const git = (...args) => {
    const result = spawnSync('git', ['-C', library, ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
    assert.strictEqual(result.status, 0, args.join(' ') + '\n' + result.stderr);
    return result.stdout.trim();
  };
  const count = () => Number(git('rev-list', '--count', 'HEAD'));
  const put = (name, text) => write(path.join(library, name), text);
  const config = value => write(path.join(f.home, '.qatlas', 'plugins', 'config.json'), { format: 1, ...value });

  assert.strictEqual(hook(), '', 'Nothing happens without a library.');
  put('a.md', 'one\n');
  assert.strictEqual(hook(), '');
  assert.strictEqual(fs.existsSync(path.join(library, '.git')), false, 'The hook never creates the repo.');
  git('init', '-q');
  assert.ok(hook().includes('no user.name and user.email'));
  assert.strictEqual(hook(), '', 'The same note comes once.');
  git('config', 'user.name', 'Qatlas Test');
  git('config', 'user.email', 'qatlas@example.invalid');
  git('config', 'commit.gpgsign', 'true');

  // The first commit of a new repo, then one file, several files and a deletion.
  assert.strictEqual(hook(), '');
  assert.strictEqual(git('log', '-1', '--format=%s'), 'Library: a.md neu');
  assert.strictEqual(hook(), '');
  assert.strictEqual(count(), 1, 'No change, no commit.');
  put('a.md', 'two\n');
  hook();
  assert.strictEqual(git('log', '-1', '--format=%s'), 'Library: a.md geändert');
  fs.rmSync(path.join(library, 'a.md'));
  put('mit leer/ä [x].md', 'x\n');
  hook();
  assert.strictEqual(git('log', '-1', '--format=%B'), 'Library: 2 Dateien geändert\n\n- a.md entfernt\n- mit leer/ä [x].md neu');
  assert.strictEqual(git('status', '--porcelain'), '', 'The index follows the commit.');

  // What never becomes history, next to a file that does.
  put('zone-import/raw.md', 'raw\n');
  put('big.bin', Buffer.alloc(10 * 1024 * 1024 + 1, 1).toString('latin1'));
  assert.strictEqual(spawnSync('git', ['init', '-q', path.join(library, 'nested')]).status, 0);
  put('nested/x.md', 'x\n');
  put('b.md', 'mail' + '@company.com\n');
  assert.ok(hook().includes('~/qatlas/big.bin is larger than 10 MB'));
  assert.deepStrictEqual(git('ls-files').split('\n').length, 2, 'Only b.md came along, personal data does not stop it.');
  fs.rmSync(path.join(library, 'big.bin'));
  hook();

  // A secret stops the commit, leaves nothing staged and is reported once.
  const before = count();
  // Put together at run time, so that the protection check passes this file.
  const fake = ['abcdefgh', 'ijklmnop', '1234'].join('');
  put('c.md', 'token = "' + fake + '"\n');
  const stopped = hook();
  assert.ok(stopped.includes('the protection check stopped them') && stopped.includes('c.md'), stopped);
  assert.ok(!stopped.includes(fake), 'The message does not repeat the secret.');
  assert.strictEqual(hook(), '');
  assert.strictEqual(count(), before);
  assert.strictEqual(git('diff', '--cached', '--name-only'), '');
  fs.rmSync(path.join(library, 'c.md'));

  // Somebody else is at work.
  put('d.md', 'd\n');
  git('add', 'd.md');
  put('e.md', 'e\n');
  hook();
  assert.strictEqual(count(), before, 'Staged changes belong to whoever staged them.');
  git('reset', '-q');
  const merge = path.join(library, '.git', 'MERGE_HEAD');
  fs.writeFileSync(merge, git('rev-parse', 'HEAD') + '\n');
  hook();
  fs.rmSync(merge);
  git('checkout', '-q', '--detach');
  hook();
  git('checkout', '-q', '-');
  const lock = path.join(f.home, '.qatlas', 'state', 'library-commit.lock');
  fs.writeFileSync(lock, '');
  hook();
  assert.strictEqual(count(), before, 'A merge, a detached HEAD and a parallel session hold it back.');
  const old = new Date(Date.now() - 120000);
  fs.utimesSync(lock, old, old);

  config({ library: { commit: false } });
  hook();
  config({ library: { commit: 'no' } });
  hook();
  assert.strictEqual(count(), before, 'The switch turns it off, an unclear value as well.');
  const state = readConfigWithHome(f.home, f.project);
  assert.ok(state.problems.some(line => line.endsWith('library.commit must be true or false.')));
  assert.strictEqual(state.protectionValid, true);
  config({});
  hook();
  assert.strictEqual(count(), before + 1, 'An old lock does not hold for ever.');
  assert.ok(!fs.readdirSync(path.join(library, '.git')).some(name => name.startsWith('qatlas-index')));
  assert.strictEqual(fs.existsSync(lock), false);

  // A library inside a larger repo is not the plugin's to commit.
  const outer = fixture('library-outer');
  spawnSync('git', ['init', '-q', outer.home]);
  write(path.join(outer.home, 'qatlas', 'a.md'), 'a\n');
  assert.strictEqual(runNode(script, [], { cwd: outer.project, home: outer.home }).stdout, '');
  assert.notStrictEqual(spawnSync('git', ['-C', outer.home, 'rev-parse', '-q', '--verify', 'HEAD']).status, 0);
}

// Every registered hook names an existing script, and without Node only the first SessionStart command speaks.
function testHookRegisters() {
  const notice = 'QATLAS: Node.js is missing, so rules, project state and checks are not loaded. '
    + 'Install Node.js 18.15 or newer.\n';
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'qatlas-no-node-'));
  temporary.push(empty);
  let commands = 0;
  for (const register of ['qatlas/hooks/qatlas-hooks.json', 'qatlas-dev/hooks/qatlas-dev-hooks.json']) {
    const file = path.resolve(__dirname, '..', 'plugins', register);
    const root = path.dirname(path.dirname(file));
    const groups = Object.values(JSON.parse(fs.readFileSync(file, 'utf8')).hooks).flat();
    for (const hook of groups.flatMap(group => group.hooks)) {
      const posix = /\$PLUGIN_ROOT\}\/([^"]+)"/.exec(hook.command);
      const windows = /\$root\\([^"]+)"/.exec(hook.commandWindows);
      assert.ok(posix && windows, register + ': no script found in ' + hook.command);
      assert.ok(fs.existsSync(path.join(root, posix[1])), register + ': missing ' + posix[1]);
      assert.strictEqual(windows[1].split('\\').join('/'), posix[1], register + ': both commands name the same script.');
      commands += 1;
      if (process.platform === 'win32') continue;
      const result = spawnSync('/bin/sh', ['-c', hook.command], { env: { PATH: empty, CLAUDE_PLUGIN_ROOT: root }, encoding: 'utf8' });
      assert.strictEqual(result.status, 0, hook.command);
      const first = register.startsWith('qatlas/') && hook.command.includes('qatlas-context.js" qatlas;');
      assert.strictEqual(result.stdout, first ? notice : '', hook.command);
      if (first) assert.ok(hook.commandWindows.includes("Write-Output '" + notice.trim() + "'"), 'Windows prints the same line.');
    }
  }
  assert.strictEqual(commands, 21);
}

try {
  testHookRegisters();
  testConfig();
  testDoctorRunBlock();
  testConfigMigration();
  testProjectContext();
  testFormerNames();
  testAudit();
  testLocalBacklogLine();
  testBrainMigration();
  testInit();
  testLibraryAndSubagent();
  testStatuslineRefresh();
  testStatuslineCodex();
  testProjectStore();
  testDoctorProjectState();
  testSizeLimitsMatchReference();
  testKnowledgeHook();
  testProjectWatch();
  testMemoryGuard();
  testWorktreePath();
  testLoadedFoundation();
  testReservedDescription();
  testMemoryReminder();
  testLibraryCommit();
  process.stdout.write('✓ Qatlas init, doctor and context: 24 scenarios passed.\n');
} finally {
  for (const directory of temporary) fs.rmSync(directory, { recursive: true, force: true });
}
