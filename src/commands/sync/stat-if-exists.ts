/**
 * @file Looks at a path that can be missing.
 */

import type { Stats } from 'node:fs';
import { stat } from 'node:fs/promises';

/**
 * Reads the stats of a path, or returns `undefined` when it does not exist.
 *
 * @param targetPath - The path to inspect.
 * @param look - How to look at it: `stat` follows a link, and `lstat` does not.
 * @returns The stats, or `undefined` when nothing is at the path.
 */
export async function statIfExists(
  targetPath: string,
  look: (target: string) => Promise<Stats> = stat,
): Promise<Stats | undefined> {
  try {
    return await look(targetPath);
  } catch (error: unknown) {
    // A missing path is an expected answer; every other error is real.
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return undefined;
    }

    throw new Error(`Could not read ${targetPath}`, { cause: error });
  }
}
