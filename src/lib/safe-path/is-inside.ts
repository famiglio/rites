/**
 * @file Says whether a folder holds a path.
 */

import path from 'node:path';

/**
 * Says whether a path is a folder, or something inside it.
 *
 * @param folder - The absolute path of the folder.
 * @param file - The absolute path to look at.
 * @returns Whether the folder holds the path.
 */
export function isInside(folder: string, file: string): boolean {
  const prefix = folder.endsWith(path.sep) ? folder : folder + path.sep;
  return file === folder || file.startsWith(prefix);
}
