#!/usr/bin/env node
'use strict';

// The access of the hosts to skills of the library and of a project.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const plugin = path.resolve(__dirname, '..', 'plugins', 'qatlas');
const script = path.join(plugin, 'scripts', 'qatlas-skill.js');
const temporary = [];
delete process.env.CLAUDE_CONFIG_DIR;

const write = (file, content, options) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content), options);
};
const skillText = (name, extra = '') => '---\nname: ' + name + '\ndescription: >\n  Does ' + name + '.\n  Use it.\n' + extra + '---\n\nBody of ' + name + '.\n';

// Stub hosts list the skills of their folder the way the real ones do. blind: they do not follow links.
function stubs(bin, { blind = false, dead = false } = {}) {
  const names = folder => 'const fs=require("fs"),p=require("path");const d=p.join(process.env.HOME,"' + folder + '","skills");'
    + 'const n=fs.readdirSync(d,{withFileTypes:true}).filter(e=>' + (blind ? 'e.isDirectory()' : 'true') + ').map(e=>e.name);';
  const head = '#!' + process.execPath + '\n';
  write(path.join(bin, 'claude'), head + (dead ? 'process.exit(1)' : names('.claude')
    + 'if(process.env.ANTHROPIC_BASE_URL!=="http://127.0.0.1:9")process.exit(1);'
    + 'console.log("noise");console.log(JSON.stringify({type:"system",subtype:"init",skills:n}));setTimeout(()=>{},60000)'), { mode: 0o755 });
  write(path.join(bin, 'codex'), head + (dead ? 'process.exit(1)' : names('.agents')
    + 'process.stdin.once("data",()=>{console.log(JSON.stringify({id:1,result:{}}));'
    + 'console.log(JSON.stringify({id:2,result:{data:[{skills:n.map(name=>({name}))}]}}))});setTimeout(()=>{},60000)'), { mode: 0o755 });
}

function fixture(name) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qatlas-skill-' + name + '-'));
  temporary.push(root);
  const f = { root, home: path.join(root, 'home'), bin: path.join(root, 'bin'), project: path.join(root, 'project') };
  for (const dir of [f.home, f.bin, f.project, path.join(f.home, '.claude'), path.join(f.home, '.codex')]) fs.mkdirSync(dir);
  f.library = path.join(f.home, 'qatlas', 'skills');
  f.claude = path.join(f.home, '.claude', 'skills');
  f.agents = path.join(f.home, '.agents', 'skills');
  f.configFile = path.join(f.home, '.qatlas', 'plugins', 'config.json');
  f.run = (file, args, input) => spawnSync(process.execPath, [file, ...args], { cwd: f.project, encoding: 'utf8', input,
    env: { ...process.env, HOME: f.home, USERPROFILE: f.home, PATH: f.bin + path.delimiter + process.env.PATH } });
  f.skill = (args, status = 0) => {
    const result = f.run(script, args);
    assert.strictEqual(result.status, status, args.join(' ') + '\n' + result.stdout + result.stderr);
    return result.stdout;
  };
  stubs(f.bin);
  return f;
}

const isLink = place => fs.lstatSync(place).isSymbolicLink();
const exists = place => Boolean(fs.lstatSync(place, { throwIfNoEntry: false }));

