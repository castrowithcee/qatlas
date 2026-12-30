'use strict';

// Checks of the knowledge space (.qatlas-brain/) shared by the doctor and the file-change hook.
// The numbers below are the only ones in the code; the reference named in SIZE_REFERENCE holds them for the agent.

const fs = require('fs');
const path = require('path');

const RESERVED = ['PROJECT.md', 'ROADMAP.md', 'PLANNING.md', 'DESIGN.md', 'ARCHITECTURE.md', 'CONVENTIONS.md',
  'TESTING.md', 'CONTRIBUTING.md', 'DEPLOYMENT.md'];
// Former names in the root of a knowledge space, which migrate renames.
const RENAMED = { 'OPERATIONS.md': 'DEPLOYMENT.md', operations: 'deployment' };
// The user library holds only what can apply across projects.
const LIBRARY_RESERVED = RESERVED.filter(name => !['PROJECT.md', 'ROADMAP.md', 'ARCHITECTURE.md'].includes(name));
const PROJECT_LIMIT = 800;
const RESERVED_LIMIT = 3000;
const FILE_LIMIT = 3500;
// A memory index is loaded in every session, so it counts entries and characters instead of words.
const INDEX = 'memory/MEMORY.md';
const INDEX_ENTRIES = 40;
const INDEX_CHARACTERS = 6000;
// Derived from this file's place, so it resolves to an absolute path on every host.
const SIZE_REFERENCE = path.resolve(__dirname, '..', '..', 'skills', 'qatlas-core-filing', 'references',
  'size-limits.md');

const countWords = text => text.split(/\s+/).filter(Boolean).length;

// name: path relative to the knowledge space, with forward slashes.
const wordLimit = name => (name === 'PROJECT.md' ? PROJECT_LIMIT : RESERVED.includes(name) ? RESERVED_LIMIT : FILE_LIMIT);

// Markdown files of the knowledge space. Zones and the user's own templates are not Qatlas content.
function markdownFiles(brain, top = true) {
  let entries = [];
  try { entries = fs.readdirSync(brain, { withFileTypes: true }); } catch { return []; }
  const found = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (top && ['zone-import', 'zone-export', 'templates'].includes(entry.name)) continue;
    const full = path.join(brain, entry.name);
    if (entry.isDirectory()) found.push(...markdownFiles(full, false));
    else if (entry.isFile() && entry.name.endsWith('.md')) found.push(full);
  }
  return found;
}

