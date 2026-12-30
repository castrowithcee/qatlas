'use strict';

// Reads ~/.qatlas/plugins/config.json (user) and <repo>/.qatlas/plugins/config.json (project). Both are
// optional; every value has a shipped default and a file holds only what deviates.

const fs = require('fs');
const os = require('os');
const path = require('path');

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const WIDGETS = [
  'model', 'thinking', 'dir', 'branch', 'diff', 'out', 'context', 'session',
  'session-reset', 'weekly', 'weekly-reset', 'method', 'cost',
];

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function clone(value) {
  if (Array.isArray(value)) return value.map(clone);
  if (!isObject(value)) return value;
  const out = {};
  for (const key of Object.keys(value)) if (!BLOCKED_KEYS.has(key)) out[key] = clone(value[key]);
  return out;
}

function merge(base, override) {
  const out = clone(base);
  if (!isObject(override)) return out;
  for (const key of Object.keys(override)) {
    if (BLOCKED_KEYS.has(key)) continue;
    out[key] = isObject(out[key]) && isObject(override[key])
      ? merge(out[key], override[key]) : clone(override[key]);
  }
  return out;
}

// The only table of statusline defaults; the renderer has none of its own.
function defaultStatusline() {
  const bar = (yellow, orange, red) => ({
    thresholds: [
      { from: 0, fg: '#24e302' },
      { from: yellow, fg: '#f0c808' },
      { from: orange, fg: '#ff6131' },
      { from: red, fg: 'red' },
    ],
  });
  const widgets = {};
  for (const name of WIDGETS) widgets[name] = { on: name !== 'out' };
  for (const name of ['model', 'thinking']) widgets[name].label = { on: false };
  for (const name of ['model', 'dir', 'branch']) widgets[name].value = { fg: '#f72585' };
  widgets.diff.add = { fg: 'diffgreen' };
  widgets.diff.del = { fg: 'diffred' };
  widgets.context.bar = bar(30, 40, 70);
  widgets.session.bar = bar(70, 80, 90);
  widgets.weekly.bar = bar(70, 80, 90);
  return {
    layout: 'wrap',
    separator: { text: ' • ', fg: '#aee414', bold: true },
    defaults: { label: { fg: '#7dcaf6' }, value: { fg: '' } },
    widgets,
  };
}

const DEFAULT_CONFIG = {
  protection: { secrets: 'block', 'personal-data': 'ask' },
  memory: { enable: true },
};
const DEFAULT_STATUSLINE = defaultStatusline();

const PROTECTION_LEVELS = {
  secrets: ['block', 'allow'],
  'personal-data': ['block', 'ask', 'warn', 'allow'],
};
// statusline, run, backlog and library are user-wide; protection.allow is checked by the protection check itself.
const USER_KEYS = new Set(['format', 'protection', 'memory', 'statusline', 'run', 'backlog', 'library', 'audit']);
const PROJECT_KEYS = new Set(['format', 'protection', 'memory', 'audit']);

function locations(projectRoot = null) {
  return {
    configFile: path.join(os.homedir(), '.qatlas', 'plugins', 'config.json'),
    projectConfigFile: projectRoot
      ? path.join(path.resolve(projectRoot), '.qatlas', 'plugins', 'config.json') : null,
  };
}

function parseConfigText(source) {
  const value = JSON.parse(String(source).replace(/^\uFEFF/, ''));
  if (!isObject(value)) throw new Error('The root must be a JSON object.');
  if (value.format !== 1) throw new Error('The field format must be 1.');
  return value;
}

function readText(source) {
  try { return { exists: true, value: parseConfigText(source) }; }
  catch (error) { return { exists: true, value: null, error }; }
}

// A missing file is the normal case.
function readFile(file) {
  try { return readText(fs.readFileSync(file, 'utf8')); }
  catch (error) {
    return error.code === 'ENOENT' ? { exists: false, value: null } : { exists: true, value: null, error };
  }
}

// full also pushes, read only fetches.
const LIBRARY_SYNC = ['off', 'read', 'full'];
const RUN_PROFILES = ['light', 'standard', 'demanding'];
const RUN_ROLES = ['lead'];
const RUN_HOSTS = ['claude-code', 'codex'];

// Packages of a run that may work at the same time, unless run.max-packages-per-run says otherwise.
const RUN_MAX_PACKAGES = 4;
const isCount = value => Number.isInteger(value) && value >= 1;

