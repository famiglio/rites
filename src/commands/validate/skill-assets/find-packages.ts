/**
 * @file Finds the packages to check.
 */

import { existsSync, globSync } from 'node:fs';
import path from 'node:path';

import { resolveInsideCwd } from '../../../lib/safe-path/resolve-inside-cwd.js';
import { compareText } from '../skills/find/compare-text.js';

/**
 * Finds the packages in some locations inside the current folder.
 *
 * @param locations - Folders or globs, relative to the current folder. Without
 * any, looks in `packages/`, or in the current folder when it is missing.
 * @returns The absolute paths of the folders with a `package.json`, sorted.
 */
export function findPackages(locations: readonly string[]): string[] {
  const fallback = existsSync('packages') ? 'packages/*' : '.';
  const searched = locations.length === 0 ? [fallback] : locations;
  const found = new Set<string>();
  for (const location of searched) {
    // A path that exists is one match, and a pattern can have many.
    const matches = existsSync(location) ? [location] : globSync(location);
    const packages = matches
      .map((match) => resolveInsideCwd(match))
      .filter((folder) => existsSync(path.join(folder, 'package.json')));
    if (packages.length === 0) {
      throw new Error(`No package found in "${location}".`);
    }
    for (const folder of packages) found.add(folder);
  }

  return [...found].toSorted(compareText);
}
