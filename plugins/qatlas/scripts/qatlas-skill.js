#!/usr/bin/env node
'use strict';

// Gives every host access to skills that live in one place: ~/qatlas/skills/ for the user, .agents/skills/ for
// a project. An access is a link to the skill folder or, where a host does not follow links, a forward: a
// SKILL.md with the frontmatter of the original that points to it.
//
// Usage: node qatlas-skill.js <command>
//   status                     skills of the library and their access on this device; changes nothing
//   setup                      tests whether the hosts find linked skills, switches the access on and syncs
//   sync [--replace <name>]    adds missing accesses, renews forwards, removes orphaned ones; --replace first
//                              moves a foreign entry of that name to ~/.qatlas/state/replaced-skills/
//   remove                     switches the access off and removes it on this device; the skills stay
//   project [--target <dir>]   the same sync for the skills of a project, always with forwards
//   check <dir>                checks one skill folder against the Agent Skills standard
// Exit: 0 done, 1 wrong call or failure, 2 done with problems to settle.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { readConfig, parseConfigText } = require('./runtime/config-loader.js');

const HOME = os.homedir();
const STATE = path.join(HOME, '.qatlas', 'state');
const METHODS = path.join(STATE, 'skill-access.json');
const REPLACED = path.join(STATE, 'replaced-skills');
const LIBRARY = path.join(HOME, 'qatlas', 'skills');
const WINDOWS = process.platform === 'win32';
const MARK = '<!-- qatlas-skill: forward -->';
const PROBE_MS = 20000;