// An invalid value counts as missing: doctor names it, and a run never stops over it.
function packageLimits(run) {
  const block = run || {};
  const projects = isObject(block.projects) ? block.projects : {};
  const general = isCount(block['max-packages-per-run']) ? block['max-packages-per-run'] : RUN_MAX_PACKAGES;
  return {
    total: isCount(block['max-packages-total']) ? block['max-packages-total'] : null,
    // The name of the state folder means exactly one project, so its entry goes before the folder name's.
    perRun(stateName, folderName) {
      for (const name of [stateName, folderName]) {
        if (!name || !Object.hasOwn(projects, name) || !isObject(projects[name])) continue;
        if (projects[name].enable === false) return general;
        if (isCount(projects[name]['max-packages-per-run'])) return projects[name]['max-packages-per-run'];
      }
      return general;
    },
  };
}

function runProblems(value) {
  const problems = [];
  const count = (object, key, prefix) => {
    if (key in object && !isCount(object[key])) problems.push(prefix + key + ' must be a whole number from 1.');
  };
  count(value, 'max-packages-per-run', '');
  count(value, 'max-packages-total', '');
  if ('projects' in value && !isObject(value.projects)) problems.push('projects must be an object.');
  for (const [name, entry] of Object.entries(isObject(value.projects) ? value.projects : {})) {
    const at = 'projects.' + name;
    if (!isObject(entry)) { problems.push(at + ' must be an object.'); continue; }
    count(entry, 'max-packages-per-run', at + '.');
    if ('enable' in entry && typeof entry.enable !== 'boolean') problems.push(at + '.enable must be true or false.');
  }
  // Model settings are optional; profiles and hosts only come together.
  if (!('profiles' in value) && !('hosts' in value)) return problems;
  if (!isObject(value.profiles) || !RUN_PROFILES.every(name => typeof value.profiles[name] === 'string')) {
    return [...problems, 'profiles needs the profiles ' + RUN_PROFILES.join(', ') + ' as text.'];
  }
  if (!isObject(value.hosts) || !Object.keys(value.hosts).length) return [...problems, 'hosts is missing or empty.'];
  for (const [host, entry] of Object.entries(value.hosts)) {
    if (!isObject(entry)) { problems.push('hosts.' + host + ' must be an object.'); continue; }
    const slots = RUN_ROLES.map(role => [role, entry[role]]);
    for (const profile of RUN_PROFILES) {
      slots.push(['worker.' + profile, isObject(entry.worker) ? entry.worker[profile] : undefined]);
    }
    for (const [name, slot] of slots) {
      if (!isObject(slot) || !['model', 'effort'].every(key => slot[key] === null || typeof slot[key] === 'string')) {
        problems.push('hosts.' + host + '.' + name + ' needs model and effort, each text or null.');
      } else if (host === 'claude-code' && /claude-|^inherit$/i.test(slot.model)) {
        // The subagent start of Claude Code rejects both, so the role could never start.
        problems.push('hosts.' + host + '.' + name + ' has the model ' + slot.model + ', but a subagent start takes only '
          + 'an alias such as opus, or null to leave the model to the host.');
      }
    }
  }
  return problems;
}

// A misspelt key would silently fall back to a default, so every key the run block does not know is named.
function runUnknown(value) {
  const unknown = [];
  const extra = (object, known, prefix) => {
    if (!isObject(object)) return;
    for (const key of Object.keys(object)) if (!known.includes(key)) unknown.push('unknown key run.' + prefix + key + '.');
  };
  extra(value, ['max-packages-per-run', 'max-packages-total', 'projects', 'profiles', 'hosts'], '');
  for (const [name, entry] of Object.entries(isObject(value.projects) ? value.projects : {})) {
    extra(entry, ['max-packages-per-run', 'enable'], 'projects.' + name + '.');
  }
  extra(value.profiles, RUN_PROFILES, 'profiles.');
  extra(value.hosts, RUN_HOSTS, 'hosts.');
  for (const [host, entry] of Object.entries(isObject(value.hosts) ? value.hosts : {})) {
    if (!isObject(entry)) continue;
    const at = 'hosts.' + host + '.';
    extra(entry, [...RUN_ROLES, 'worker'], at);
    extra(entry.worker, RUN_PROFILES, at + 'worker.');
    for (const role of RUN_ROLES) extra(entry[role], ['model', 'effort'], at + role + '.');
    for (const profile of RUN_PROFILES) extra((entry.worker || {})[profile], ['model', 'effort'], at + 'worker.' + profile + '.');
  }
  return unknown;
}

