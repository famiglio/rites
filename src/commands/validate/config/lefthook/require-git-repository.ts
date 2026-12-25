/**
 * @file Checks that the current folder is in a Git repository.
 */

import { spawnSync } from 'node:child_process';

import { commandCall } from '../../../../lib/external-command/command-call.js';

/**
 * Stops the command outside a Git repository: there, `lefthook validate`
 * prints an error, but exits with 0.
 */
export function requireGitRepository(): void {
  const { args, file, shell } = commandCall('git', ['rev-parse', '--git-dir']);
  const { error, status, stderr } = spawnSync(file, args, {
    encoding: 'utf8',
    shell,
  });
  if (error) {
    throw new Error(`Could not run git: ${error.message}`, { cause: error });
  }
  if (status !== 0) {
    throw new Error(
      `Lefthook can check its configuration only in a Git repository. Run this command inside one.\n${stderr.trim()}`,
    );
  }
}
