/**
 * @file Turns the sources of the command line into paths that exist.
 */

import path from 'node:path';

import { expand } from './expand.js';
import { GLOB_PATTERN_REGEX } from './glob-pattern-regex.js';
import { isInside } from './is-inside.js';
import { locateSource } from './locate-source.js';
import { statIfExists } from './stat-if-exists.js';

/**
 * Resolves the source paths, patterns and `npm:` paths into existing paths.
 *
 * @param patterns - The source paths, glob patterns or `npm:` paths.
 * @param cwd - The folder they resolve against.
 * @returns The absolute paths, without duplicates.
 * @throws {Error} When a literal path does not exist, an `npm:` package is
 * not installed, or an `npm:` path leaves its package folder.
 */
export async function resolveSources(
  patterns: readonly string[],
  cwd: string,
): Promise<string[]> {
  const sources = new Set<string>();

  for (const pattern of patterns) {
    // Find the folder that the pattern starts from.
    const { base, inner, isConfined } = await locateSource(pattern, cwd);
    const resolved = path.resolve(base, inner);

    if (isConfined && !isInside(base, resolved)) {
      throw new Error(`Source path leaves its package: ${pattern}`);
    }

    // Take everything that matches. A link can lead out of the package, so look
    // at each match too.
    const matches = await expand(inner, base);

    for (const match of matches) {
      if (isConfined && !isInside(base, match)) {
        throw new Error(`Source path leaves its package: ${pattern}`);
      }

      sources.add(match);
    }

    // A pattern can match nothing, but a path must exist.
    if (matches.length > 0 || GLOB_PATTERN_REGEX.test(inner)) {
      continue;
    }

    if ((await statIfExists(resolved)) === undefined) {
      throw new Error(`Source path does not exist: ${pattern}`);
    }

    sources.add(resolved);
  }

  return [...sources];
}
