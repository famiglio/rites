/**
 * @file Updates the project, and does not trust the update until it reads the
 * result.
 */

import { readPnpmVersion } from './read-pnpm-version.js';
import type { RunOptions } from './run.js';

/**
 * Moves the project to a version, and checks that it has it.
 *
 * @param version - The exact version to move to.
 * @param update - What moves the project.
 */
export function updateAndCheck(
  version: string,
  update: RunOptions['update'],
): void {
  update(version);
  const updated = readPnpmVersion();
  if (updated !== version) {
    throw new Error(
      `pnpm self-update left ${updated === undefined ? 'nothing' : `pnpm@${updated}`} in packageManager, instead of pnpm@${version}. Read its output above.`,
    );
  }
}