function testLinks() {
  const f = fixture('links');
  assert.strictEqual(f.skill(['sync']), 'OK\n', 'Nothing happens without a library.');
  write(path.join(f.library, 'my-a', 'SKILL.md'), skillText('my-a'));
  write(path.join(f.library, 'my-b', 'SKILL.md'), skillText('my-b'));
  write(path.join(f.library, 'README.md'), '# Skills\n');
  write(path.join(f.library, 'my-raw', 'SKILL.md'), 'No frontmatter.\n');
  write(path.join(f.claude, 'other', 'SKILL.md'), skillText('other'));
  write(f.configFile, { format: 1, memory: { enable: true }, library: { commit: false } });

  const out = f.skill(['setup'], 2);
  assert.ok(out.includes('claude-code: finds linked skills') && out.includes('agents: finds linked skills'), out);
  assert.ok(out.includes('my-raw: SKILL.md needs name and description'), out);
  fs.rmSync(path.join(f.library, 'my-raw'), { recursive: true });
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(f.configFile, 'utf8')),
    { format: 1, memory: { enable: true }, library: { commit: false, skills: { enable: true } } }, 'Other settings stay.');
  for (const dir of [f.claude, f.agents]) {
    assert.ok(isLink(path.join(dir, 'my-a')));
    assert.strictEqual(fs.readFileSync(path.join(dir, 'my-b', 'SKILL.md'), 'utf8'), skillText('my-b'));
  }
  assert.strictEqual(f.skill(['sync']), 'OK\n', 'A second sync has nothing to do.');
  assert.ok(f.skill(['status']).includes('my-a: claude-code link, agents link'));

  // Excluded and removed skills lose their access, the original and foreign skills stay.
  write(f.configFile, { format: 1, library: { skills: { enable: true, exclude: ['my-b'] } } });
  fs.renameSync(path.join(f.library, 'my-a'), path.join(f.library, 'my-c'));
  f.skill(['sync']);
  assert.deepStrictEqual(fs.readdirSync(f.claude), ['my-c', 'other']);
  assert.deepStrictEqual(fs.readdirSync(f.agents), ['my-c']);
  assert.ok(exists(path.join(f.library, 'my-b', 'SKILL.md')), 'The skill itself stays.');

  // A missing library is no reason to remove anything.
  fs.renameSync(path.join(f.home, 'qatlas'), path.join(f.home, 'away'));
  assert.strictEqual(f.skill(['sync']), 'OK\n');
  assert.ok(exists(path.join(f.claude, 'my-c')));
  fs.renameSync(path.join(f.home, 'away'), path.join(f.home, 'qatlas'));

  f.skill(['remove']);
  assert.deepStrictEqual(fs.readdirSync(f.claude), ['other']);
  assert.strictEqual(JSON.parse(fs.readFileSync(f.configFile, 'utf8')).library.skills.enable, false);
  assert.ok(exists(path.join(f.library, 'my-c', 'SKILL.md')));
}

function testForeign() {
  const f = fixture('foreign');
  write(path.join(f.library, 'my-a', 'SKILL.md'), skillText('my-a'));
  write(path.join(f.library, 'my-b', 'SKILL.md'), skillText('my-b'));
  write(path.join(f.claude, 'my-a', 'SKILL.md'), 'mine\n');
  const elsewhere = path.join(f.root, 'elsewhere');
  write(path.join(elsewhere, 'SKILL.md'), 'theirs\n');
  fs.mkdirSync(f.agents, { recursive: true });
  fs.symlinkSync('../../../elsewhere', path.join(f.agents, 'my-b'));
  const out = f.skill(['sync'], 2);
  assert.strictEqual((out.match(/PROBLEM/g) || []).length, 2, out);
  assert.strictEqual(fs.readFileSync(path.join(f.claude, 'my-a', 'SKILL.md'), 'utf8'), 'mine\n');
  assert.strictEqual(fs.readlinkSync(path.join(f.agents, 'my-b')), '../../../elsewhere');

  f.skill(['sync', '--replace', 'my-a'], 2);
  assert.ok(isLink(path.join(f.claude, 'my-a')));
  const replaced = path.join(f.home, '.qatlas', 'state', 'replaced-skills');
  assert.strictEqual(fs.readFileSync(path.join(replaced, fs.readdirSync(replaced)[0], 'claude-code', 'my-a', 'SKILL.md'), 'utf8'), 'mine\n');
  f.skill(['sync', '--replace', 'my-b']);
  assert.strictEqual(fs.readFileSync(path.join(elsewhere, 'SKILL.md'), 'utf8'), 'theirs\n', 'The target of a link stays.');
  assert.ok(fs.readdirSync(replaced).some(time => { try { return fs.readFileSync(path.join(replaced, time, 'agents', 'my-b', 'SKILL.md'), 'utf8') === 'theirs\n'; } catch { return false; } }), 'A moved link still leads there.');
  assert.strictEqual(f.skill(['sync', '--replace', '../x'], 1), '');
}

