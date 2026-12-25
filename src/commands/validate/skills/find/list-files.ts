/**
 * @file Lists the files of a folder.
 */

import { readdirSync } from 'node:fs';
import path from 'node:path';

import type { IsIgnored } from './is-ignored.js';

/**
 * Lists the files of a folder and of the folders in it. Does not follow links.
 *
 * @param folder - The absolute path of the folder.
 * @param isIgnored - Says which paths to skip.
 * @returns The absolute paths of the files.
 */
export function listFiles(folder: string, isIgnored: IsIgnored): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(folder, entry.name);
    if (isIgnored(file)) return [];
    if (entry.isDirectory()) return listFiles(file, isIgnored);
    return entry.isFile() ? [file] : [];
  });
}
