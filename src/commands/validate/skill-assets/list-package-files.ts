/**
 * @file Lists the files in a folder of a package.
 */

import { existsSync } from 'node:fs';

import { compareText } from '../skills/find/compare-text.js';
import { listFiles } from '../skills/find/list-files.js';
import { toRelative } from '../skills/find/to-relative.js';

/**
 * Lists the files of a folder and of the folders inside it, dotfiles included.
 *
 * @param folder - The absolute path of the folder, which can be missing.
 * @returns The sorted paths, relative to the folder, with `/`.
 */
export function listPackageFiles(folder: string): string[] {
  return existsSync(folder)
    ? listFiles(folder, () => false)
        .map((file) => toRelative(folder, file))
        .toSorted(compareText)
    : [];
}
