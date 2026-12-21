/**
 * @file Resolves and reads files safely inside the current working folder,
 * refusing paths and symlinks that escape it.
 */

import { readFileSync, realpathSync } from 'node:fs';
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
