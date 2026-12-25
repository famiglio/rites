/**
 * @file Finds what a glob pattern matches.
 */

import { glob } from 'node:fs/promises';
import path from 'node:path';

/**
 * Expands a glob pattern into absolute paths.
 *
 * @param pattern - The pattern or literal path.
 * @param cwd - The folder the pattern resolves against.
 * @returns The absolute paths that match.
 */
export async function expand(pattern: string, cwd: string): Promise<string[]> {
  const matches: string[] = [];
  const found = glob(pattern, { cwd });

  for await (const match of found) {
    matches.push(path.resolve(cwd, match));
  }

  return matches;
}
