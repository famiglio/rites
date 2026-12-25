/**
 * @file Resolves a path inside the current working folder, and refuses paths
 * and symlinks that escape it.
 */

import { realpathSync } from 'node:fs';
import path from 'node:path';

import { isInside } from './is-inside.js';

/**
 * Resolves a path and checks that it stays inside the current working folder,
 * after solving `..` and links.
 *
 * @param file - A path, absolute or relative to the current working folder.
 * @returns The resolved real path inside the current working folder.
 */
export function resolveInsideCwd(file: string): string {
  const cwd = path.resolve(process.cwd());
  const base = realpathSync(cwd);
  const candidate = path.resolve(cwd, file);
  if (!isInside(cwd, candidate) && !isInside(base, candidate)) {
    throw new Error(`"${file}" must stay inside the current folder.`);
  }
  const resolved = realpathSync(candidate);
  if (!isInside(base, resolved)) {
    throw new Error(`"${file}" must stay inside the current folder.`);
  }
  return resolved;
}
