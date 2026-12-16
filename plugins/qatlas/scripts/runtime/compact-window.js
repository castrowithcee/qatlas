'use strict';

// Auto-compact window of Claude Code. It compacts a session with a 1M window near 400k unless the user raises
// the window. A plugin can only lower it for its subagents, so a lead would compact in the middle of its package.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { readConfig } = require('./config-loader.js');

const MINIMUM = 600000;
const RECOMMENDED = 900000;
const claudeHome = () => process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const noticedFile = () => path.join(os.homedir(), '.qatlas', 'state', 'compact-window');
const settingsOf = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch { return {}; } };

function fromEnvironment() {
  const match = /^(\d+(?:\.\d+)?)([km]?)$/i.exec((process.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW || '').trim());
  return match ? Number(match[1]) * ({ k: 1e3, m: 1e6 }[match[2].toLowerCase()] || 1) : 0;
}

// The model leads run on: the run configuration, else the model they inherit from the session. Without a
// nameable model any saved entry stands in: else the notice would go on for a user who followed it with /autocompact.
function leadModel(settings) {
  let model = null;
  try { model = readConfig().run.hosts['claude-code'].lead.model; } catch { /* no run block */ }
  model = String(model || settings.map(s => s.model).find(Boolean) || '').replace(/\[.*\]$/, '');
  return model === 'default' ? '' : model;
}

// /autocompact saves the size per model id in modelSettings, where it wins over the general key of the same file.
// shortcut: an alias takes its newest saved id, so a model newer than that goes unnoticed; match the exact id
// once the host names the model of a subagent.
function savedWindow(settings, model) {
  const saved = settings.modelSettings || {};
  const id = Object.keys(saved).filter(key => key.includes(model) && saved[key]
    && saved[key].autoCompactWindow !== undefined).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).pop();
  return id ? saved[id].autoCompactWindow : settings.autoCompactWindow;
}

// A window that is too low, as its size or 'default'; null where it is high enough or Claude Code is not in use.
function lowWindow(root) {
  const home = claudeHome();
  if (!fs.existsSync(home)) return null;
  const settings = [path.join(root, '.claude', 'settings.local.json'), path.join(root, '.claude', 'settings.json'),
    path.join(home, 'settings.json')].map(settingsOf);
  const model = leadModel(settings);
  const window = fromEnvironment() || settings.map(s => savedWindow(s, model)).find(value => value !== undefined);
  if (window >= MINIMUM) return null;
  return Number.isInteger(window) ? window : 'default';
}

function compactWindowNote(root) {
  const window = lowWindow(root);
  if (window === null) return null;
  return 'Claude Code: the auto-compact window is ' + (window === 'default' ? 'the default, near 400k on 1M models' : window)
    + ', below ' + MINIMUM + '. Qatlas leads and large workers then compact in the middle of their work and lose detail, '
    + 'and Qatlas cannot raise the window for them. Recommended: "autoCompactWindow": ' + RECOMMENDED + ' in '
    + path.join(claudeHome(), 'settings.json') + ' for all models, or /autocompact ' + RECOMMENDED / 1000
    + 'k for the current one. A larger window can cost more tokens in long sessions.';
}

// The finding once per device, and again only after the value changed. Stays silent where it cannot remember that.
function compactWindowNotice(root) {
  const window = lowWindow(root);
  const file = noticedFile();
  if (window === null) { fs.rmSync(file, { force: true }); return null; }
  try { if (fs.readFileSync(file, 'utf8') === String(window)) return null; } catch { /* not noticed yet */ }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, String(window));
  return compactWindowNote(root);
}

module.exports = { compactWindowNote, compactWindowNotice };
