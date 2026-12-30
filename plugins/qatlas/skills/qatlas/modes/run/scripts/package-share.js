'use strict';

// How many packages of a run may work at the same time: its own value from the user config, cut to its share of
// run.max-packages-total when the active runs of this machine want more together. Every run computes this for
// itself from the config and the signs of life, so it needs no lock and no process. Writes nothing.

const fs = require('fs');
const path = require('path');
const { readConfig } = require('../../../../../scripts/runtime/config-loader.js');
const { projectDir, readState, stateFolders } = require('../../../../../scripts/runtime/project-store.js');

// The folder name of another run's project. Its state folder carries only a cleaned form of it, but also the
// project path, which is kept current.
function folderName(state) {
  try { return path.basename(fs.readFileSync(path.join(state, 'path'), 'utf8').trim()); } catch { return null; }
}

// isActive(stateFolder) tells whether another project has an active run. The own run always counts.
function packageShare(repo, isActive) {
  const { total, perRun } = readConfig().packages;
  const state = readState(repo);
  const own = perRun(state && path.basename(state), path.basename(projectDir(repo) || repo));
  if (total === null) return { maxConcurrentPackages: own };
  const others = stateFolders().map(folder => folder.dir).filter(dir => dir !== state && isActive(dir))
    .map(dir => perRun(path.basename(dir), folderName(dir)));
  const sum = others.reduce((a, b) => a + b, own);
  // Multiplying first keeps the rounding down exact; no run ever gets less than one package.
  const share = sum <= total ? own : Math.max(1, Math.floor(total * own / sum));
  return share < own
    ? { maxConcurrentPackages: share, ownMaxConcurrentPackages: own, otherRuns: others.length }
    : { maxConcurrentPackages: own };
}

module.exports = { packageShare };