// The message for a file over its limit, or null. Frontmatter counts.
function sizeNote(name, text, shown = '.qatlas-brain/') {
  if (name === INDEX) {
    const entries = (text.replace(/<!--[\s\S]*?-->/g, '').match(/^- \[/gm) || []).length;
    if (entries <= INDEX_ENTRIES && text.length <= INDEX_CHARACTERS) return null;
    return shown + name + ' has ' + entries + ' entries and ' + text.length + ' characters, limit ' + INDEX_ENTRIES
      + ' and ' + INDEX_CHARACTERS + '. Sharpen, merge or remove entries. Procedure: ' + SIZE_REFERENCE;
  }
  const words = countWords(text);
  const limit = wordLimit(name);
  if (words <= limit) return null;
  return shown + name + ' has ' + words + ' words, limit ' + limit + '. '
    + (RESERVED.includes(name)
      ? 'Move details into ' + name.replace('.md', '').toLowerCase() + '/ and keep the file as the entry.'
      : 'Split it by subject into several files of the same folder.')
    + ' Procedure: ' + SIZE_REFERENCE;
}

const STRUCTURE_REFERENCE = path.resolve(path.dirname(SIZE_REFERENCE), 'structure.md');

// The row of a reserved file in the table that defines it, the only source for its head, its seed and its line in
// AGENTS.md; null without a row.
function reservedRow(name) {
  const row = fs.readFileSync(STRUCTURE_REFERENCE, 'utf8').split(/\r?\n/).find(line => line.startsWith('| `' + name + '` |'));
  if (!row) return null;
  const [question, inside, outside, reading, edit] = row.split('|').slice(2).map(cell => cell.trim());
  return { question, inside, outside, reading, edit: edit.replace(/`/g, '') };
}

function reservedDescription(name) {
  const row = reservedRow(name);
  return row && row.question + ' Gehört hinein: ' + row.inside + '. Gehört nicht hinein: ' + row.outside + '.';
}

const entryLine = name => {
  const row = reservedRow(name);
  return '- `.qatlas-brain/' + name + '` ' + row.reading + ': ' + row.question;
};

const SECTIONS = { 'DEPLOYMENT.md': ['Release', 'Hosting'] };

// A reserved file as init delivers it. The comment keeps an agent from taking the empty file for an answer.
function reservedSeed(name) {
  const title = name[0] + name.slice(1, -3).toLowerCase();
  const text = '---\ndescription: >\nedit: ' + reservedRow(name).edit + '\n---\n\n# ' + title + '\n\n'
    + '<!-- Noch ohne Inhalt und deshalb wie eine fehlende Datei zu behandeln. Der erste Eintrag ersetzt diesen Kommentar. -->\n'
    + (SECTIONS[name] || []).map(section => '\n## ' + section + '\n').join('');
  return withDescription(text, reservedDescription(name));
}

// A file with nothing but its head, headings and comments, as init delivers it.
const isUnfilled = text => !text.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---/, '').replace(/<!--[\s\S]*?-->/g, '')
  .split(/\r?\n/).some(line => line.trim() && !/^#{1,6}\s/.test(line));

// text with description as the value of that key in its frontmatter, or null when nothing has to change.
function withDescription(text, description) {
  const head = /^(\uFEFF?---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/.exec(text);
  if (!head || !description) return null;
  const eol = head[1].endsWith('\r\n') ? '\r\n' : '\n';
  const lines = head[2].split(/\r?\n/);
  const isKey = line => /^[A-Za-z][\w-]*:/.test(line);
  const start = lines.findIndex(line => line.startsWith('description:'));
  const next = start < 0 ? -1 : lines.findIndex((line, index) => index > start && isKey(line));
  const end = start < 0 ? 0 : next < 0 ? lines.length : next;
  const old = start < 0 ? '' : lines.slice(start, end).join(' ').replace(/^description:\s*(?:>[+-]?)?/, '');
  if (old.replace(/\s+/g, ' ').trim() === description) return null;
  const wrapped = [''];
  for (const word of description.split(' ')) {
    const line = wrapped[wrapped.length - 1];
    if (line && line.length + word.length > 106) wrapped.push(word);
    else wrapped[wrapped.length - 1] = line ? line + ' ' + word : word;
  }
  lines.splice(Math.max(start, 0), end - Math.max(start, 0), 'description: >', ...wrapped.map(line => '  ' + line));
  return head[1] + lines.join(eol) + head[3] + text.slice(head[0].length);
}

// Existing reserved files that neither AGENTS.md nor CLAUDE.md of the project names.
function unreferencedFiles(target) {
  const brain = path.join(target, '.qatlas-brain');
  const instructions = ['AGENTS.md', 'CLAUDE.md'].map(name => {
    try { return fs.readFileSync(path.join(target, name), 'utf8'); } catch { return ''; }
  }).join('\n');
  return RESERVED.filter(name => fs.existsSync(path.join(brain, name)) && !instructions.includes(name));
}

const unreferencedNote = (name, shown = '.qatlas-brain/', library = false) => shown + name
  + ' has no line with its reading condition in ' + (library ? 'AGENTS.qatlas.md.' : 'AGENTS.md.');

const PROJECT_REFERENCE = path.resolve(__dirname, '..', '..', 'skills', 'qatlas-core-filing', 'references',
  'playbook-reserved-files.md');

// The note for a set-up project without its foundation, or null.
function missingProjectNote(target) {
  let state = 'is missing';
  try {
    if (!isUnfilled(fs.readFileSync(path.join(target, '.qatlas-brain', 'PROJECT.md'), 'utf8'))) return null;
    state = 'has no content yet';
  } catch { /* missing */ }
  return '.qatlas-brain/PROJECT.md ' + state + '. It is the foundation of the knowledge space. When work comes up '
    + 'that it would bind, such as clarifying, planning or shaping, tell the user once in this session that it '
    + state + ' and that you can write it with them. Write it only on their request, following the section '
    + 'PROJECT.md of ' + PROJECT_REFERENCE.split(path.sep).join('/');
}

const folderOf = name => name.replace('.md', '').toLowerCase();
// Folders whose files still carry a type, with the types each one takes.
const TYPED_FOLDERS = { knowledge: ['knowledge', 'fact'], playbooks: ['playbook'] };
const FIXED_NAMES = ['BACKLOG.md', 'MEMORY.md'];
const prefixOf = folder => (folder === 'playbooks' ? 'playbook' : folder);
// Type prefixes of earlier layouts, dropped when a name takes the prefix of its folder.
const OLD_PREFIX = /^(?:meta|policy|fact|memory|knowledge|playbook|plan|decision|operations)-/;

// Everything in a knowledge space that departs from the layout, as { kind, path, target, note }.
// space: the project's .qatlas-brain/ or the user library; shown: its name in messages, with a trailing slash;
// entry: text of the files that name the reserved files with their reading conditions.
// Kinds: rename (target set), frontmatter, sort (content needs a place), split (over its limit), entry.
function spaceFindings(space, shown, entry, library = false) {
  const reserved = library ? LIBRARY_RESERVED : RESERVED;
  const folders = [...reserved.map(folderOf), 'knowledge', 'playbooks', 'templates',
    'memory', ...(library ? ['skills'] : ['backlog', 'zone-import', 'zone-export'])];
  const rootFiles = library ? [...reserved, 'AGENTS.qatlas.md'] : reserved;
  const found = [];
  const add = (kind, name, rest, target = null) => found.push({ kind, path: shown + name,
    target: target && shown + target, note: shown + name + rest });

  let entries = [];
  try { entries = fs.readdirSync(space, { withFileTypes: true }); } catch { return found; }
  for (const item of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (item.name.startsWith('.')) continue;
    if (Object.hasOwn(RENAMED, item.name)) {
      const slash = item.isDirectory() ? '/' : '';
      const target = RENAMED[item.name] + slash;
      add('rename', item.name + slash, ' is now ' + target + '.'
        + (fs.existsSync(path.join(space, target)) ? ' ' + shown + target + ' exists already.' : ''), target);
    } else if (item.isDirectory() && item.name === 'plans' && !library) {
      add('sort', 'plans/', ' is no folder of the knowledge space any more. Work lives in the planning '
        + 'system; what still binds belongs in a reserved file. Clear it up with the user.');
    } else if (item.isDirectory() && !folders.includes(item.name)) {
      add('sort', item.name + '/', ' is none of the fixed folders.');
    } else if (item.isFile() && !rootFiles.includes(item.name)) {
      add('sort', item.name, ' is none of the reserved files.');
    }
  }

  for (const file of markdownFiles(space)) {
    const name = path.relative(space, file).split(path.sep).join('/');
    const parts = name.split('/');
    const base = parts[parts.length - 1];
    const folder = parts.length > 1 ? parts[0] : null;
    // Content outside the layout is one finding above, not one per file.
    if (folder ? !folders.includes(folder) : !rootFiles.includes(name)) continue;
    // The folder backlog/ holds the binding alone.
    if (folder === 'backlog' && name !== 'backlog/BACKLOG.md') continue;
    // The agent file and skills follow their own standards.
    if (name === 'AGENTS.qatlas.md' || (library && folder === 'skills')) continue;
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }

    const size = sizeNote(name, text, shown);
    if (size) found.push({ kind: 'split', path: shown + name, target: null, note: size });

    const head = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    const type = head && (/^type:[ \t]*(\S+)/m.exec(head[1]) || [])[1];
    if (!head) add('frontmatter', name, ' has no frontmatter.');
    else if (TYPED_FOLDERS[folder]) {
      if (!TYPED_FOLDERS[folder].includes(type)) add('frontmatter', name, ' has no known type.');
    } else if (type) {
      add('frontmatter', name, ' carries the type ' + type + ', which its place replaces. Remove the line.');
    }

    const prefix = folder && prefixOf(folder) + '-';
    if (folder && !FIXED_NAMES.includes(base) && !base.startsWith(prefix)) {
      const target = [...parts.slice(0, -1), prefix + base.replace(OLD_PREFIX, '')].join('/');
      add('rename', name, ' lies in ' + folder + '/, so its name starts with ' + prefix + '.'
        + (fs.existsSync(path.join(space, target)) ? ' ' + shown + target + ' exists already.' : ''), target);
    }
  }

  for (const name of reserved) {
    if (fs.existsSync(path.join(space, name)) && !entry.includes(name)) {
      found.push({ kind: 'entry', path: shown + name, target: null, note: unreferencedNote(name, shown, library) });
    }
  }
  return found;
}

const entryText = files => files.map(file => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } })
  .join('\n');

// The findings of a project's knowledge space or, with library, of the user library at target.
function findings(target, library = false) {
  if (library) return spaceFindings(target, '~/qatlas/', entryText([path.join(target, 'AGENTS.qatlas.md')]), true);
  return spaceFindings(path.join(target, '.qatlas-brain'), '.qatlas-brain/',
    entryText(['AGENTS.md', 'CLAUDE.md'].map(name => path.join(target, name))));
}

module.exports = { RESERVED, RENAMED, entryLine, isUnfilled, reservedSeed, SIZE_REFERENCE, INDEX, INDEX_ENTRIES, INDEX_CHARACTERS, countWords, wordLimit, markdownFiles,
  sizeNote, reservedDescription, withDescription, unreferencedFiles, unreferencedNote, missingProjectNote, findings };
