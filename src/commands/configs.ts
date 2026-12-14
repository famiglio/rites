/**
 * @file The `rites configs` command: `rites configs coderabbit --validate`
 * checks `.coderabbit.yaml` in the current folder with the CodeRabbit CLI,
 * shows its report, and exits with its exit code. Stops first when the
 * CodeRabbit CLI is not installed. Runs `coderabbit`.
 */

import process from 'node:process';
import { parseArgs } from 'node:util';

import { print, printError } from '../output.js';
import { assertInstalled, runProgramInTerminal } from '../run-program.js';

/**
 * The help text of the `configs` command.
 */
export const CONFIGS_HELP: string = [
  'Usage: rites configs coderabbit --validate',
  '',
  'Checks .coderabbit.yaml in the current folder against the schema of',
  'CodeRabbit, with the CodeRabbit CLI, and exits with 1 when it is invalid',
  'or missing.',
  '',
  'Needs the CodeRabbit CLI (coderabbit), and stops when it is not installed.',
  '',
  'Options:',
  '  --validate  Check the configuration file',
  '  -h, --help  Show this help',
].join('\n');

/**
 * Runs the `configs` command with its arguments.
 *
 * @param args - The arguments after `configs`.
 * @returns The exit code: the one of the validator, or 1 for a usage error.
 */
export async function runConfigs(args: readonly string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...args],
    allowPositionals: true,
    options: {
      validate: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help === true) {
    print(CONFIGS_HELP);

    return 0;
  }

  const [target, ...extra] = positionals;

  if (target !== 'coderabbit' || extra.length > 0) {
    printError(
      `rites configs: ${target === undefined ? 'name the configuration' : `unknown configuration "${[target, ...extra].join(' ')}"`}.\n\n${CONFIGS_HELP}`,
    );

    return 1;
  }

  if (values.validate !== true) {
    printError(
      `rites configs coderabbit: name what to do, such as --validate.\n\n${CONFIGS_HELP}`,
    );

    return 1;
  }

  assertInstalled('configs coderabbit', ['coderabbit']);

  // The validator prints its own report, in its own colors.
  return runProgramInTerminal(
    'coderabbit',
    ['config', 'validate'],
    process.cwd(),
  );
}