// What the user linked by hand stays, and an original never moves.
function testOwnLinks() {
  const f = fixture('own');
  write(path.join(f.library, 'my-a', 'SKILL.md'), skillText('my-a'));
  write(path.join(f.library, 'my-b', 'SKILL.md'), skillText('my-b'));
  write(path.join(f.library, 'pack', 'x', 'SKILL.md'), skillText('x'));
  fs.symlinkSync(f.library, f.claude);
  fs.mkdirSync(f.agents, { recursive: true });
  fs.symlinkSync(path.join(f.library, 'my-a'), path.join(f.agents, 'review'));
  fs.symlinkSync(path.join(f.library, 'pack', 'x'), path.join(f.agents, 'x'));
  f.skill(['sync']);
  f.skill(['sync', '--replace', 'my-a']);
  assert.deepStrictEqual(fs.readdirSync(f.library), ['my-a', 'my-b', 'pack']);
  assert.deepStrictEqual(fs.readdirSync(f.agents), ['my-a', 'my-b', 'review', 'x']);
  f.skill(['remove']);
  assert.deepStrictEqual(fs.readdirSync(f.library), ['my-a', 'my-b', 'pack']);
  assert.deepStrictEqual(fs.readdirSync(f.agents), ['review', 'x']);

  write(path.join(f.agents, 'my-b', 'SKILL.md'), 'mine\n');
  write(f.configFile, { format: 1, library: { skills: { exclude: ['my-b'] } } });
  f.skill(['sync', '--replace', 'my-b'], 1);
  assert.strictEqual(fs.readFileSync(path.join(f.agents, 'my-b', 'SKILL.md'), 'utf8'), 'mine\n', 'An excluded skill replaces nothing.');
}

function testForwards() {
  const f = fixture('forwards');
  stubs(f.bin, { blind: true });
  const yaml = 'policy:\n  allow_implicit_invocation: false\n';
  write(path.join(f.library, 'my-modes', 'SKILL.md'), skillText('my-modes', 'disable-model-invocation: true\n'));
  write(path.join(f.library, 'my-modes', 'agents', 'openai.yaml'), yaml);
  const out = f.skill(['setup']);
  assert.ok(out.includes('claude-code: does not find linked skills, takes forwards'), out);
  for (const dir of [f.claude, f.agents]) {
    const place = path.join(dir, 'my-modes');
    assert.ok(!isLink(place));
    const text = fs.readFileSync(path.join(place, 'SKILL.md'), 'utf8');
    assert.ok(text.startsWith(skillText('my-modes', 'disable-model-invocation: true\n').split('\n\n')[0]), 'The frontmatter is the same.');
    assert.ok(text.includes('`~/qatlas/skills/my-modes/SKILL.md`') && !text.includes('Body of'), text);
    assert.strictEqual(fs.readFileSync(path.join(place, 'agents', 'openai.yaml'), 'utf8'), yaml, 'It starts by hand there as well.');
  }
  assert.strictEqual(f.skill(['sync']), 'OK\n');
  write(path.join(f.library, 'my-modes', 'SKILL.md'), skillText('my-modes', 'argument-hint: "[a|b]"\ndisable-model-invocation: true\n'));
  assert.ok(f.skill(['sync']).includes('my-modes forwarded'), 'A changed frontmatter renews the forward.');
  assert.ok(fs.readFileSync(path.join(f.claude, 'my-modes', 'SKILL.md'), 'utf8').includes('argument-hint'));

  // Somebody's own file makes the folder theirs.
  write(path.join(f.agents, 'my-modes', 'notes.md'), 'own\n');
  f.skill(['sync'], 2);
  fs.rmSync(path.join(f.agents, 'my-modes', 'notes.md'));
  // Once the hosts follow links, setup replaces the forwards.
  stubs(f.bin);
  f.skill(['setup']);
  assert.ok(isLink(path.join(f.claude, 'my-modes')) && isLink(path.join(f.agents, 'my-modes')));

  // Without a verdict the documented way applies.
  stubs(f.bin, { dead: true });
  assert.ok(f.skill(['setup']).includes('claude-code: could not be tested'));
}

// A link that cannot be made becomes a forward and stays one.
function testNoLinks() {
  const f = fixture('nolinks');
  write(path.join(f.library, 'my-a', 'SKILL.md'), skillText('my-a'));
  const block = path.join(f.root, 'block.js');
  write(block, 'const fs=require("fs");fs.symlinkSync=()=>{const e=new Error("no");e.code="EPERM";throw e};');
  const run = () => spawnSync(process.execPath, ['-r', block, script, 'sync'], { encoding: 'utf8', env: { ...process.env, HOME: f.home } });
  assert.ok(run().stdout.includes('claude-code: my-a forwarded'));
  assert.strictEqual(run().stdout, 'OK\n');
  assert.strictEqual(f.skill(['sync']), 'OK\n');
}

