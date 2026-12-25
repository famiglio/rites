/**
 * @file The `rites validate config coderabbit` command: validates
 * `.coderabbit.yaml` in the current folder (or a given configuration file
 * inside it) with the CodeRabbit CLI (`coderabbit config validate`), and shows
 * its report. Checks first that `coderabbit` is installed. Only checks: the
 * problems need a person, so there is no `--fix`.
 */

import { requireCommand } from '../../../../lib/external-command/require-command.js';
import { printError } from '../../../../output/print-error.js';
import {
  CODERABBIT_COMMAND,
  CODERABBIT_FILE,
  CODERABBIT_URL,
} from './coderabbit-names.js';
import { run } from './run.js';
import { runCoderabbit } from './run-coderabbit.js';

/**
 * Runs the `validate config coderabbit` command with its arguments.
 *
 * @param args - The arguments after `rites validate config coderabbit`.
 * @returns The exit code.
 */
export function runValidateConfigCoderabbit(args: readonly string[]): number {
  // The help must work without the CodeRabbit CLI too.
  if (!args.includes('--help') && !args.includes('-h')) {
    requireCommand(CODERABBIT_COMMAND, {
      reason: `The rite needs it to validate ${CODERABBIT_FILE}.`,
      url: CODERABBIT_URL,
    });
  }

  const exitCode = run({ args, runValidator: runCoderabbit });
  if (exitCode !== 0) {
    printError(
      'The CodeRabbit configuration is not valid. Fix the errors above, then run this command again.',
    );
  }

  return exitCode;
}
