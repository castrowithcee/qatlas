'use strict';

// Finds the project a hook call belongs to.

const fs = require('fs');
const path = require('path');
const { BRAIN } = require('./brain-migration.js');

const hasBrain = dir => { try { return fs.statSync(path.join(dir, BRAIN)).isDirectory(); } catch { return false; } };

// Nearest ancestor with .qatlas-brain/, up to the enclosing git root; null without one.
function rootFrom(start) {
  for (let dir = path.resolve(start), parent = null; dir !== parent; parent = dir, dir = path.dirname(dir)) {
    if (hasBrain(dir)) return dir;
    if (fs.existsSync(path.join(dir, '.git'))) return null;
  }
  return null;
}

// A session that moved into a nested repo without a knowledge space still belongs to its project.
const hookRoot = payload => [payload.cwd, process.env.CLAUDE_PROJECT_DIR, process.cwd()]
  .filter(dir => typeof dir === 'string' && dir).map(rootFrom).find(Boolean) || null;

module.exports = { hookRoot };