function knownProtection(value) {
  const out = {};
  if (isObject(value)) for (const key of Object.keys(PROTECTION_LEVELS)) if (key in value) out[key] = value[key];
  return out;
}

function knownMemoryEnable(memory) {
  return isObject(memory) && typeof memory.enable === 'boolean' ? memory.enable : undefined;
}

// invalid values make the protection check impossible; unknown keys are only reported.
function configProblems(value, file, project) {
  const keys = project ? PROJECT_KEYS : USER_KEYS;
  const invalid = [];
  const unknown = Object.keys(value).filter(key => !keys.has(key)).map(key => file + ': unknown key ' + key + '.');
  if (value.memory !== undefined) {
    if (!isObject(value.memory)) invalid.push(file + ': memory must be an object.');
    else {
      for (const key of Object.keys(value.memory)) {
        if (key !== 'enable') unknown.push(file + ': unknown key memory.' + key + '.');
        else if (typeof value.memory.enable !== 'boolean') invalid.push(file + ': memory.enable must be true or false.');
      }
    }
  }
  const protection = value.protection;
  if (protection !== undefined && !isObject(protection)) invalid.push(file + ': protection must be an object.');
  else if (protection !== undefined) {
    for (const key of Object.keys(protection)) {
      const levels = PROTECTION_LEVELS[key];
      if (key === 'allow') continue;
      if (!levels) unknown.push(file + ': unknown key protection.' + key + '.');
      else if (!levels.includes(protection[key])) {
        invalid.push(file + ': protection.' + key + ' must be one of ' + levels.join(', ') + '.');
      }
    }
  }
  return { invalid, unknown };
}

const STATUSLINE_KEYS = new Set(['layout', 'separator', 'defaults', 'widgets']);
const STATUSLINE_PART_KEYS = ['fg', 'bg', 'bold'];
const STATUSLINE_WIDGET_PARTS = ['label', 'value', 'add', 'del', 'sync', 'bar', 'suffix'];

function statuslineProblems(value, file) {
  const invalid = [];
  const unknown = Object.keys(value).filter(key => !STATUSLINE_KEYS.has(key))
    .map(key => file + ': unknown key statusline.' + key + '.');
  if ('layout' in value && !['wrap', 'fixed'].includes(value.layout)) {
    invalid.push(file + ': statusline.layout must be wrap or fixed.');
  }
  for (const key of ['separator', 'defaults', 'widgets']) {
    if (key in value && !isObject(value[key])) invalid.push(file + ': statusline.' + key + ' must be an object.');
  }
  // A misspelt key below the top level would silently fall back to a default.
  const part = (at, entry, extra = []) => {
    if (!isObject(entry)) return invalid.push(file + ': ' + at + ' must be an object.');
    for (const key of Object.keys(entry)) {
      if (![...STATUSLINE_PART_KEYS, ...extra].includes(key)) unknown.push(file + ': unknown key ' + at + '.' + key + '.');
    }
    if ('on' in entry && typeof entry.on !== 'boolean') invalid.push(file + ': ' + at + '.on must be true or false.');
  };
  if (isObject(value.separator)) {
    part('statusline.separator', value.separator, ['text']);
    if ('text' in value.separator && typeof value.separator.text !== 'string') {
      invalid.push(file + ': statusline.separator.text must be a string.');
    }
  }
  if (isObject(value.defaults)) {
    for (const [key, entry] of Object.entries(value.defaults)) {
      if (key !== 'label' && key !== 'value') unknown.push(file + ': unknown key statusline.defaults.' + key + '.');
      else part('statusline.defaults.' + key, entry, key === 'label' ? ['on'] : []);
    }
  }
  if (isObject(value.widgets)) {
    for (const [name, widget] of Object.entries(value.widgets)) {
      const at = 'statusline.widgets.' + name;
      if (!WIDGETS.includes(name)) unknown.push(file + ': unknown widget ' + at + '.');
      else if (!isObject(widget)) invalid.push(file + ': ' + at + ' must be an object.');
      else {
        for (const [key, entry] of Object.entries(widget)) {
          if (key === 'on') { if (typeof entry !== 'boolean') invalid.push(file + ': ' + at + '.on must be true or false.'); }
          else if (!STATUSLINE_WIDGET_PARTS.includes(key)) unknown.push(file + ': unknown key ' + at + '.' + key + '.');
          else part(at + '.' + key, entry, key === 'label' ? ['on'] : key === 'bar' ? ['thresholds'] : []);
        }
      }
    }
  }
  return { invalid, unknown };
}

