#!/usr/bin/env node
'use strict';

// The date of the recurring audit of a project's knowledge space, kept in <repo>/.qatlas/plugins/config.json so that
// every device sees it. The audit itself is done by the agent.
// Usage: node qatlas-audit.js [--target <dir>] [--done | --until <YYYY-MM-DD>]

const fs = require('fs');
const path = require('path');
const { isDate, locations, parseConfigText, readConfig } = require('./runtime/config-loader.js');

const REFERENCE = path.resolve(__dirname, '..', 'skills', 'qatlas-project', 'references', 'playbook-audit.md');

const pad = number => String(number).padStart(2, '0');
// The local day, as the user counts it.
const day = date => date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());

// Writes the date of the next audit, by default one interval from today, and returns it.
function setNext(root, date = null) {
  const file = locations(root).projectConfigFile;
  let source = null;
  try { source = fs.readFileSync(file, 'utf8'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  let value = { format: 1 };
  if (source !== null) {
    try { value = parseConfigText(source); } catch (error) { throw new Error(file + ': ' + error.message); }
  }
  const next = new Date();
  next.setDate(next.getDate() + readConfig(root).audit.days);
  value.audit = { ...value.audit, next: date || day(next) };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
  return value.audit.next;
}

// The line for the session start while an audit is due, or null.
function dueNote(root) {
  const { mode, next } = readConfig(root).audit;
  if (mode === 'off' || (next && next > day(new Date()))) return null;
  return 'QATLAS AUDIT: The audit of .qatlas-brain/ is due (' + (next ? 'since ' + next : 'no date set yet') + '). '
    + 'Do what the user asks first, and leave the audit out during a run. Then '
    + (mode === 'auto'
      ? 'do the audit without asking, as the user switched on audit.mode auto.'
      : 'tell the user once in this session that it is due and ask whether to do it now, postpone it to a date or '
        + 'switch it off for this project or for all. Start nothing before they answer.')
    + ' Procedure: ' + REFERENCE.split(path.sep).join('/');
}

function main() {
  const { projectRoot } = require('./qatlas-init.js');
  const args = process.argv.slice(2);
  const root = projectRoot(process.argv);
  const until = args.includes('--until') ? args[args.indexOf('--until') + 1] : null;
  if (args.includes('--until') && !(isDate(until) && until > day(new Date()))) {
    process.stderr.write('--until needs a future date as YYYY-MM-DD.\n');
    process.exit(2);
  }
  if (!fs.existsSync(path.join(root, '.qatlas-brain'))) {
    process.stdout.write('NO SPACE: this project has no .qatlas-brain/. qatlas-project init sets it up.\n');
    return;
  }
  if (until || args.includes('--done')) process.stdout.write('NEXT AUDIT ' + setNext(root, until) + '\n');
  else {
    const { mode, days, next } = readConfig(root).audit;
    process.stdout.write('mode ' + mode + ', every ' + days + ' days, next ' + (next || 'not set') + '\n');
  }
}

module.exports = { dueNote, setNext };

if (require.main === module) {
  try { main(); } catch (error) { process.stderr.write(error.message + '\n'); process.exitCode = 1; }
}
