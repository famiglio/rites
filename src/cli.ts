/**
 * @file The `rites` command: reads the arguments, runs a command, prints the
 * help or the version, and reports an unknown command.
 */

import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { runConfigs } from './commands/configs.js';
import { runFcp } from './commands/fcp.js';
import { runSettings } from './commands/settings.js';
import { runSkills } from './commands/skills.js';
import { runWorkspace } from './commands/workspace.js';
import { print, printError, printHeader } from './output.js';

/**
 * The commands of `rites`, by name.
 */
const COMMANDS: ReadonlyMap<
  string,
  (args: readonly string[]) => Promise<number>
> = new Map([
  ['configs', runConfigs],
  // The old name of fcp, kept so that existing scripts still work.
  ['copyf', runFcp],
  ['fcp', runFcp],
  ['settings', runSettings],
  ['skills', runSkills],
  ['workspace', runWorkspace],
]);

/**
 * The fields of `package.json` that the command prints.
 */
interface PackageInfo {
  name: string;
  version: string;
  description: string;
}

/**
 * Reads the name, version and description from `package.json`, which sits
 * one folder above both `src/` and `dist/`.
 *
 * @returns The package information.
 */
function readPackageInfo(): PackageInfo {
  const url = new URL('../package.json', import.meta.url);

  return JSON.parse(readFileSync(url, 'utf8')) as PackageInfo;
}

/**
 * Builds the help text of the command.
 *
 * @param info - The package information.
 * @returns The usage, the options, the version and the description.
 */
function helpText(info: PackageInfo): string {
  return [
    `rites ${info.version}`,
    '',
    info.description,
    '',
    'Usage: rites [options] <command>',
    '',
    'Commands:',
    '  configs             Create or validate .coderabbit.yaml, or validate the',
    '                      Renovate configuration',
    '  fcp                 Copy files or folders into folders (alias: copyf)',
    '  settings ruleset    Show, write or apply the ruleset and GitHub settings',
    '  skills              Validate Agent Skills against the specification',
    '  workspace review    Review the whole repository with CodeRabbit',
    '',
    'Options:',
    '  -h, --help          Show this help',
    '  -v, --version       Show the version',
    '',
    'Run "rites <command> --help" for the options of a command.',
  ].join('\n');
}

/**
 * Runs the command with the given arguments.
 *
 * @param args - The arguments, without the Node.js and script paths.
 * @returns The exit code.
 */
export async function main(args: readonly string[]): Promise<number> {
  const [first, ...rest] = args;
  const run = first === undefined ? undefined : COMMANDS.get(first);

  if (run !== undefined) {
    printHeader();

    return run(rest);
  }

  const info = readPackageInfo();
  const { values, positionals } = parseArgs({
    args: [...args],
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });

  if (values.version === true) {
    print(info.version);

    return 0;
  }

  printHeader();

  const [command] = positionals;

  if (command === undefined || values.help === true) {
    print(helpText(info));

    return 0;
  }

  printError(`rites: unknown command "${command}". Run "rites --help".`);

  return 1;
}
