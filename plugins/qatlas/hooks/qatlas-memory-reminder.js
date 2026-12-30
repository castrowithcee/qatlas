#!/usr/bin/env node
'use strict';

// UserPromptSubmit: after a longer message of the user, reminds the agent to apply a correction and to record
// what outlasts the task. Short answers, command calls and reports of subagents stay without a reminder.
// The rule itself lives in the reference the reminder names.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { hookRoot } = require('../scripts/runtime/project-root.js');

const MIN_LENGTH = 40;
// Claude Code also submits messages that no user typed, and command calls as tags.
const NOT_TYPED = /^(?:<(?:task-notification|agent-message|system-reminder|command-|local-command)|Another Claude session)/;
const CALL = /^[/$][a-z]/i;
const REFERENCE = path.resolve(__dirname, '..', 'skills', 'qatlas-core-filing', 'references',
  'playbook-keep-current.md');

const portable = value => value.split(path.sep).join('/');

function main() {
  const payload = JSON.parse(fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, ''));
  if (!payload || typeof payload.prompt !== 'string' || payload.agent_id) return;
  const prompt = payload.prompt.replace(/<\/?pasted_content[^>]*>/g, '').trim();
  if (prompt.length < MIN_LENGTH || NOT_TYPED.test(prompt) || CALL.test(prompt)) return;

  const root = hookRoot(payload);
  const library = path.join(os.homedir(), 'qatlas');
  const hasLibrary = fs.existsSync(library);
  if (!root && !hasLibrary) return;
  // A broken config means on, as at the session start.
  try {
    const { config } = require('../scripts/runtime/config-loader.js').readConfig(root || process.cwd());
    if (!config.memory.enable) return;
  } catch { /* on */ }

  const record = root
    ? 'record what outlasts the task: a rule or fact of the project in its reserved file, a hint for later '
      + 'sessions in the repo memory. If it may hold in every project, ask the user at the end of the task.'
    : 'record only what the user states for all projects in `' + portable(path.join(library, 'memory')) + '/`.';
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: 'QATLAS REMINDER: If this message corrects you or shows how the user weighs things, apply '
        + 'it to your next recommendation and ' + record + ' Sharpen an existing entry before you add one. '
        + 'Procedure: ' + portable(REFERENCE) + '. Otherwise ignore this and do not '
        + 'mention it.',
    },
  }));
}

try { main(); } catch { /* a failing reminder never disturbs the session */ }
process.exit(0);
