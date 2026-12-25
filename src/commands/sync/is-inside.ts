/**
 * @file Says whether a source stays in its package.
 */

import path from 'node:path';

/**
 * Tells whether a path is a folder or inside it.
 *
 * @param folder - The absolute path of the folder.
 * @param target - The absolute path to check.
 * @returns `true` when the path does not leave the folder.
 */
export function isInside(folder: string, target: string): boolean {
  const relative = path.relative(folder, target);

  return (
    relative !== '..' &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}