// Without a widgets map the shipped selection and order apply. A map is menu and order at once: listed
// widgets show unless "on": false, also those off by default; missing ones stay off. Every listed entry
// keeps its widget's other defaults and overrides only what it sets.
function normalizeStatusline(value) {
  const own = isObject(value) ? value : {};
  const map = isObject(own.widgets) ? own.widgets : null;
  const listed = map ? Object.keys(map).filter(name => WIDGETS.includes(name) && isObject(map[name])) : WIDGETS;
  const widgets = {};
  for (const name of listed) {
    widgets[name] = merge(DEFAULT_STATUSLINE.widgets[name], map ? map[name] : null);
    if (map) widgets[name].on = map[name].on !== false;
  }
  for (const name of WIDGETS) if (!(name in widgets)) widgets[name] = { ...clone(DEFAULT_STATUSLINE.widgets[name]), on: false };
  return {
    layout: own.layout === 'fixed' ? 'fixed' : 'wrap',
    separator: merge(DEFAULT_STATUSLINE.separator, isObject(own.separator) && typeof (own.separator.text ?? '') === 'string' ? own.separator : null),
    defaults: merge(DEFAULT_STATUSLINE.defaults, isObject(own.defaults) ? own.defaults : null),
    widgets,
    order: Object.keys(widgets).filter(name => widgets[name].on),
  };
}

// What Qatlas does with ~/qatlas/ on this device. An invalid value switches its function off, as it was meant to
// change something.
function readLibrary(value) {
  const library = { commit: true, sync: 'off', skills: { enable: false, exclude: [] } };
  const problems = [];
  const unknown = [];
  if (value === undefined) return { library, problems, unknown };
  if (!isObject(value)) {
    library.commit = false;
    return { library, problems: ['library must be an object.'], unknown };
  }
  const { commit, sync, skills } = value;
  unknown.push(...Object.keys(value).filter(key => !(key in library)).map(key => 'library.' + key));
  if (typeof commit === 'boolean') library.commit = commit;
  else if (commit !== undefined) { problems.push('library.commit must be true or false.'); library.commit = false; }
  if (LIBRARY_SYNC.includes(sync)) library.sync = sync;
  else if (sync !== undefined) problems.push('library.sync must be one of ' + LIBRARY_SYNC.join(', ') + '.');
  if (skills === undefined) return { library, problems, unknown };
  if (!isObject(skills)) return { library, problems: [...problems, 'library.skills must be an object.'], unknown };
  unknown.push(...Object.keys(skills).filter(key => !(key in library.skills)).map(key => 'library.skills.' + key));
  const { enable = false, exclude = [] } = skills;
  const named = Array.isArray(exclude) && exclude.every(name => typeof name === 'string');
  if (typeof enable !== 'boolean') problems.push('library.skills.enable must be true or false.');
  if (!named) problems.push('library.skills.exclude must be a list of skill names.');
  else library.skills.exclude = exclude;
  library.skills.enable = enable === true && named;
  return { library, problems, unknown };
}

const AUDIT_MODES = ['remind', 'auto', 'off'];

