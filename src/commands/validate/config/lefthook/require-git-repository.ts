/**
 * @file Checks that the current folder is in a Git repository.
 */

import { spawnSync } from 'cross-spawn';

/**
 * Stops the command outside a Git repository: there, `lefthook validate`
 * prints an error, but exits with 0.
 */
export function requireGitRepository(): void {
  const { error, status, stderr } = spawnSync(
    'git',
    ['rev-parse', '--git-dir'],
    { encoding: 'utf8' },
  );
  if (error) {
    throw new Error(`Could not run git: ${error.message}`, { cause: error });
  }
  if (status !== 0) {
    throw new Error(
      `Lefthook can check its configuration only in a Git repository. Run this command inside one.\n${stderr.trim()}`,
    );
  }
}
