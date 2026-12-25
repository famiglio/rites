/**
 * @file Reads the manifest of a package.
 */

import path from 'node:path';

import { readInsideCwd } from '../../../lib/safe-path/read-inside-cwd.js';
import { toRelative } from '../skills/find/to-relative.js';
import type { Manifest } from './manifest.js';

/**
 * Reads the `package.json` of a package, and checks the parts to use.
 *
 * @param root - The absolute path of the package.
 * @returns The name of the package, and the files that it publishes.
 */
export function readManifest(root: string): Manifest {
  const file = path.join(root, 'package.json');
  const label = toRelative(process.cwd(), file);

  let data: unknown;
  try {
    data = JSON.parse(readInsideCwd(file));
  } catch (error) {
    throw new Error(`${label} is not valid JSON.`, { cause: error });
  }

  // The values stay unknown until the checks below.
  const { files, name } = (data ?? {}) as { files?: unknown; name?: unknown };
  if (typeof name !== 'string' || name === '') {
    throw new Error(`${label} has no "name".`);
  }
  if (files !== undefined && !Array.isArray(files)) {
    throw new Error(`"files" in ${label} must be a list.`);
  }

  return { files, name };
}
