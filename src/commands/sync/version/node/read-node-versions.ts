/**
 * @file Reads the versions of Node.js that the project declares.
 */

import { readFileSync } from 'node:fs';

import { isNotFound } from '../../../../lib/is-not-found.js';
import { readPackageJson } from '../../../../lib/read-package-json.js';
import type { NodeVersions } from './node-versions.js';

/**
 * Reads the versions that a project declares in the current folder.
 *
 * @returns The declared versions.
 */
export function readNodeVersions(): NodeVersions {
  // `engines` can be missing, or have a wrong type.
  const manifest = readPackageJson();
  const rawEngines = manifest['engines'];
  const engines =
    typeof rawEngines === 'object' &&
    rawEngines !== null &&
    !Array.isArray(rawEngines) &&
    // The checks above prove `rawEngines` is a non-null, non-array object.
    typeof (rawEngines as Record<string, unknown>)['node'] === 'string'
      ? // The check above proves `rawEngines['node']` is a string.
        ((rawEngines as Record<string, unknown>)['node'] as string)
      : undefined;

  let nvmrc: string | undefined;
  try {
    nvmrc = readFileSync('.nvmrc', 'utf8').trim();
  } catch (error) {
    // Without .nvmrc, the command checks or creates it from the latest release.
    if (!isNotFound(error)) throw error;
  }
  return { engines, nvmrc };
}