const portable = value => value.split(path.sep).join('/');
// Line ends do not count: git may check out versioned files with CRLF.
const text = file => { try { return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'); } catch { return null; } };
const lstat = file => { try { return fs.lstatSync(file); } catch { return null; } };
const real = file => { try { return fs.realpathSync(file); } catch { return null; } };
const isDir = file => { try { return fs.statSync(file).isDirectory(); } catch { return false; } };
const list = dir => { try { return fs.readdirSync(dir).sort(); } catch { return []; } };

// agents is the folder Codex, Gemini CLI and others share.
function hosts() {
  const claude = process.env.CLAUDE_CONFIG_DIR || path.join(HOME, '.claude');
  const all = [
    { name: 'claude-code', dir: path.join(claude, 'skills'), present: isDir(claude) },
    { name: 'agents', dir: path.join(HOME, '.agents', 'skills'),
      present: ['.agents', '.codex', '.gemini'].some(name => isDir(path.join(HOME, name))) },
  ];
  return all.filter(host => host.present);
}

// Frontmatter block and its top-level keys; a folded or literal value comes as one line. null without a block.
function frontmatter(source) {
  const head = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source || '');
  if (!head) return null;
  const keys = {};
  let key = null;
  for (const line of head[1].split(/\r?\n/)) {
    const match = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (match) { key = match[1]; keys[key] = match[2].replace(/^[>|][+-]?\s*$/, '').replace(/^(["'])(.*)\1$/, '$2'); }
    else if (key && /^\s+\S/.test(line)) keys[key] = (keys[key] + ' ' + line.trim()).trim();
  }
  return { block: head[1].replace(/\r/g, ''), keys };
}

// What keeps a host from finding or starting a skill as intended. Name and lengths follow the Agent Skills standard.
function problemsOf(dir) {
  const name = path.basename(dir);
  const source = text(path.join(dir, 'SKILL.md'));
  if (source === null) return ['has no SKILL.md.'];
  const front = frontmatter(source);
  if (!front) return ['SKILL.md has no frontmatter.'];
  const { keys } = front;
  const found = [];
  if (keys.name !== name) found.push('name is "' + (keys.name || '') + '", the folder is "' + name + '".');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || name.length > 64) {
    found.push('the name needs lower-case letters, digits and single hyphens, at most 64 characters.');
  }
  if (!keys.description) found.push('description is missing.');
  else if (keys.description.length > 1024) found.push('description has ' + keys.description.length + ' characters, limit 1024.');
  const manual = keys['disable-model-invocation'] === 'true';
  const codexManual = /^\s*allow_implicit_invocation:\s*false\s*$/m.test(text(path.join(dir, 'agents', 'openai.yaml')) || '');
  if (manual !== codexManual) {
    found.push(manual ? 'only Claude Code waits for a call: agents/openai.yaml needs allow_implicit_invocation: false.'
      : 'only Codex waits for a call: SKILL.md needs disable-model-invocation: true.');
  }
  return found;
}

// Folders with a SKILL.md. usable: a host can list it, so it gets an access.
function skillsIn(dir) {
  return list(dir).filter(name => !name.startsWith('.') && fs.existsSync(path.join(dir, name, 'SKILL.md')))
    .map(name => {
      const front = frontmatter(text(path.join(dir, name, 'SKILL.md')));
      return { name, dir: path.join(dir, name), usable: Boolean(front && front.keys.name && front.keys.description) };
    });
}

// The files of a forward: the whole frontmatter, so that name, trigger and manual start stay those of the original.
function forwardFiles(skill, shown) {
  const front = frontmatter(text(path.join(skill.dir, 'SKILL.md')));
  const files = { 'SKILL.md': '---\n' + front.block + '\n---\n\n' + MARK + '\n\n'
    + 'Dieser Eintrag ist nur die Weiterleitung. Lies ' + shown + ' vollständig und arbeite danach.\n'
    + 'Verweise darin gelten ab dem Ordner dieser Datei. Fehlt sie, sage es dem Nutzer und arbeite nicht aus dem\n'
    + 'Gedächtnis weiter.\n' };
  const yaml = text(path.join(skill.dir, 'agents', 'openai.yaml'));
  if (yaml !== null) files['agents/openai.yaml'] = yaml;
  return files;
}

// What lies at the place of an access: null, link, forward or foreign. Only a link to the skill of the same name
// and a forward with the mark belong to Qatlas. A junction counts as a link.
function entryAt(place, source) {
  const stat = lstat(place);
  if (!stat) return null;
  if (stat.isSymbolicLink()) {
    let target;
    try { target = path.resolve(path.dirname(place), fs.readlinkSync(place)); } catch { return 'foreign'; }
    return path.relative(path.join(source, path.basename(place)), target) === '' ? 'link' : 'foreign';
  }
  if (!stat.isDirectory() || !(text(path.join(place, 'SKILL.md')) || '').includes('\n' + MARK + '\n')) return 'foreign';
  // Somebody else's file next to the forward makes the folder theirs.
  const own = list(place).every(name => name === 'SKILL.md' || (name === 'agents'
    && list(path.join(place, name)).every(file => file === 'openai.yaml')));
  return own ? 'forward' : 'foreign';
}

// Removes the access alone, never what a link points to.
function drop(place, kind) {
  if (kind === 'link') fs.unlinkSync(place);
  else if (kind === 'forward') fs.rmSync(place, { recursive: true });
}

function writeForward(place, files) {
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(place, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
}

const sameForward = (place, files) => Object.entries(files).every(([name, content]) => text(path.join(place, name)) === content)
  && fs.existsSync(path.join(place, 'agents')) === ('agents/openai.yaml' in files);

// Brings the folder of one host in line with the source: prefer is the kind of access for new entries, write
// false only reports. A forward stays one until setup, or a link that cannot be made would be tried every time.
function align({ source, dir, label, skills, prefer, shown, write }) {
  const done = [];
  const problems = [];
  // The whole folder of the host is a link to the skills: every entry in it is an original.
  if (real(dir) && real(dir) === real(source)) return { done, problems };
  const wanted = new Set(skills.map(skill => skill.name));
  for (const name of list(dir).filter(entry => !wanted.has(entry))) {
    const place = path.join(dir, name);
    const kind = entryAt(place, source);
    if (kind !== 'link' && kind !== 'forward') continue;
    if (write) drop(place, kind);
    done.push(label + ': ' + name + (write ? ' removed' : ' orphaned'));
  }
  for (const skill of skills) {
    const place = path.join(dir, skill.name);
    const kind = entryAt(place, source);
    if (kind === 'foreign') {
      if (real(place) === real(skill.dir)) continue; // the user's own way to the same skill
      problems.push(label + ': ' + portable(place) + ' exists already and is no access of Qatlas; it stays as it is.');
      continue;
    }
    let method = kind === 'forward' ? 'forward' : prefer;
    const files = forwardFiles(skill, shown(skill));
    if (kind === method && (kind === 'forward' ? sameForward(place, files)
      : path.resolve(dir, fs.readlinkSync(place)) === path.resolve(skill.dir))) continue;
    if (!write) { done.push(label + ': ' + skill.name + (kind ? ' outdated' : ' missing')); continue; }
    fs.mkdirSync(dir, { recursive: true });
    drop(place, kind);
    if (method === 'link') {
      try { fs.symlinkSync(skill.dir, place, WINDOWS ? 'junction' : 'dir'); }
      catch (error) {
        if (error.code === 'EEXIST') continue; // a parallel session was faster
        method = 'forward';
      }
    }
    if (method === 'forward') writeForward(place, files);
    done.push(label + ': ' + skill.name + (method === 'link' ? ' linked' : ' forwarded'));
  }
  return { done, problems };
}

// Untested, a forward is the safe way on Windows, while the hosts document links elsewhere.
function preferred(host) {
  let stored = {};
  try { stored = JSON.parse(fs.readFileSync(METHODS, 'utf8')) || {}; } catch { /* not tested yet */ }
  return ['link', 'forward'].includes(stored[host]) ? stored[host] : WINDOWS ? 'forward' : 'link';
}

const join = results => ({ done: results.flatMap(one => one.done), problems: results.flatMap(one => one.problems) });

function syncLibrary({ write = true, remove = false } = {}) {
  // Without the folder nothing is known about the skills, so nothing counts as orphaned.
  if (!remove && !isDir(LIBRARY)) return { done: [], problems: [] };
  const { exclude } = readConfig().library.skills;
  const all = remove ? [] : skillsIn(LIBRARY);
  const broken = all.filter(skill => !skill.usable)
    .map(skill => '~/qatlas/skills/' + skill.name + ': SKILL.md needs name and description, so it gets no access.');
  const skills = all.filter(skill => skill.usable && !exclude.includes(skill.name));
  return join([{ done: [], problems: broken }, ...hosts().map(host => align({ source: LIBRARY, dir: host.dir, label: host.name,
    skills, prefer: preferred(host.name), shown: skill => '`~/qatlas/skills/' + skill.name + '/SKILL.md`', write }))]);
}

// A versioned link turns into a text file where git checks out without symlinks, so a project takes forwards.
function syncProject(target, { write = true } = {}) {
  const source = path.join(target, '.agents', 'skills');
  if (!isDir(source)) return { done: [], problems: [] };
  const all = skillsIn(source);
  const broken = all.filter(skill => !skill.usable)
    .map(skill => '.agents/skills/' + skill.name + ': SKILL.md needs name and description, so it gets no access.');
  return join([{ done: [], problems: broken }, align({ source, dir: path.join(target, '.claude', 'skills'), label: 'claude-code',
    skills: all.filter(skill => skill.usable && !lstat(skill.dir).isSymbolicLink()), prefer: 'forward',
    shown: skill => '`.agents/skills/' + skill.name + '/SKILL.md` im Root dieses Repos', write })]);
}

// Runs a host with an empty profile until its output answers: true or false, or null when it never does.
function listed(command, args, home, answer, input) {
  return new Promise(resolve => {
    const env = { HOME: home, USERPROFILE: home, APPDATA: home, LOCALAPPDATA: home, NO_COLOR: '1',
      // Claude Code starts without a login this way, and a request could reach nobody.
      ANTHROPIC_API_KEY: 'none', ANTHROPIC_BASE_URL: 'http://127.0.0.1:9' };
    for (const [name, value] of Object.entries(process.env)) {
      if (/^(?:PATH|PATHEXT|SYSTEMROOT|SYSTEMDRIVE|WINDIR|COMSPEC|PROGRAMFILES.*|TEMP|TMP|TMPDIR|LANG)$/i.test(name)) env[name] = value;
    }
    // npm installs the hosts on Windows as .cmd files, which only a shell starts.
    const child = spawn(command, args, { cwd: home, env, shell: WINDOWS, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    let output = '';
    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (WINDOWS && child.pid) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
      else child.kill('SIGKILL');
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), PROBE_MS);
    child.on('error', () => finish(null));
    child.on('close', () => finish(null));
    child.stdin.on('error', () => { /* the host ended first */ });
    child.stdout.on('data', chunk => {
      output += chunk;
      for (const line of output.split('\n').slice(0, -1)) {
        let names = null;
        try { names = answer(JSON.parse(line)); } catch { /* not the answer */ }
        if (Array.isArray(names)) finish(names);
      }
    });
    if (input) child.stdin.write(input(home));
    else child.stdin.end();
  });
}

const PROBES = {
  'claude-code': home => listed('claude', ['-p', 'x', '--output-format', 'stream-json', '--verbose'], home,
    event => event.subtype === 'init' && event.skills),
  agents: home => listed('codex', ['app-server'], home,
    event => event.id === 2 && event.result.data.flatMap(entry => entry.skills.map(skill => skill.name)),
    cwd => [{ id: 1, method: 'initialize', params: { clientInfo: { name: 'qatlas', version: '1' } } },
      { method: 'initialized' }, { id: 2, method: 'skills/list', params: { cwds: [cwd] } }]
      .map(message => JSON.stringify(message) + '\n').join('')),
};

// link, forward or null for no verdict. A copied skill beside the linked one shows that the test itself works.
async function probe(host) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qatlas-skill-'));
  try {
    const folder = path.join(root, 'home', host === 'claude-code' ? '.claude' : '.agents', 'skills');
    const skill = (dir, name) => writeForward(path.join(dir, name),
      { 'SKILL.md': '---\nname: ' + name + '\ndescription: Test of Qatlas.\n---\n\nTest.\n' });
    skill(folder, 'probe-copied');
    skill(path.join(root, 'source'), 'probe-linked');
    try { fs.symlinkSync(path.join(root, 'source', 'probe-linked'), path.join(folder, 'probe-linked'), WINDOWS ? 'junction' : 'dir'); }
    catch { return 'forward'; }
    const names = await PROBES[host](path.join(root, 'home'));
    if (!names || !names.includes('probe-copied')) return null;
    return names.includes('probe-linked') ? 'link' : 'forward';
  } finally {
    // A host that is still ending may hold a file on Windows; the system clears its temp folder.
    try { fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* left behind */ }
  }
}

function enable(on) {
  const { configFile } = readConfig();
  const source = text(configFile);
  const value = source === null ? { format: 1 } : parseConfigText(source);
  if ((value.library?.skills?.enable === true) === on) return;
  value.library = { ...value.library, skills: { ...value.library?.skills, enable: on } };
  fs.mkdirSync(path.dirname(configFile), { recursive: true });
  fs.writeFileSync(configFile, JSON.stringify(value, null, 2) + '\n');
}

async function setup() {
  const present = hosts();
  const verdicts = await Promise.all(present.map(host => probe(host.name)));
  const stored = {};
  const tested = present.map((host, index) => {
    if (verdicts[index]) stored[host.name] = verdicts[index];
    return host.name + ': ' + ({ link: 'finds linked skills', forward: 'does not find linked skills, takes forwards' }[verdicts[index]]
      || 'could not be tested, takes ' + (WINDOWS ? 'forwards' : 'links'));
  });
  enable(true);
  // Forwards of an earlier setup would stay, see align.
  if (isDir(LIBRARY)) syncLibrary({ remove: true });
  fs.mkdirSync(STATE, { recursive: true });
  fs.writeFileSync(METHODS, JSON.stringify(stored, null, 2) + '\n');
  return join([{ done: tested, problems: present.length ? [] : ['No folder of a supported host found.'] }, syncLibrary()]);
}

// Moves what blocks the access out of the way, so that the user can still get it back.
function replace(name) {
  const skill = skillsIn(LIBRARY).find(entry => entry.name === name && entry.usable);
  if (!skill || readConfig().library.skills.exclude.includes(name)) {
    throw new Error('~/qatlas/skills/' + name + ' is no skill that gets an access on this device.');
  }
  const done = [];
  for (const host of hosts()) {
    const place = path.join(host.dir, name);
    if (entryAt(place, LIBRARY) !== 'foreign' || real(place) === real(skill.dir)) continue;
    const to = path.join(REPLACED, new Date().toISOString().replace(/[:.]/g, '-'), host.name, name);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    // Another drive would need a copy; renameSync fails there and nothing has changed.
    if (lstat(place).isSymbolicLink()) {
      // A relative target would not survive the move.
      fs.symlinkSync(path.resolve(host.dir, fs.readlinkSync(place)), to, WINDOWS ? 'junction' : 'dir');
      fs.unlinkSync(place);
    } else fs.renameSync(place, to);
    done.push(host.name + ': ' + name + ' moved to ' + portable(to));
  }
  return { done, problems: [] };
}

function status() {
  const { library } = readConfig();
  const skills = skillsIn(LIBRARY);
  const done = ['access: ' + (library.skills.enable ? 'on' : 'off, qatlas-skill sync switches it on')];
  const present = hosts();
  const problems = [];
  for (const skill of skills) {
    const access = library.skills.exclude.includes(skill.name) ? 'excluded on this device'
      : present.map(host => host.name + ' ' + (entryAt(path.join(host.dir, skill.name), LIBRARY) || 'missing')).join(', ');
    done.push('~/qatlas/skills/' + skill.name + ': ' + access);
    problems.push(...problemsOf(skill.dir).map(problem => '~/qatlas/skills/' + skill.name + ': ' + problem));
  }
  if (library.skills.enable) problems.push(...syncLibrary({ write: false }).problems);
  return { done, problems };
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  const flag = name => { const index = args.indexOf(name); return index < 0 ? null : args[index + 1] || ''; };
  const target = path.resolve(flag('--target') || process.cwd());
  const commands = {
    status,
    setup,
    sync: () => {
      const moved = flag('--replace') === null ? { done: [], problems: [] } : replace(flag('--replace'));
      return join([moved, syncLibrary()]);
    },
    remove: () => { enable(false); return syncLibrary({ remove: true }); },
    project: () => syncProject(target),
    check: () => ({ done: [], problems: problemsOf(path.resolve(args[0] || '.')) }),
  };
  if (!Object.hasOwn(commands, command || '')) {
    process.stderr.write('Usage: node qatlas-skill.js ' + Object.keys(commands).join('|') + '\n');
    return 1;
  }
  const { done, problems } = await commands[command]();
  process.stdout.write([...done, ...problems.map(problem => 'PROBLEM ' + problem)].join('\n') + (done.length + problems.length ? '\n' : 'OK\n'));
  return problems.length ? 2 : 0;
}

module.exports = { syncLibrary, syncProject };

if (require.main === module) {
  main().then(code => { process.exitCode = code; }, error => { process.stderr.write(error.message + '\n'); process.exitCode = 1; });
}