function testProject() {
  const f = fixture('project');
  const source = path.join(f.project, '.agents', 'skills');
  const claude = path.join(f.project, '.claude', 'skills');
  assert.strictEqual(f.skill(['project']), 'OK\n');
  write(path.join(source, 'repo-a', 'SKILL.md'), skillText('repo-a'));
  write(path.join(source, 'Eigen', 'SKILL.md'), skillText('Eigen'));
  write(path.join(claude, 'local', 'SKILL.md'), skillText('local'));
  // The other way round, a skill kept for Claude Code and linked for the others, stays as it is.
  fs.symlinkSync('../../.claude/skills/local', path.join(source, 'local'));
  f.skill(['project']);
  assert.ok(fs.readFileSync(path.join(claude, 'repo-a', 'SKILL.md'), 'utf8').includes('`.agents/skills/repo-a/SKILL.md` im Root'));
  assert.ok(exists(path.join(claude, 'Eigen')), 'A name of its own is no obstacle.');
  assert.strictEqual(fs.readFileSync(path.join(claude, 'local', 'SKILL.md'), 'utf8'), skillText('local'));
  assert.strictEqual(f.skill(['project']), 'OK\n');

  // Git for Windows checks out with CRLF.
  const forward = path.join(claude, 'repo-a', 'SKILL.md');
  fs.writeFileSync(forward, fs.readFileSync(forward, 'utf8').replace(/\n/g, '\r\n'));
  assert.strictEqual(f.skill(['project']), 'OK\n');

  // A versioned link becomes a forward, a removed skill loses its own.
  fs.rmSync(path.join(claude, 'repo-a'), { recursive: true });
  fs.symlinkSync('../../.agents/skills/repo-a', path.join(claude, 'repo-a'));
  fs.rmSync(path.join(source, 'Eigen'), { recursive: true });
  f.skill(['project']);
  assert.ok(!isLink(path.join(claude, 'repo-a')) && !exists(path.join(claude, 'Eigen')));
  assert.ok(exists(path.join(source, 'repo-a', 'SKILL.md')));

  write(path.join(source, 'repo-a', 'SKILL.md'), skillText('repo-a', 'license: MIT\n'));
  const doctor = f.run(path.join(plugin, 'scripts', 'qatlas-doctor.js'), ['--target', f.project]).stdout;
  assert.ok(doctor.includes('skill access of the project: claude-code: repo-a outdated'), doctor);
}

function testCheck() {
  const f = fixture('check');
  const dir = path.join(f.root, 'my-x');
  const check = (text, yaml) => {
    fs.rmSync(dir, { recursive: true, force: true });
    write(path.join(dir, 'SKILL.md'), text);
    if (yaml) write(path.join(dir, 'agents', 'openai.yaml'), yaml);
    return f.run(script, ['check', dir]);
  };
  assert.strictEqual(check(skillText('my-x')).stdout, 'OK\n');
  assert.ok(check(skillText('my-y')).stdout.includes('name is "my-y"'));
  assert.ok(check('---\nname: my-x\n---\n').stdout.includes('description is missing'));
  assert.ok(check('---\nname: my-x\ndescription: ' + 'x'.repeat(1025) + '\n---\n').stdout.includes('1025 characters'));
  assert.ok(check(skillText('my-x', 'disable-model-invocation: true\n')).stdout.includes('agents/openai.yaml needs'));
  assert.ok(check(skillText('my-x'), 'policy:\n  allow_implicit_invocation: false\n').stdout.includes('SKILL.md needs'));
  assert.strictEqual(check('no\n').status, 2);
  assert.strictEqual(f.run(script, ['nothing']).status, 1);
}

// No note without a reason: no skills, all of them reached or left out, or switched off by the user.
function testNoNote() {
  const hook = path.join(plugin, 'hooks', 'qatlas-library-sync.js');
  const silent = (f, message) => {
    f.run(hook, ['start']);
    assert.strictEqual(f.run(hook, ['notes'], '{}').stdout, '', message);
  };
  const f = fixture('nonote');
  silent(f, 'No library.');
  assert.ok(!exists(path.join(f.home, '.qatlas')), 'Without a library nothing is written.');
  write(path.join(f.library, 'README.md'), '# Skills\n');
  silent(f, 'No skills.');
  write(path.join(f.library, 'my-a', 'SKILL.md'), skillText('my-a'));
  write(f.configFile, { format: 1, library: { skills: { exclude: ['my-a'] } } });
  silent(f, 'Excluded.');
  fs.rmSync(f.configFile);
  for (const dir of [f.claude, f.agents]) {
    fs.mkdirSync(path.dirname(dir), { recursive: true });
    fs.symlinkSync(f.library, dir);
  }
  silent(f, 'Linked by hand.');

  const off = fixture('switched-off');
  write(path.join(off.library, 'my-a', 'SKILL.md'), skillText('my-a'));
  off.skill(['setup']);
  silent(off, 'Switched on.');
  off.skill(['remove']);
  silent(off, 'Switched off by the user.');
}

