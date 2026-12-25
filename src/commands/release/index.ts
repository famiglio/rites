/**
 * @file The `rites release` command: checks that `main` has changesets on
 * GitHub, and a release workflow that a person can start. With `--start`, it
 * starts the workflow, waits for it, and shows the version pull request. Uses
 * the GitHub CLI, and changes no files. The version, the merge, the tag and the
 * publish are not its work: the workflows and a person do them.
 */

import { requireCommand } from '../../lib/external-command/require-command.js';
import { callGh } from './call-gh.js';
import { run } from './run.js';

/**
 * Runs the `release` command with its arguments.
 *
 * @param args - The arguments after `rites release`.
 * @returns The exit code.
 */
export function runRelease(args: readonly string[]): number {
  // The help must work without gh too.
  if (!args.includes('--help') && !args.includes('-h')) {
    requireCommand('gh', {
      reason: 'The rite needs it to read and start the release on GitHub.',
      url: 'https://cli.github.com',
    });
  }

  // Give the steps the real GitHub CLI.
  return run(args, {
    read: (ghArgs) => {
      const { output, status } = callGh(ghArgs, 'pipe');
      if (status !== 0) {
        throw new Error(
          `"gh ${ghArgs.join(' ')}" failed. Read its message above. If you are not signed in, run: gh auth login`,
        );
      }
      return output;
    },
    show: (ghArgs) => callGh(ghArgs, 'inherit').status,
  });
}
