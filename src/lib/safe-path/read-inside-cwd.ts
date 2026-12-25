/**
 * @file Reads a file inside the current working folder, and refuses paths and
 * symlinks that escape it.
 */

import { readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

import { isInside } from './is-inside.js';

/**
 * Reads a UTF-8 file only after verifying that its real path stays strictly
 * inside the current working folder.
 *
 * @param file - A path, absolute or relative to the current working folder.
 * @returns The text content of the file.
 */
export function readInsideCwd(file: string): string {
  const cwd = path.resolve(process.cwd());
  const base = realpathSync(cwd);
  const candidate = path.resolve(cwd, file);
  if (!isInside(cwd, candidate) && !isInside(base, candidate)) {
    throw new Error(`"${file}" must stay inside the current folder.`);
  }
  const resolved = realpathSync(candidate);
  const relative = path.relative(base, resolved);
  if (
    relative === '' ||
    relative.startsWith('..') ||
    path.isAbsolute(relative)
  ) {
    throw new Error(`"${file}" must stay inside the current folder.`);
  }
  const prefix = base.endsWith(path.sep) ? base : base + path.sep;
  if (!resolved.startsWith(prefix)) {
    throw new Error(`"${file}" must stay inside the current folder.`);
  }
  return readFileSync(resolved, 'utf8');
}
