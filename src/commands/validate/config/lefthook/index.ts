/**
 * @file The `rites validate config lefthook` command: checks the Lefthook
 * configuration of the current folder with `lefthook validate`, and shows its
 * report. Checks first that `lefthook` is installed, and that the folder is in
 * a Git repository. Only checks: the problems need a person, so there is no
 * `--fix`.
 */

import { requireCommand } from '../../../../lib/external-command/require-command.js';
import { LEFTHOOK_COMMAND } from './lefthook-command.js';
import { requireGitRepository } from './require-git-repository.js';
import { run } from './run.js';
import { runLefthookValidate } from './run-lefthook-validate.js';

const LEFTHOOK_URL = 'https://lefthook.dev/installation/';

/**
 * Runs the `validate config lefthook` command with its arguments.
 *
 * @param args - The arguments after `rites validate config lefthook`.
 * @returns The exit code.
 */
export function runValidateConfigLefthook(args: readonly string[]): number {
  // The help must work without Lefthook and Git too.
  if (!args.includes('--help') && !args.includes('-h')) {
    requireCommand(LEFTHOOK_COMMAND, {
      reason: 'The rite needs it to validate the Lefthook configuration.',
      url: LEFTHOOK_URL,
    });
    requireCommand('git', {
      reason: 'Lefthook needs it to find the repository.',
      url: 'https://git-scm.com/downloads',
    });
    requireGitRepository();
  }

  return run({ args, validate: runLefthookValidate });
}