// The recurring audit of a project's knowledge space. A project value overrides the user's; the date belongs to the
// project alone. An invalid value switches the audit off instead of starting something nobody asked for.
function readAudit(userValue, projectValue) {
  const audit = { mode: 'remind', days: 30, next: null };
  const problems = { user: [], project: [] };
  const unknown = { user: [], project: [] };
  for (const [level, value] of [['user', userValue], ['project', projectValue]]) {
    if (value === undefined) continue;
    const bad = text => { problems[level].push(text); audit.mode = 'off'; };
    if (!isObject(value)) { bad('audit must be an object.'); continue; }
    const known = level === 'project' ? ['mode', 'days', 'next'] : ['mode', 'days'];
    unknown[level].push(...Object.keys(value).filter(key => !known.includes(key)).map(key => 'audit.' + key));
    if (AUDIT_MODES.includes(value.mode)) audit.mode = value.mode;
    else if (value.mode !== undefined) bad('audit.mode must be one of ' + AUDIT_MODES.join(', ') + '.');
    if (Number.isInteger(value.days) && value.days >= 1 && value.days <= 3650) audit.days = value.days;
    else if (value.days !== undefined) bad('audit.days must be a whole number from 1 to 3650.');
    if (level === 'project' && value.next !== undefined) {
      if (isDate(value.next)) audit.next = value.next;
      else bad('audit.next must be a date as YYYY-MM-DD.');
    }
  }
  return { audit, problems, unknown };
}

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// projectText replaces the project file on disk: its text, or null for no project file.
function readConfig(projectRoot = null, { projectText } = {}) {
  const paths = locations(projectRoot);
  const user = readFile(paths.configFile);
  const absent = { exists: false, value: null };
  const project = !paths.projectConfigFile || projectText === null ? absent
    : projectText === undefined ? readFile(paths.projectConfigFile) : readText(projectText);
  const problems = [];
  const unknown = [];
  let protectionValid = true;
  const config = clone(DEFAULT_CONFIG);

  for (const [file, state, isProject] of [[paths.configFile, user, false], [paths.projectConfigFile, project, true]]) {
    if (state.error) { problems.push(file + ': ' + state.error.message); protectionValid = false; continue; }
    if (!state.value) continue;
    const issues = configProblems(state.value, file, isProject);
    problems.push(...issues.invalid);
    unknown.push(...issues.unknown);
    if (issues.invalid.length) { protectionValid = false; continue; }
    Object.assign(config.protection, knownProtection(state.value.protection));
    const enable = knownMemoryEnable(state.value.memory);
    if (enable !== undefined) config.memory.enable = enable;
  }

  const value = user.value || {};
  if (value.statusline !== undefined && !isObject(value.statusline)) {
    problems.push(paths.configFile + ': statusline must be an object.');
  } else if (value.statusline !== undefined) {
    const issues = statuslineProblems(value.statusline, paths.configFile);
    problems.push(...issues.invalid);
    unknown.push(...issues.unknown);
  }
  let runBlock = null;
  if (value.run !== undefined) {
    if (!isObject(value.run)) problems.push(paths.configFile + ': run must be an object.');
    else {
      runBlock = value.run;
      problems.push(...runProblems(runBlock).map(problem => paths.configFile + ': run.' + problem));
      unknown.push(...runUnknown(runBlock).map(text => paths.configFile + ': ' + text));
    }
  }

  const { library, problems: libraryProblems, unknown: libraryUnknown } = readLibrary(value.library);
  problems.push(...libraryProblems.map(problem => paths.configFile + ': ' + problem));
  unknown.push(...libraryUnknown.map(key => paths.configFile + ': unknown key ' + key + '.'));

  const { audit, problems: auditProblems, unknown: auditUnknown } = readAudit(value.audit, (project.value || {}).audit);
  // A file nobody can read may hold the word off.
  if (user.error || project.error) audit.mode = 'off';
  for (const [level, file] of [['user', paths.configFile], ['project', paths.projectConfigFile]]) {
    problems.push(...auditProblems[level].map(problem => file + ': ' + problem));
    unknown.push(...auditUnknown[level].map(key => file + ': unknown key ' + key + '.'));
  }

  // The fields a new local backlog starts with; the backlog script checks their content.
  if (value.backlog !== undefined && !isObject(value.backlog)) {
    problems.push(paths.configFile + ': backlog must be an object.');
  }

  return {
    audit,
    library,
    ...paths,
    config,
    protectionValid,
    problems,
    unknown,
    userError: user.error ? user.error.message : null,
    statusline: normalizeStatusline(isObject(value.statusline) ? value.statusline : null),
    hasStatusline: isObject(value.statusline),
    run: runBlock,
    packages: packageLimits(runBlock),
    backlog: isObject(value.backlog) ? value.backlog : null,
  };
}

function readStatusline() {
  const state = readConfig();
  return { configFile: state.configFile, error: state.userError, exists: state.hasStatusline, statusline: state.statusline };
}

module.exports = { isDate, locations, parseConfigText, readConfig, readStatusline };
