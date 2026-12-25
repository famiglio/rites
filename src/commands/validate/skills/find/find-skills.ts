/**
 * @file Finds the skills to check.
 */

import { existsSync, globSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

import { isInside } from '../../../../lib/safe-path/is-inside.js';
import { resolveInsideCwd } from '../../../../lib/safe-path/resolve-inside-cwd.js';
import { compareText } from './compare-text.js';
import type { IsIgnored } from './is-ignored.js';
import { isSkillFile } from './is-skill-file.js';
import { listFiles } from './list-files.js';

/**
 * Finds the skills in some locations inside the current folder.
 *
 * @param locations - Folders, files or globs, relative to the current folder.
 * @param isIgnored - Says which paths to skip.
 * @returns The absolute paths of the `SKILL.md` files, sorted.
 */
export function findSkills(
  locations: readonly string[],
  isIgnored: IsIgnored,
): string[] {
  const rawBase = path.resolve(process.cwd());
  const base = realpathSync(rawBase);
  const found = new Set<string>();
  for (const location of locations) {
    // A location must stay in the project, as a path and as a pattern.
    const target = path.resolve(rawBase, location);
    if (!isInside(rawBase, target) && !isInside(base, target)) {
      throw new Error(`"${location}" must stay inside the current folder.`);
    }

    // A path that exists is one match, and a pattern can have many.
    const matches = existsSync(target)
      ? [resolveInsideCwd(location)]
      : globSync(location, {
          cwd: base,
          exclude: (file) => isIgnored(path.resolve(base, file)),
        }).map((file) => resolveInsideCwd(file));
    // A glob can match nothing yet, but a path that is missing is a mistake.
    if (matches.length === 0 && !/[!()*?[\]{}]/u.test(location)) {
      throw new Error(`"${location}" is not a file or a folder that exists.`);
    }

    // A glob such as "skills/**" matches a folder and everything in it: look
    // only in the outermost folders.
    const searched = new Set<string>();
    for (const match of matches.toSorted(compareText)) {
      if (searched.has(path.dirname(match))) {
        searched.add(match);
        continue;
      }
      if (isIgnored(match)) continue;
      const isFolder = statSync(match).isDirectory();
      if (isFolder) searched.add(match);
      const files = isFolder ? listFiles(match, isIgnored) : [match];
      for (const file of files) if (isSkillFile(file)) found.add(file);
    }
  }
  return [...found].toSorted(compareText);
}
