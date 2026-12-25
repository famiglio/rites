/**
 * @file Turns the targets of the command line into folders.
 */

import path from 'node:path';

import { expand } from './expand.js';
import { GLOB_PATTERN_REGEX } from './glob-pattern-regex.js';
import { statIfExists } from './stat-if-exists.js';

/**
 * Resolves the target paths and patterns into folders. A pattern keeps only
 * the folders it matches; a literal path is kept even when it does not exist
 * yet, so that the copy creates it.
 *
 * @param patterns - The target folder paths or glob patterns.
 * @param cwd - The folder they resolve against.
 * @returns The absolute folder paths, without duplicates.
 */
export async function resolveTargetFolders(
  patterns: readonly string[],
  cwd: string,
): Promise<string[]> {
  const folders = new Set<string>();

  for (const pattern of patterns) {
    // Take only the folders that match.
    const matches = await expand(pattern, cwd);

    for (const match of matches) {
      const stats = await statIfExists(match);

      if (stats?.isDirectory() === true) {
        folders.add(match);
      }
    }

    // A path that does not exist yet is a folder to create.
    if (matches.length > 0 || GLOB_PATTERN_REGEX.test(pattern)) {
      continue;
    }

    folders.add(path.resolve(cwd, pattern));
  }

  return [...folders];
}
