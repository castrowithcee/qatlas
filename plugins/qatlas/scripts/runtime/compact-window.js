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

// The model leads run on: the run configuration, else the model they inherit from the session; '' without a
// nameable model.
function leadModel(settings) {
  let model = null;
  try { model = readConfig().run.hosts['claude-code'].lead.model; } catch { /* no run block */ }
  model = String(model || settings.map(s => s.model).find(Boolean) || '').replace(/\[.*\]$/, '');
  return model === 'default' ? '' : model;
}

// /autocompact saves the size per model id in modelSettings, where it wins over the general key of the same file.
// An alias takes its newest saved id. id names the entry the window comes from, null for the general key.
function savedWindow(settings, model) {
  const saved = settings.modelSettings || {};
  const ids = Object.keys(saved).filter(key => key.includes(model) && saved[key]
    && saved[key].autoCompactWindow !== undefined).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const id = ids.includes(model) ? model : ids.pop();
  return id ? { window: saved[id].autoCompactWindow, id } : { window: settings.autoCompactWindow, id: null };
}

// A window that is too low: its size or 'default', and in only the one model id it is raised for, if any. null
// where it is high enough or Claude Code is not in use.
function lowWindow(root) {
  const home = claudeHome();
  if (!fs.existsSync(home)) return null;
  const settings = [path.join(root, '.claude', 'settings.local.json'), path.join(root, '.claude', 'settings.json'),
    path.join(home, 'settings.json')].map(settingsOf);
  const model = leadModel(settings);
  const low = (window, only = null) => ({ size: Number.isInteger(window) ? window : 'default', only });
  const variable = fromEnvironment();
  if (variable) return variable >= MINIMUM ? null : low(variable);
  const { window, id } = settings.map(s => savedWindow(s, model)).find(entry => entry.window !== undefined) || {};
  if (!(window >= MINIMUM)) return low(window);
  if (!id || id === model) return null;
  // An alias moves on to the next model version, which the saved id does not cover.
  const general = settings.map(s => s.autoCompactWindow).find(value => value !== undefined);
  return general >= MINIMUM ? null : low(general, id);
}

function compactWindowNote(root) {
  const low = lowWindow(root);
  if (low === null) return null;
  return 'Claude Code: the auto-compact window is '
    + (low.only ? 'raised only for ' + low.only + '; for any other model version, also a newer one, it is ' : '')
    + (low.size === 'default' ? 'the default, near 400k on 1M models' : low.size)
    + ', below ' + MINIMUM + '. Qatlas leads and large workers then compact in the middle of their work and lose detail, '
    + 'and Qatlas cannot raise the window for them. Recommended: "autoCompactWindow": ' + RECOMMENDED + ' in '
    + path.join(claudeHome(), 'settings.json') + ' for all models. A lower value for a single model in '
    + 'modelSettings wins over it and has to be raised or removed. A larger window can cost more tokens in long sessions.';
}

// The finding once per device, and again only after the value changed. Stays silent where it cannot remember that.
function compactWindowNotice(root) {
  const low = lowWindow(root);
  const file = noticedFile();
  if (low === null) { fs.rmSync(file, { force: true }); return null; }
  const seen = low.only ? low.size + ' ' + low.only : String(low.size);
  try { if (fs.readFileSync(file, 'utf8') === seen) return null; } catch { /* not noticed yet */ }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, seen);
  return compactWindowNote(root);
}

module.exports = { compactWindowNote, compactWindowNotice };
