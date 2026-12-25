/**
 * @file Writes a path in the same way on every system.
 */

import path from 'node:path';

/**
 * Writes a path with `/`, relative to a folder.
 *
 * @param root - The folder.
 * @param file - An absolute path.
 * @returns The relative path.
 */
export function toRelative(root: string, file: string): string {
  return path.relative(root, file).replaceAll(path.sep, '/');
}