// The rule block names what does not match in a project, and changes nothing itself.
function testProjectStart() {
  const f = fixture('project-start');
  const context = codex => {
    const env = { ...process.env, HOME: f.home, USERPROFILE: f.home, CLAUDE_PLUGIN_ROOT: codex ? '' : plugin };
    delete env.CLAUDE_PROJECT_DIR;
    delete env.PLUGIN_ROOT;
    if (codex) env.PLUGIN_ROOT = plugin;
    const result = spawnSync(process.execPath, [path.join(plugin, 'hooks', 'qatlas-context.js'), 'qatlas'],
      { cwd: f.project, encoding: 'utf8', input: '{}', env });
    assert.ok(result.stdout.includes('QATLAS SCAFFOLD') && !result.stdout.includes('TRUNCATED'), result.stdout + result.stderr);
    return result.stdout;
  };
  const claude = path.join(f.project, '.claude');
  const skill = path.join(f.project, '.agents', 'skills', 'repo-a', 'SKILL.md');
  write(skill, skillText('repo-a'));
  assert.ok(!context().includes('QATLAS SKILLS'), 'Only a project set up with Qatlas is checked.');
  fs.mkdirSync(path.join(f.project, '.qatlas-brain'));
  assert.ok(context().includes('repo-a missing'));
  assert.ok(!exists(claude), 'The hook writes nothing.');
  assert.ok(!context(true).includes('QATLAS SKILLS'), 'Codex reads the originals.');
  f.skill(['project', '--target', f.project]);
  assert.ok(!context().includes('QATLAS SKILLS'));
  write(skill, skillText('repo-a', 'license: MIT\n'));
  assert.ok(context().includes('repo-a outdated'));
  fs.rmSync(path.dirname(skill), { recursive: true });
  assert.ok(context().includes('repo-a orphaned'));
}

// The session start keeps the access up to date, only where the user switched it on.
function testSessionStart() {
  const f = fixture('start');
  const hook = path.join(plugin, 'hooks', 'qatlas-library-sync.js');
  const start = () => assert.strictEqual(f.run(hook, ['start']).stdout, '');
  write(path.join(f.library, 'my-a', 'SKILL.md'), skillText('my-a'));
  const notes = () => f.run(hook, ['notes'], '{}').stdout;
  start();
  assert.ok(!exists(f.claude) && !exists(f.agents) && !exists(f.configFile), 'Nothing is set up by default.');
  assert.ok(notes().includes('access is not switched on'));
  write(path.join(f.library, 'my-new', 'SKILL.md'), skillText('my-new'));
  start();
  assert.strictEqual(notes(), '', 'The user is asked once per device.');
  fs.rmSync(path.join(f.library, 'my-new'), { recursive: true });
  write(f.configFile, { format: 1, library: { skills: { enable: true } } });
  start();
  assert.ok(isLink(path.join(f.claude, 'my-a')));
  write(path.join(f.library, 'my-b', 'SKILL.md'), skillText('my-b'));
  write(path.join(f.claude, 'my-b', 'SKILL.md'), 'mine\n');
  start();
  start();
  assert.ok(notes().includes('my-b exists already'));
  assert.strictEqual(notes(), '', 'A finding comes once.');
  write(f.configFile, { format: 1, library: { skills: { enable: true, exclude: 'my-a' } } });
  const doctor = f.run(path.join(plugin, 'scripts', 'qatlas-doctor.js'), ['--target', f.project]).stdout;
  assert.ok(doctor.includes('library.skills.exclude must be a list'), doctor);
}

const tests = [testLinks, testForeign, testOwnLinks, testForwards, testNoLinks, testProject, testCheck, testSessionStart, testNoNote, testProjectStart];
try {
  for (const test of tests) test();
  process.stdout.write('✓ Qatlas skill access: ' + tests.length + ' scenarios passed.\n');
} finally {
  for (const directory of temporary) fs.rmSync(directory, { recursive: true, force: true });
}
