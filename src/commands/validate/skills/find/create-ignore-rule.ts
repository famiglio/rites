/**
 * @file Understands one `--ignore` option.
 */

import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';

import { isInside } from '../../../../lib/safe-path/is-inside.js';
import type { IsIgnored } from './is-ignored.js';
import { toRelative } from './to-relative.js';

/**
 * Builds the test of one `--ignore` value inside the current folder.
 *
 * @param value - A path, or a regular expression when no such path exists. The
 * expression also skips what is inside a folder that it matches.
 * @returns The test.
 */
export function createIgnoreRule(value: string): IsIgnored {
  // The current folder can be a link: know both of its paths.
  const rawBase = path.resolve(process.cwd());
  const base = realpathSync(rawBase);
  const target = path.resolve(rawBase, value);
  if (!isInside(rawBase, target) && !isInside(base, target)) {
    throw new Error(`--ignore "${value}" must stay inside the current folder.`);
  }

  // A path that exists skips itself and everything in it.
  if (existsSync(target)) {
    const realTarget = realpathSync(target);
    if (!isInside(base, realTarget)) {
      throw new Error(
        `--ignore "${value}" must stay inside the current folder.`,
      );
    }
    return (file) => isInside(realTarget, file) || isInside(target, file);
  }

  // Anything else is a regular expression.
  try {
    const pattern = new RegExp(value, 'u');
    return (file) => {
      const activeRoot = isInside(base, file) ? base : rawBase;
      for (
        let current = file;
        current !== activeRoot && isInside(activeRoot, current);
        current = path.dirname(current)
      ) {
        if (pattern.test(toRelative(activeRoot, current))) return true;
      }
      return false;
    };
  } catch (error) {
    throw new Error(
      `--ignore "${value}" is not a path that exists, or a valid regular expression.`,
      { cause: error },
    );
  }
}
