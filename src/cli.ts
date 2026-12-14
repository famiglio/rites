/**
 * @file The `rites` command: reads the arguments, runs a command, prints the
 * help or the version, and reports an unknown command.
 */

import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { runCopyf } from './commands/copyf.js';
import { runSettings } from './commands/settings.js';

/**
 * The commands of `rites`, by name.
 */
const COMMANDS: ReadonlyMap<
  string,
  (args: readonly string[]) => Promise<number>
> = new Map([
  ['copyf', runCopyf],
  ['settings', runSettings],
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
    '  copyf             Copy files or folders into folders',
    '  settings repo     Show or apply the GitHub settings of the repository',
    '  settings ruleset  Show or write the ruleset file from the workflows',
    '',
    'Options:',
    '  -h, --help        Show this help',
    '  -v, --version     Show the version',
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
    console.log(info.version);

    return 0;
  }

  const [command] = positionals;

  if (command === undefined || values.help === true) {
    console.log(helpText(info));

    return 0;
  }

  console.error(`rites: unknown command "${command}". Run "rites --help".`);

  return 1;
}
