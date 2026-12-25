/**
 * @file The `rites` command: reads the arguments, runs a command, prints the
 * help or the version, and reports an unknown command.
 */

import { parseArgs } from 'node:util';

import { runRelease } from './commands/release/index.js';
import { runSync } from './commands/sync/index.js';
import { runValidate } from './commands/validate/index.js';
import { helpText } from './help-text.js';
import { print } from './output/print.js';
import { printError } from './output/print-error.js';
import { printRiteSentence } from './output/print-rite-sentence.js';
import { readPackageInfo } from './read-package-info.js';

/**
 * The commands of `rites`, by name.
 */
const COMMANDS: ReadonlyMap<
  string,
  (args: readonly string[]) => number | Promise<number>
> = new Map<string, (args: readonly string[]) => number | Promise<number>>([
  ['release', runRelease],
  ['sync', runSync],
  ['validate', runValidate],
]);

/**
 * Runs the command with the given arguments.
 *
 * @param args - The arguments, without the Node.js and script paths.
 * @returns The exit code.
 */
export async function main(args: readonly string[]): Promise<number> {
  // The first argument can be a command: then the others belong to it.
  const [first, ...rest] = args;
  const run = first === undefined ? undefined : COMMANDS.get(first);

  if (run !== undefined) {
    // The output of --json is only for tools, in a terminal too.
    if (!rest.includes('--json')) {
      printRiteSentence();
    }

    return run(rest);
  }

  // Without a command, only --help and --version make sense.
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

  printRiteSentence();

  // An argument that is left is a command that does not exist.
  const [command] = positionals;

  if (command === undefined || values.help === true) {
    print(helpText(info));

    return 0;
  }

  printError(`rites: unknown command "${command}". Run "rites --help".`);

  return 1;
}
