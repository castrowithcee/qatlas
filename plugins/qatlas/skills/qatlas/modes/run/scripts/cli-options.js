'use strict';

// Command line of the run scripts. A usage line per command is the one source of its help and of its known
// options: "--name <value>" takes a value, a bare "--name" none.
let given = [];

const known = usage => new Map([...usage.matchAll(/(--[a-z][a-z-]*)( <)?/g)].map(match => [match[1], Boolean(match[2])]));

// Reads the options of the called command before anything happens: --help prints the usage and exits 0, an
// unknown option or a missing value exits 2. A value is taken as it is, even "--help". common are the options of
// every command, hidden those a command reads only to reject them itself, unchecked the commands that never fail.
function start(script, usages, common, { hidden = {}, unchecked = [] } = {}) {
  const [command, ...args] = process.argv.slice(2);
  const help = names => {
    process.stdout.write(names.map(name => `Usage: ${script} ${name} ${usages[name]}`.trimEnd()).join('\n')
      + `\nEvery command also accepts ${common}.\n`);
    process.exit(0);
  };
  if (command === '--help') help(Object.keys(usages));
  if (!Object.hasOwn(usages, command)) return;
  const options = known(`${usages[command]} ${common} ${hidden[command] || ''}`);
  const found = [];
  let problem = null;
  for (let i = 0; i < args.length; i++) {
    const option = args[i];
    if (option === '--help') help([command]);
    if (!option.startsWith('-')) continue;
    if (!options.has(option)) problem ??= 'unknown option ' + option;
    else if (!options.get(option)) found.push([option, null]);
    else if (i + 1 < args.length) found.push([option, args[++i]]);
    else problem ??= option + ' needs a value';
  }
  if (problem && !unchecked.includes(command)) {
    process.stderr.write(`${script} ${command}: ${problem} (see --help)\n`);
    process.exit(2);
  }
  given = found;
}

const flag = name => { const hit = given.find(([option]) => option === name); return hit ? hit[1] : null; };
const has = name => given.some(([option]) => option === name);
const all = () => given;

module.exports = { start, flag, has, all };
